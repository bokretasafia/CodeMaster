import React, { useState } from 'react';
import { LuMail } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import AuthLayout from '../../components/layout/AuthLayout';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setMsg({ error: 'Enter your email address.', info: '' });
    setLoading(true);
    try { const r = await auth.resetRequest(email.trim()); setMsg({ error: '', info: r.message }); }
    catch (ex) { setMsg({ error: errorMessage(ex), info: '' }); } finally { setLoading(false); }
  };
  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we will send you a link." footer={<>Remembered it? <Link to="/login">Back to log in</Link></>}>
      <form className="stack" onSubmit={submit} noValidate>
        <div className="field"><label htmlFor="email">Email</label>
          <div className="input-icon"><LuMail aria-hidden="true" /><input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" /></div></div>
        {msg.error && <div className="form-error" role="alert">{msg.error}</div>}
        {msg.info && <div className="form-success">{msg.info}</div>}
        <button className="btn btn-block" type="submit" disabled={loading}>{loading ? 'Sending…' : 'Send reset link'}</button>
      </form>
    </AuthLayout>
  );
}
