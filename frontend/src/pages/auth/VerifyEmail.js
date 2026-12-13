import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import AuthLayout from '../../components/layout/AuthLayout';
import { useAuth } from '../../context/AuthContext';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email') || '';
  const { verifyEmail } = useAuth();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) return setMsg({ error: 'Enter the 6-digit code from your email.', info: '' });
    setLoading(true);
    try { await verifyEmail(email, code.trim()); navigate('/email-verified'); }
    catch (ex) { setMsg({ error: errorMessage(ex, 'That code is not valid.'), info: '' }); }
    finally { setLoading(false); }
  };
  const resend = async () => {
    try { await auth.resendCode(email); setMsg({ error: '', info: 'A new code is on its way.' }); } catch (ex) { setMsg({ error: errorMessage(ex), info: '' }); }
  };

  return (
    <AuthLayout title="Check your email" subtitle={`We sent a 6-digit code to ${email || 'your address'}.`} footer={<>Wrong address? <Link to="/signup">Go back to sign up</Link></>}>
      <form className="stack" onSubmit={submit}>
        <div className="field"><label htmlFor="code">Verification code</label>
          <input id="code" className="input code-input" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} aria-label="Verification code" /></div>
        {msg.error && <div className="form-error" role="alert">{msg.error}</div>}
        {msg.info && <div className="form-success">{msg.info}</div>}
        <button className="btn btn-block" type="submit" disabled={loading}>{loading ? 'Verifying…' : 'Verify email'}</button>
        <button type="button" className="btn btn-quiet" onClick={resend}>Send a new code</button>
      </form>
    </AuthLayout>
  );
}
