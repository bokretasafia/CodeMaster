import React, { useState } from 'react';
import { FaCode, FaLanguage, FaLock, FaUser } from 'react-icons/fa';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage, fieldErrors } from '../../api/client';
import robotImage from '../../assets/images/robot.png';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { LEVELS } from '../../utils/format';
import GoogleButton from './GoogleButton';

const EMPTY = { full_name: '', email: '', password: '', password2: '', english_level: '', programming_level: '' };

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  useDocumentTitle('Sign up');

  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: '', general: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.full_name.trim()) err.full_name = 'Full name is required';
    if (!form.email.trim()) err.email = 'Email is required';
    if (!form.password) err.password = 'Password is required';
    if (form.password !== form.password2) err.password2 = 'Passwords do not match';
    if (!form.english_level) err.english_level = 'English level is required';
    if (!form.programming_level) err.programming_level = 'Programming level is required';
    if (Object.keys(err).length) return setErrors(err);
    setLoading(true);
    try {
      const r = await auth.signup({ username: form.full_name.trim(), email: form.email.trim(), password: form.password, password2: form.password2,
        english_level: form.english_level, programming_level: form.programming_level });
      if (r.verification_required) navigate(`/verify-email?email=${encodeURIComponent(r.email)}`);
      else navigate('/login');
    } catch (ex) {
      const fe = fieldErrors(ex);
      if (fe.username) { fe.full_name = fe.username; delete fe.username; }
      setErrors(Object.keys(fe).length ? { ...fe, general: '' } : { general: errorMessage(ex, 'Signup failed') });
    } finally { setLoading(false); }
  };

  const Level = ({ name, icon: Icon, placeholder }) => (
    <div className="inputtt-group">
      <Icon className="icon" />
      <select name={name} value={form[name]} onChange={change} className={errors[name] ? 'error' : ''} aria-label={placeholder}>
        <option value="" disabled hidden>{placeholder}</option>
        {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
      </select>
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );
  const Field = ({ name, icon: Icon, type = 'text', placeholder, auto }) => (
    <div className="inputtt-group">
      <Icon className="icon" />
      <input type={type} name={name} placeholder={placeholder} autoComplete={auto} value={form[name]} onChange={change} className={errors[name] ? 'error' : ''} />
      <div className="underline"></div>
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="signup-container">
      <div className="signup-form">
        <form onSubmit={submit} className="formm-container" noValidate>
          <h1>SIGNUP</h1>
          <h2>Welcome!</h2>
          {errors.general && <div className="error-message" role="alert">{errors.general}</div>}
          {Field({ name: 'full_name', icon: FaUser, placeholder: 'Enter your full name', auto: 'name' })}
          {Field({ name: 'email', icon: FaUser, type: 'email', placeholder: 'Enter your email', auto: 'email' })}
          {Field({ name: 'password', icon: FaLock, type: 'password', placeholder: 'Enter your password', auto: 'new-password' })}
          {Field({ name: 'password2', icon: FaLock, type: 'password', placeholder: 'Confirm your password', auto: 'new-password' })}
          {Level({ name: 'english_level', icon: FaLanguage, placeholder: 'Select your English level' })}
          {Level({ name: 'programming_level', icon: FaCode, placeholder: 'Select your programming level' })}
          <button type="submit" className="sign-btn" disabled={loading}>{loading ? 'Signing Up...' : 'Sign Up'}</button>
          <GoogleButton label="Sign up with Google" onSuccess={() => navigate('/assessment')} onError={(m) => setErrors({ general: m })} />
          <p className="loginlink">Already have an account? <Link to="/login">Login</Link></p>
        </form>
      </div>
      <div className="signup-image"><img src={robotImage} alt="AI Robot" /></div>
    </div>
  );
}
