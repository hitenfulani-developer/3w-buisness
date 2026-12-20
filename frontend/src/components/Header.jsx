import { IoMoonOutline, IoSunnyOutline, IoLogOutOutline } from 'react-icons/io5';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from './Avatar';

/** Sticky top bar: page title, post count chip, theme toggle, profile menu. */
export default function Header({ myPostCount }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !menuRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <header className="topbar">
      <div className="topbar__inner">
        <h1 className="topbar__title">Social</h1>
        <div className="topbar__actions">
          {myPostCount != null && (
            <span className="chip chip--stat" title="Your posts">
              <span className="chip__num">{myPostCount}</span> Posts
            </span>
          )}
          <button className="icon-btn icon-btn--theme" onClick={toggle} aria-label="Toggle theme">
            {theme === 'dark' ? <IoMoonOutline /> : <IoSunnyOutline />}
          </button>
          <div className="profile" ref={menuRef}>
            <button className="profile__btn" onClick={() => setOpen((o) => !o)} aria-label="Account menu">
              <Avatar name={user?.username} size={42} ring />
            </button>
            {open && (
              <div className="menu">
                <div className="menu__user">
                  <strong>{user?.name}</strong>
                  <span>@{user?.username}</span>
                </div>
                <button className="menu__item menu__item--danger" onClick={logout}>
                  <IoLogOutOutline /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
