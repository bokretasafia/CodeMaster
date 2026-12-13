import React, { useState } from 'react';
import { LuCode, LuLanguages, LuLock, LuMail, LuUser } from 'react-icons/lu';
import { Link, useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage, fieldErrors } from '../../api/client';
import AuthLayout from '../../components/layout/AuthLayout';
import { LEVELS } from '../../utils/format';
import GoogleButton from './GoogleButton';

const EMPTY = { full_name: '', email: '', password: '', password2: '', english_level: '', programming_level: '' };

function Field({ id, label, icon: Icon, error, children, hint }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="input-icon"><Icon aria-hidden="true" />{children}</div>
      {hint && !error && <span className="hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export default function Signup() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const change = (e) => { setForm({ ...form, [e.target.name]: e.target.value }); setErrors({ ...errors, [e.target.name]: '', general: '' }); };

  const submit = async (e) => {
    e.preventDefault();
    const err = {};
    if (!form.full_name.trim()) err.full_name = 'Enter your full name.';
    if (!form.email.trim()) err.email = 'Enter your email address.';
    if (!form.password) err.password = 'Choose a password.';
    if (form.password !== form.password2) err.password2 = 'The passwords do not match.';
    if (!form.english_level) err.english_level = 'Choose your English level.';
    if (!form.programming_level) err.programming_level = 'Choose your programming level.';
    if (Object.keys(err).length) return setErrors(err);
    setLoading(true);
    try {
      const r = await auth.signup({ username: form.full_name.trim(), email: form.email.trim(), password: form.password, password2: form.password2, english_level: form.english_level, programming_level: form.programming_level });
      navigate(r.verification_required ? `/verify-email?email=${encodeURIComponent(r.email)}` : '/login');
    } catch (ex) {
      const fe = fieldErrors(ex);
      if (fe.username) { fe.full_name = fe.username; delete fe.username; }
      setErrors(Object.keys(fe).length ? fe : { general: errorMessage(ex, 'Signup failed') });
    } finally { setLoading(false); }
  };
  const err = (k) => (errors[k] ? 'input-error' : '');

  return (
    <AuthLayout title="Create your account" subtitle="Free, and your levels can be changed later." footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        {errors.general && <div className="form-error" role="alert">{errors.general}</div>}
        <Field id="full_name" label="Full name" icon={LuUser} error={errors.full_name}><input id="full_name" className={`input ${err('full_name')}`} name="full_name" autoComplete="name" value={form.full_name} onChange={change} /></Field>
        <Field id="email" label="Email" icon={LuMail} error={errors.email}><input id="email" type="email" className={`input ${err('email')}`} name="email" autoComplete="email" value={form.email} onChange={change} /></Field>
        <div className="grid-2" style={{ '--gap': '1rem' }}>
          <Field id="password" label="Password" icon={LuLock} error={errors.password} hint="At least 8 characters."><input id="password" type="password" className={`input ${err('password')}`} name="password" autoComplete="new-password" value={form.password} onChange={change} /></Field>
          <Field id="password2" label="Confirm password" icon={LuLock} error={errors.password2}><input id="password2" type="password" className={`input ${err('password2')}`} name="password2" autoComplete="new-password" value={form.password2} onChange={change} /></Field>
        </div>
        <div className="grid-2" style={{ '--gap': '1rem' }}>
          <Field id="english_level" label="English level" icon={LuLanguages} error={errors.english_level}>
            <select id="english_level" className={`select ${err('english_level')}`} name="english_level" value={form.english_level} onChange={change} aria-label="Select your English level"><option value="" disabled>Select…</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          </Field>
          <Field id="programming_level" label="Programming level" icon={LuCode} error={errors.programming_level}>
            <select id="programming_level" className={`select ${err('programming_level')}`} name="programming_level" value={form.programming_level} onChange={change} aria-label="Select your programming level"><option value="" disabled>Select…</option>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          </Field>
        </div>
        <button type="submit" className="btn btn-block" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
        <div className="divider-text"><span>or</span></div>
        <GoogleButton label="Sign up with Google" onSuccess={() => navigate('/assessment')} onError={(m) => setErrors({ general: m })} />
      </form>
    </AuthLayout>
  );
}
