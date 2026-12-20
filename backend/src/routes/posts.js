const express = require('express');
const mongoose = require('mongoose');
const Post = require('../models/Post');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const cursorUtil = require('../utils/cursor');
const upload = require('../middleware/upload');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();
const { ObjectId } = mongoose.Types;

// Feed sort options -> field used for (field desc, _id desc) ordering.
const SORTS = {
  latest: 'createdAt',
  likes: 'likesCount',
  comments: 'commentsCount',
};

const PREVIEW_LIKERS = 3;
const PREVIEW_COMMENTS = 2;

/**
 * Lightweight projection used by every feed response. Excludes the image bytes
 * and the full likes/comments arrays; adds `likedByMe` and small previews.
 */
const feedProjection = (userId) => ({
  author: 1,
  authorUsername: 1,
  authorName: 1,
  text: 1,
  createdAt: 1,
  likesCount: 1,
  commentsCount: 1,
  hasImage: { $cond: [{ $ifNull: ['$image.contentType', false] }, true, false] },
  likedByMe: userId ? { $in: [userId, '$likes.user'] } : { $literal: false },
  recentLikers: { $slice: [{ $reverseArray: '$likes.username' }, PREVIEW_LIKERS] },
  recentComments: { $slice: ['$comments', -PREVIEW_COMMENTS] },
});

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid post id');
};

/** Fetch one post in feed shape (used after create). */
const findFeedPost = async (postId, userId) => {
  const [post] = await Post.aggregate([
    { $match: { _id: new ObjectId(postId) } },
    { $project: feedProjection(userId) },
  ]);
  return post;
};

/**
 * GET /api/posts?sort=latest|likes|comments&author=<userId>&limit=10&cursor=...
 * Public feed with keyset pagination. Returns { posts, nextCursor }.
 */
router.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const field = SORTS[req.query.sort] || SORTS.latest;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 30);
    const cursor = cursorUtil.decode(req.query.cursor);
    const userId = req.user ? new ObjectId(req.user.id) : null;

    const match = { ...cursorUtil.afterCursor(field, cursor) };
    if (req.query.author) {
      assertId(req.query.author);
      match.author = new ObjectId(req.query.author);
    }
    if (req.query.q) {
      // Simple case-insensitive search on text or username.
      const rx = new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 50), 'i');
      match.$and = [{ $or: [{ text: rx }, { authorUsername: rx }] }];
    }

    // Fetch one extra item to know whether another page exists.
    const posts = await Post.aggregate([
      { $match: match },
      { $sort: { [field]: -1, _id: -1 } },
      { $limit: limit + 1 },
      { $project: { ...feedProjection(userId), [field]: 1 } },
    ]);

    let nextCursor = null;
    if (posts.length > limit) {
      posts.pop();
      const last = posts[posts.length - 1];
      nextCursor = cursorUtil.encode({ v: last[field], id: last._id });
    }

    res.json({ posts, nextCursor });
  })
);

/**
 * POST /api/posts  (multipart/form-data: text?, image?)
 * Either text or image is enough.
 */
router.post(
  '/',
  requireAuth,
  upload.single('image'),
  asyncHandler(async (req, res) => {
    const text = (req.body?.text || '').trim();
    if (!text && !req.file) throw new ApiError(400, 'Write something or add an image');

    const author = await User.findById(req.user.id);
    if (!author) throw new ApiError(401, 'Account no longer exists');

    const post = await Post.create({
      author: author._id,
      authorUsername: author.username,
      authorName: author.name || author.username,
      text,
      image: req.file ? { data: req.file.buffer, contentType: req.file.mimetype } : undefined,
    });

    res.status(201).json({ post: await findFeedPost(post._id, author._id) });
  })
);

/** GET /api/posts/:id/image  -> raw image bytes, cached by the browser/CDN. */
router.get(
  '/:id/image',
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const post = await Post.findById(req.params.id).select('+image.data image.contentType').lean();
    if (!post?.image?.data) throw new ApiError(404, 'Image not found');

    // Post images never change, so they can be cached aggressively.
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.type(post.image.contentType).send(post.image.data.buffer || post.image.data);
  })
);

/** DELETE /api/posts/:id  (author only) */
router.delete(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const result = await Post.deleteOne({ _id: req.params.id, author: req.user.id });
    if (!result.deletedCount) throw new ApiError(404, 'Post not found or not yours');
    res.json({ ok: true });
  })
);

/* ----------------------------- Likes ----------------------------- */

const likeResponse = (post, liked) => ({
  liked,
  likesCount: post.likesCount,
  recentLikers: (post.likes || []).map((l) => l.username).reverse(),
});

/**
 * POST /api/posts/:id/like  -> like (idempotent)
 * The filter `likes.user != me` plus $inc keeps the counter exact even with
 * concurrent or repeated requests.
 */
router.post(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const uid = new ObjectId(req.user.id);
    const projection = { likesCount: 1, likes: { $slice: -PREVIEW_LIKERS } };

    let post = await Post.findOneAndUpdate(
      { _id: req.params.id, 'likes.user': { $ne: uid } },
      { $push: { likes: { user: uid, username: req.user.username } }, $inc: { likesCount: 1 } },
      { new: true, projection }
    ).lean();

    if (!post) {
      // Either already liked, or the post doesn't exist.
      post = await Post.findById(req.params.id, projection).lean();
      if (!post) throw new ApiError(404, 'Post not found');
    }
    res.json(likeResponse(post, true));
  })
);

/** DELETE /api/posts/:id/like  -> unlike (idempotent) */
router.delete(
  '/:id/like',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const uid = new ObjectId(req.user.id);
    const projection = { likesCount: 1, likes: { $slice: -PREVIEW_LIKERS } };

    let post = await Post.findOneAndUpdate(
      { _id: req.params.id, 'likes.user': uid },
      { $pull: { likes: { user: uid } }, $inc: { likesCount: -1 } },
      { new: true, projection }
    ).lean();

    if (!post) {
      post = await Post.findById(req.params.id, projection).lean();
      if (!post) throw new ApiError(404, 'Post not found');
    }
    res.json(likeResponse(post, false));
  })
);

/** GET /api/posts/:id/likes  -> usernames of everyone who liked the post */
router.get(
  '/:id/likes',
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const post = await Post.findById(req.params.id, { likes: 1 }).lean();
    if (!post) throw new ApiError(404, 'Post not found');
    res.json({ likes: [...post.likes].reverse() });
  })
);

/* ---------------------------- Comments --------------------------- */

/** GET /api/posts/:id/comments  -> all comments, oldest first */
router.get(
  '/:id/comments',
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const post = await Post.findById(req.params.id, { comments: 1 }).lean();
    if (!post) throw new ApiError(404, 'Post not found');
    res.json({ comments: post.comments });
  })
);

/** POST /api/posts/:id/comments  { text } */
router.post(
  '/:id/comments',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    const text = String(req.body?.text || '').trim();
    if (!text) throw new ApiError(400, 'Comment cannot be empty');
    if (text.length > 500) throw new ApiError(400, 'Comment must be 500 characters or less');

    const comment = {
      _id: new ObjectId(),
      user: new ObjectId(req.user.id),
      username: req.user.username,
      text,
      createdAt: new Date(),
    };

    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $push: { comments: comment }, $inc: { commentsCount: 1 } },
      { new: true, projection: { commentsCount: 1 } }
    ).lean();
    if (!post) throw new ApiError(404, 'Post not found');

    res.status(201).json({ comment, commentsCount: post.commentsCount });
  })
);

/** DELETE /api/posts/:id/comments/:commentId  (comment author only) */
router.delete(
  '/:id/comments/:commentId',
  requireAuth,
  asyncHandler(async (req, res) => {
    assertId(req.params.id);
    if (!mongoose.isValidObjectId(req.params.commentId)) throw new ApiError(400, 'Invalid comment id');
    const uid = new ObjectId(req.user.id);
    const cid = new ObjectId(req.params.commentId);

    const post = await Post.findOneAndUpdate(
      { _id: req.params.id, comments: { $elemMatch: { _id: cid, user: uid } } },
      { $pull: { comments: { _id: cid } }, $inc: { commentsCount: -1 } },
      { new: true, projection: { commentsCount: 1 } }
    ).lean();
    if (!post) throw new ApiError(404, 'Comment not found or not yours');
    res.json({ ok: true, commentsCount: post.commentsCount });
  })
);

module.exports = router;
