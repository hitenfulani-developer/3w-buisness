import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IoMailOutline, IoLockClosedOutline, IoPersonOutline, IoAt, IoEyeOutline, IoEyeOffOutline } from 'react-icons/io5';
import AuthLayout from './AuthLayout';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';

/** Client-side checks mirror the backend's validation rules. */
const validate = ({ username, email, password }) => {
  if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) return 'Username: 3–20 letters, numbers, _ or .';
  if (!/^\S+@\S+\.\S+$/.test(email)) return 'Please enter a valid email';
  if (password.length < 6) return 'Password must be at least 6 characters';
  return '';
};

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', username: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const problem = validate(form);
    if (problem) return setError(problem);
    setError('');
    setBusy(true);
    try {
      await signup({ ...form, name: form.name.trim() || undefined });
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Create your account" subtitle="Join the community to post, like and comment.">
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <IoPersonOutline />
          <input placeholder="Full name (optional)" autoComplete="name" value={form.name} onChange={set('name')} maxLength={40} />
        </label>
        <label className="field">
          <IoAt />
          <input placeholder="Username" autoComplete="username" value={form.username} onChange={set('username')} maxLength={20} required />
        </label>
        <label className="field">
          <IoMailOutline />
          <input type="email" placeholder="Email" autoComplete="email" value={form.email} onChange={set('email')} required />
        </label>
        <label className="field">
          <IoLockClosedOutline />
          <input type={showPw ? 'text' : 'password'} placeholder="Password (min 6 characters)" autoComplete="new-password" value={form.password} onChange={set('password')} required />
          <button type="button" className="field__toggle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
            {showPw ? <IoEyeOffOutline /> : <IoEyeOutline />}
          </button>
        </label>
        {error && <p className="form__error" role="alert">{error}</p>}
        <button className="btn btn--white btn--block" disabled={busy}>
          {busy ? <span className="spinner spinner--sm spinner--dark" /> : null}
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>
      <div className="divider"><span>Already have an account?</span></div>
      <Link to="/login" className="btn btn--ghost btn--block">Log in</Link>
    </AuthLayout>
  );
}
