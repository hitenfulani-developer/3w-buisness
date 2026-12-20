import { useEffect, useState } from 'react';
import { IoHeart } from 'react-icons/io5';
import Modal from './Modal';
import Avatar from './Avatar';
import { fetchLikes } from '../api/posts';
import { errorMessage } from '../api/client';
import timeAgo from '../utils/timeAgo';

/** Lists the usernames of everyone who liked a post. */
export default function LikesModal({ postId, onClose }) {
  const [likes, setLikes] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLikes(postId).then(setLikes).catch((e) => setError(errorMessage(e)));
  }, [postId]);

  return (
    <Modal title="Liked by" onClose={onClose}>
      {error && <p className="muted">{error}</p>}
      {!likes && !error && <div className="center"><span className="spinner" /></div>}
      {likes?.length === 0 && <p className="muted center">No likes yet</p>}
      <ul className="user-list">
        {likes?.map((l) => (
          <li key={l.user}>
            <Avatar name={l.username} size={38} />
            <div>
              <strong>@{l.username}</strong>
              {l.createdAt && <span className="muted small">{timeAgo(l.createdAt)}</span>}
            </div>
            <IoHeart className="user-list__icon" />
          </li>
        ))}
      </ul>
    </Modal>
  );
}
