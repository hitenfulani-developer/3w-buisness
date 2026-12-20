import { forwardRef, useRef, useState } from 'react';
import { IoCameraOutline, IoHappyOutline, IoSend, IoClose } from 'react-icons/io5';
import { createPost } from '../api/posts';
import { errorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import compressImage from '../utils/compressImage';

const EMOJIS = ['😀', '😂', '😍', '🥳', '🔥', '👍', '🙏', '💯', '🎉', '❤️', '😎', '🤩', '✨', '🚀', '🌞', '💪'];
const MAX_LEN = 2000;

/**
 * "Create Post" card. Text, image, or both — either one is enough.
 * Calls onCreated(post) so the feed shows the new post instantly.
 */
const CreatePost = forwardRef(function CreatePost({ onCreated }, ref) {
  const toast = useToast();
  const [text, setText] = useState('');
  const [image, setImage] = useState(null); // { file, preview }
  const [showEmoji, setShowEmoji] = useState(false);
  const [posting, setPosting] = useState(false);
  const fileRef = useRef(null);
  const textRef = useRef(null);

  const canPost = (text.trim() || image) && !posting;

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast('Please choose an image file', 'error');
    const compressed = await compressImage(file);
    if (compressed.size > 5 * 1024 * 1024) return toast('Image must be 5 MB or smaller', 'error');
    if (image) URL.revokeObjectURL(image.preview);
    setImage({ file: compressed, preview: URL.createObjectURL(compressed) });
  };

  const removeImage = () => {
    URL.revokeObjectURL(image.preview);
    setImage(null);
  };

  const addEmoji = (emoji) => {
    const el = textRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText((t) => (t.slice(0, start) + emoji + t.slice(end)).slice(0, MAX_LEN));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!canPost) return;
    setPosting(true);
    try {
      const post = await createPost({ text: text.trim(), image: image?.file });
      onCreated?.(post);
      setText('');
      if (image) removeImage();
      setShowEmoji(false);
      toast('Post published!', 'success');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <section className="card composer" ref={ref} aria-label="Create post">
      <div className="composer__head">
        <h2 className="card__title">Create Post</h2>
      </div>

      <form onSubmit={submit}>
        <textarea
          ref={textRef}
          className="composer__input"
          placeholder="What's on your mind?"
          value={text}
          maxLength={MAX_LEN}
          rows={3}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === 'Enter' && submit(e)}
        />

        {image && (
          <div className="composer__preview">
            <img src={image.preview} alt="Selected upload preview" />
            <button type="button" className="composer__remove" onClick={removeImage} aria-label="Remove image">
              <IoClose />
            </button>
          </div>
        )}

        {showEmoji && (
          <div className="emoji-grid">
            {EMOJIS.map((em) => (
              <button type="button" key={em} onClick={() => addEmoji(em)}>
                {em}
              </button>
            ))}
          </div>
        )}

        <div className="composer__bar">
          <div className="composer__tools">
            <button type="button" className="tool-btn" onClick={() => fileRef.current.click()} aria-label="Add image">
              <IoCameraOutline />
            </button>
            <button
              type="button"
              className={`tool-btn${showEmoji ? ' is-active' : ''}`}
              onClick={() => setShowEmoji((s) => !s)}
              aria-label="Add emoji"
            >
              <IoHappyOutline />
            </button>
            {text.length > MAX_LEN * 0.8 && (
              <span className="composer__count">{MAX_LEN - text.length}</span>
            )}
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={pickImage} />
          </div>
          <button type="submit" className="btn btn--outline" disabled={!canPost}>
            {posting ? <span className="spinner spinner--sm" /> : <IoSend />}
            {posting ? 'Posting' : 'Post'}
          </button>
        </div>
      </form>
    </section>
  );
});

export default CreatePost;
