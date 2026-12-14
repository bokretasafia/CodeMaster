import React, { useState } from 'react';
import { LuLock, LuMail } from 'react-icons/lu';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import AuthLayout from '../../components/layout/AuthLayout';
import { useAuth } from '../../context/AuthContext';
import GoogleButton from './GoogleButton';
import { safeDestination } from '../../utils/redirect';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const dest = safeDestination(location.state?.from);
  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: '', general: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.email.trim()) err.email = 'Enter your email address.';
    if (!form.password) err.password = 'Enter your password.';
    if (Object.keys(err).length) return setErrors(err);
    setLoading(true);
    try { await login(form.email.trim(), form.password); navigate(dest, { replace: true }); }
    catch (ex) {
      if (ex.response?.data?.verification_required) navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}`);
      else setErrors({ general: errorMessage(ex, 'Login failed') });
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to pick up where you left off." footer={<>New to CodeMaster? <Link to="/signup">Create an account</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors.general && <div className="form-error" role="alert">{errors.general}</div>}
        <div className="field">
          <label htmlFor="email">Email</label>
          <div className="input-icon"><LuMail aria-hidden="true" /><input id="email" className={`input ${errors.email ? 'input-error' : ''}`} type="email" name="email" placeholder="you@example.com" autoComplete="email" value={form.email} onChange={change} aria-invalid={!!errors.email} /></div>
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <div className="input-icon"><LuLock aria-hidden="true" /><input id="password" className={`input ${errors.password ? 'input-error' : ''}`} type="password" name="password" placeholder="Your password" autoComplete="current-password" value={form.password} onChange={change} aria-invalid={!!errors.password} /></div>
          {errors.password && <span className="field-error">{errors.password}</span>}
        </div>
        <div className="cluster cluster-between"><label className="check"><input type="checkbox" defaultChecked /> Remember me</label><Link to="/forgot-password">Forgot password?</Link></div>
        <button className="btn btn-block" type="submit" disabled={loading}>{loading ? 'Logging in…' : 'Log in'}</button>
        <div className="divider-text"><span>or</span></div>
        <GoogleButton label="Continue with Google" onSuccess={() => navigate(dest, { replace: true })} onError={(m) => setErrors({ general: m })} />
      </form>
    </AuthLayout>
  );
}
