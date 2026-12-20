import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { IoMailOutline, IoLockClosedOutline, IoEyeOutline, IoEyeOffOutline } from 'react-icons/io5';
import AuthLayout from './AuthLayout';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(form);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to see what everyone is sharing.">
      <form className="form" onSubmit={submit} noValidate>
        <label className="field">
          <IoMailOutline />
          <input type="text" autoComplete="username" placeholder="Email or username" value={form.email} onChange={set('email')} required />
        </label>
        <label className="field">
          <IoLockClosedOutline />
          <input type={showPw ? 'text' : 'password'} autoComplete="current-password" placeholder="Password" value={form.password} onChange={set('password')} required />
          <button type="button" className="field__toggle" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? 'Hide password' : 'Show password'}>
            {showPw ? <IoEyeOffOutline /> : <IoEyeOutline />}
          </button>
        </label>
        {error && <p className="form__error" role="alert">{error}</p>}
        <button className="btn btn--white btn--block" disabled={busy || !form.email || !form.password}>
          {busy ? <span className="spinner spinner--sm spinner--dark" /> : null}
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <div className="divider"><span>New here?</span></div>
      <Link to="/signup" className="btn btn--ghost btn--block">Create an account</Link>
    </AuthLayout>
  );
}
