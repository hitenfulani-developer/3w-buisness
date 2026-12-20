import { memo, useRef, useState } from 'react';
import { IoHeart, IoHeartOutline, IoChatbox, IoShareSocialOutline, IoEllipsisHorizontal, IoTrashOutline } from 'react-icons/io5';
import Avatar from './Avatar';
import CommentSection from './CommentSection';
import LikesModal from './LikesModal';
import { deletePost, likePost, postImageUrl, unlikePost } from '../api/posts';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import timeAgo from '../utils/timeAgo';
import { compact } from '../utils/format';

/** "Liked by alice, bob and 3 others" */
function LikedBy({ likers, count, onClick }) {
  if (!count) return null;
  const names = likers.slice(0, 2);
  const others = count - names.length;
  return (
    <button className="liked-by" onClick={onClick}>
      <span className="liked-by__avatars">
        {names.map((n) => (
          <Avatar key={n} name={n} size={20} />
        ))}
      </span>
      <span>
        Liked by <strong>{names.join(', ')}</strong>
        {others > 0 && (
          <>
            {' '}and <strong>{others} other{others > 1 ? 's' : ''}</strong>
          </>
        )}
      </span>
    </button>
  );
}

function PostCard({ post, onUpdate, onRemove }) {
  const { user } = useAuth();
  const toast = useToast();
  const [showComments, setShowComments] = useState(false);
  const [showLikes, setShowLikes] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [burst, setBurst] = useState(false);
  const likeSeq = useRef(0);

  const isMine = String(post.author) === String(user?.id);

  /**
   * Optimistic like toggle. The UI flips immediately; the server answer is only
   * applied if no newer click happened meanwhile (sequence number), so rapid
   * double-taps can't leave the counter out of sync.
   */
  const toggleLike = async () => {
    const liked = !post.likedByMe;
    const seq = ++likeSeq.current;
    const prev = { likedByMe: post.likedByMe, likesCount: post.likesCount, recentLikers: post.recentLikers };

    onUpdate(post._id, (p) => ({
      likedByMe: liked,
      likesCount: Math.max(0, p.likesCount + (liked ? 1 : -1)),
      recentLikers: liked
        ? [user.username, ...p.recentLikers.filter((n) => n !== user.username)]
        : p.recentLikers.filter((n) => n !== user.username),
    }));
    if (liked) {
      setBurst(true);
      setTimeout(() => setBurst(false), 450);
    }

    try {
      const res = liked ? await likePost(post._id) : await unlikePost(post._id);
      if (seq === likeSeq.current) {
        onUpdate(post._id, { likedByMe: res.liked, likesCount: res.likesCount, recentLikers: res.recentLikers });
      }
    } catch (err) {
      if (seq === likeSeq.current) onUpdate(post._id, prev);
      toast(errorMessage(err), 'error');
    }
  };

  const share = async () => {
    const url = window.location.origin;
    const text = post.text ? `${post.text.slice(0, 100)} — @${post.authorUsername}` : `Post by @${post.authorUsername}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Social', text, url });
      else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        toast('Copied to clipboard', 'success');
      }
    } catch {
      /* user cancelled */
    }
  };

  const remove = async () => {
    setMenuOpen(false);
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(post._id);
      onRemove(post._id);
      toast('Post deleted', 'success');
    } catch (err) {
      toast(errorMessage(err), 'error');
    }
  };

  const changeCommentCount = (delta, exact) =>
    onUpdate(post._id, (p) => ({ commentsCount: exact ?? Math.max(0, p.commentsCount + delta) }));

  return (
    <article className="card post">
      <header className="post__head">
        <Avatar name={post.authorUsername} size={52} />
        <div className="post__who">
          <div className="post__name-row">
            <span className="post__name">{post.authorName || post.authorUsername}</span>
            {isMine && <span className="badge">You</span>}
          </div>
          <span className="post__handle">@{post.authorUsername}</span>
          <time className="post__time" dateTime={post.createdAt} title={new Date(post.createdAt).toLocaleString()}>
            {timeAgo(post.createdAt)}
          </time>
        </div>
        {isMine && (
          <div className="post__menu">
            <button className="icon-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Post options">
              <IoEllipsisHorizontal />
            </button>
            {menuOpen && (
              <div className="menu menu--small" onMouseLeave={() => setMenuOpen(false)}>
                <button className="menu__item menu__item--danger" onClick={remove}>
                  <IoTrashOutline /> Delete post
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      {post.text && <p className="post__text">{post.text}</p>}

      {post.hasImage && (
        <div className={`post__media${imgLoaded ? ' is-loaded' : ''}`} onDoubleClick={() => !post.likedByMe && toggleLike()}>
          <img src={postImageUrl(post._id)} alt={post.text ? post.text.slice(0, 80) : `Image by ${post.authorUsername}`} loading="lazy" decoding="async" onLoad={() => setImgLoaded(true)} />
          {burst && <IoHeart className="post__burst" />}
        </div>
      )}

      <LikedBy likers={post.recentLikers || []} count={post.likesCount} onClick={() => setShowLikes(true)} />

      <div className="post__divider" />

      <footer className="post__actions">
        <button className={`action action--like${post.likedByMe ? ' is-on' : ''}`} onClick={toggleLike} aria-pressed={post.likedByMe} aria-label={post.likedByMe ? 'Unlike' : 'Like'}>
          {post.likedByMe ? <IoHeart className={burst ? 'pop' : ''} /> : <IoHeartOutline />}
          <span>{compact(post.likesCount)}</span>
        </button>
        <button className={`action action--comment${showComments ? ' is-on' : ''}`} onClick={() => setShowComments((s) => !s)} aria-expanded={showComments} aria-label="Comments">
          <IoChatbox />
          <span>{compact(post.commentsCount)}</span>
        </button>
        <button className="action" onClick={share} aria-label="Share">
          <IoShareSocialOutline />
        </button>
      </footer>

      {!showComments && post.recentComments?.length > 0 && (
        <button className="comment-preview" onClick={() => setShowComments(true)}>
          {post.commentsCount > post.recentComments.length && (
            <span className="muted small">View all {post.commentsCount} comments</span>
          )}
          {post.recentComments.map((c) => (
            <span key={c._id} className="comment-preview__line">
              <strong>@{c.username}</strong> {c.text}
            </span>
          ))}
        </button>
      )}

      {showComments && (
        <CommentSection
          post={post}
          onCountChange={changeCommentCount}
          onPreviewChange={(recentComments) => onUpdate(post._id, { recentComments })}
        />
      )}

      {showLikes && <LikesModal postId={post._id} onClose={() => setShowLikes(false)} />}
    </article>
  );
}

export default memo(PostCard);
