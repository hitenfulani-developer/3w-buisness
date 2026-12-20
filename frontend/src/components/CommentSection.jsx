import { useEffect, useRef, useState } from 'react';
import { IoSend, IoTrashOutline } from 'react-icons/io5';
import Avatar from './Avatar';
import { addComment, deleteComment, fetchComments } from '../api/posts';
import { errorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import timeAgo from '../utils/timeAgo';

/**
 * Full comment thread for a post, loaded when opened.
 * New comments appear immediately (optimistic) and the parent's counter is
 * updated through onCountChange.
 */
export default function CommentSection({ post, onCountChange, onPreviewChange }) {
  const { user } = useAuth();
  const toast = useToast();
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    let alive = true;
    fetchComments(post._id)
      .then((c) => alive && setComments(c))
      .catch((e) => alive && toast(errorMessage(e), 'error'));
    inputRef.current?.focus({ preventScroll: true });
    return () => {
      alive = false;
    };
  }, [post._id, toast]);

  // Keep the card's collapsed preview (last 2 comments) in sync with the thread.
  const previewRef = useRef(onPreviewChange);
  previewRef.current = onPreviewChange;
  useEffect(() => {
    if (comments) previewRef.current(comments.filter((c) => !c.pending).slice(-2));
  }, [comments]);

  // Keep the newest comment in view.
  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [comments?.length]);

  const submit = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending) return;

    const temp = { _id: `temp-${Date.now()}`, user: user.id, username: user.username, text: value, createdAt: new Date().toISOString(), pending: true };
    setComments((c) => [...(c || []), temp]);
    onCountChange(1);
    setText('');
    setSending(true);

    try {
      const { comment, commentsCount } = await addComment(post._id, value);
      setComments((c) => c.map((x) => (x._id === temp._id ? comment : x)));
      onCountChange(0, commentsCount);
    } catch (err) {
      setComments((c) => c.filter((x) => x._id !== temp._id));
      onCountChange(-1);
      setText(value);
      toast(errorMessage(err), 'error');
    } finally {
      setSending(false);
    }
  };

  const remove = async (comment) => {
    const before = comments;
    const next = comments.filter((c) => c._id !== comment._id);
    setComments(next);
    onCountChange(-1);
    try {
      const { commentsCount } = await deleteComment(post._id, comment._id);
      onCountChange(0, commentsCount);
    } catch (err) {
      setComments(before);
      onCountChange(1);
      toast(errorMessage(err), 'error');
    }
  };

  return (
    <div className="comments">
      {!comments && (
        <div className="center">
          <span className="spinner spinner--sm" />
        </div>
      )}
      {comments?.length === 0 && <p className="muted small center">Be the first to comment</p>}
      {comments?.length > 0 && (
        <ul className="comments__list" ref={listRef}>
          {comments.map((c) => (
            <li key={c._id} className={`comment${c.pending ? ' is-pending' : ''}`}>
              <Avatar name={c.username} size={32} />
              <div className="comment__bubble">
                <div className="comment__meta">
                  <strong>@{c.username}</strong>
                  <span>{timeAgo(c.createdAt)}</span>
                </div>
                <p>{c.text}</p>
              </div>
              {String(c.user) === String(user?.id) && !c.pending && (
                <button className="comment__delete" onClick={() => remove(c)} aria-label="Delete comment">
                  <IoTrashOutline />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <form className="comment-form" onSubmit={submit}>
        <Avatar name={user?.username} size={32} />
        <input
          ref={inputRef}
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a comment..."
          aria-label="Write a comment"
        />
        <button type="submit" className="comment-form__send" disabled={!text.trim()} aria-label="Send comment">
          <IoSend />
        </button>
      </form>
    </div>
  );
}
