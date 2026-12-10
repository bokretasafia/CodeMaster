import React, { useState } from 'react';
import { FaLock, FaUser } from 'react-icons/fa';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { errorMessage } from '../../api/client';
import robotImage from '../../assets/images/robot.png';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import GoogleButton from './GoogleButton';

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  useDocumentTitle('Login');
  const dest = location.state?.from || '/dashboard';

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: '', general: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.email.trim()) err.email = 'Email is required';
    if (!form.password) err.password = 'Password is required';
    if (Object.keys(err).length) return setErrors(err);
    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(dest, { replace: true });
    } catch (ex) {
      if (ex.response?.data?.verification_required) navigate(`/verify-email?email=${encodeURIComponent(form.email.trim())}`);
      else setErrors({ general: errorMessage(ex, 'Login failed') });
    } finally { setLoading(false); }
  };

  return (
    <div className="login-container">
      <div className="login-form">
        <form className="form-container" onSubmit={submit} noValidate>
          <h1>WELCOME BACK</h1>
          <h2>Welcome back! Please enter your details.</h2>
          {errors.general && <div className="error-message" role="alert">{errors.general}</div>}
          <div className="input-group">
            <FaUser className="icon" />
            <input type="email" name="email" placeholder="Enter your email" autoComplete="email" value={form.email} onChange={change} className={errors.email ? 'error' : ''} />
            <div className="underline"></div>
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>
          <div className="input-group">
            <FaLock className="icon" />
            <input type="password" name="password" placeholder="Enter your password" autoComplete="current-password" value={form.password} onChange={change} className={errors.password ? 'error' : ''} />
            <div className="underline"></div>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>
          <div className="options">
            <div className="remember-me"><input type="checkbox" id="remember" defaultChecked /><label htmlFor="remember">Remember me</label></div>
            <div className="remember-me"><Link to="/forgot-password">Forgot password?</Link></div>
          </div>
          <button className="sign-btn" type="submit" disabled={loading}>{loading ? 'Signing In...' : 'Sign'}</button>
          <GoogleButton label="Sign in with Google" onSuccess={() => navigate(dest, { replace: true })} onError={(m) => setErrors({ general: m })} />
          <p>Don't have an account? <Link to="/signup">Sign up for free!</Link></p>
        </form>
      </div>
      <div className="login-image"><img src={robotImage} alt="AI Robot" /></div>
    </div>
  );
}
