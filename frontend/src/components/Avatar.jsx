import { avatarGradient, initials } from '../utils/avatar';

/** Round gradient avatar with initials (users have no uploaded photo). */
export default function Avatar({ name, size = 48, ring = false }) {
  return (
    <span
      className={`avatar${ring ? ' avatar--ring' : ''}`}
      style={{ width: size, height: size, background: avatarGradient(name), fontSize: size * 0.38 }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
