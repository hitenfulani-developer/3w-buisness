/** Shared layout for login/signup, modelled on TaskPlanet's sign-in screen. */
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth">
      <div className="auth__hero">
        <svg className="auth__art" viewBox="0 0 320 200" aria-hidden="true">
          <rect x="40" y="120" width="240" height="40" rx="10" fill="#cfe6dd" />
          <rect x="60" y="100" width="200" height="24" rx="8" fill="#e8f3ef" />
          <rect x="150" y="40" width="42" height="64" rx="6" fill="#2fa7a0" />
          <rect x="196" y="62" width="36" height="42" rx="6" fill="#e8435a" />
          <rect x="236" y="76" width="30" height="28" rx="6" fill="#f6c343" />
          <circle cx="98" cy="70" r="16" fill="#1f3b73" />
          <rect x="84" y="86" width="28" height="30" rx="8" fill="#e8435a" />
          <circle cx="250" cy="140" r="20" fill="#fff" stroke="#2fa7a0" strokeWidth="6" />
          <path d="M250 130v10l7 5" stroke="#2fa7a0" strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M20 40 C60 10, 90 60, 130 30 S 200 10, 230 30 S 290 20, 300 10" stroke="#e8435a" strokeWidth="4" fill="none" />
          {[20, 130, 230, 300].map((x, i) => (
            <circle key={x} cx={x} cy={[40, 30, 30, 10][i]} r="6" fill="#fff" stroke="#e8435a" strokeWidth="3" />
          ))}
        </svg>
        <h2 className="auth__tagline">A Platform To Share &amp; Connect</h2>
        <p className="auth__sub">Post updates, like and comment with the community</p>
      </div>
      <div className="auth__sheet">
        <h1>{title}</h1>
        <p className="auth__lead">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}
