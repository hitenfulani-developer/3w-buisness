const mongoose = require('mongoose');

/**
 * Collection 2 of 2: posts
 * Likes and comments are embedded so the whole social feature needs only two
 * collections. Usernames are denormalised onto each like/comment so the feed
 * can show "who liked / commented" without extra lookups.
 */
const likeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
);

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    username: { type: String, required: true },
    text: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorUsername: { type: String, required: true },
    authorName: { type: String },
    text: { type: String, trim: true, maxlength: 2000, default: '' },
    // Image bytes are stored in the post document and served from a separate
    // cacheable endpoint, so the feed JSON stays small.
    image: {
      data: { type: Buffer, select: false },
      contentType: { type: String },
    },
    likes: { type: [likeSchema], default: [] },
    comments: { type: [commentSchema], default: [] },
    // Counters are kept in sync atomically; they make sorting/pagination cheap.
    likesCount: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Indexes that back each feed sort + cursor pagination.
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ likesCount: -1, _id: -1 });
postSchema.index({ commentsCount: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1, _id: -1 });

// A post must contain text, an image, or both.
postSchema.pre('validate', function requireContent() {
  const hasText = Boolean(this.text && this.text.trim());
  const hasImage = Boolean(this.image && this.image.contentType);
  if (!hasText && !hasImage) {
    this.invalidate('text', 'A post needs text, an image, or both');
  }
});

module.exports = mongoose.model('Post', postSchema);
