import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import robotImage from '../../assets/images/robot.png';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const email = params.get('email') || '';
  const { verifyEmail } = useAuth();
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);
  useDocumentTitle('Verify email');

  const submit = async (e) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) return setMsg({ error: 'Enter the 6-digit code from your email.', info: '' });
    setLoading(true);
    try { await verifyEmail(email, code.trim()); navigate('/email-verified'); }
    catch (ex) { setMsg({ error: errorMessage(ex, 'Invalid code'), info: '' }); }
    finally { setLoading(false); }
  };
  const resend = async () => {
    try { await auth.resendCode(email); setMsg({ error: '', info: 'A new code was sent.' }); } catch (ex) { setMsg({ error: errorMessage(ex), info: '' }); }
  };

  return (
    <div className="forgot-password-container">
      <div className="background-box" style={{ backgroundImage: `url(${robotImage})` }}>
        <form className="forgot-password-box" onSubmit={submit}>
          <h1>Verify Email</h1>
          <h3>Check {email || 'your email'} and enter the code</h3>
          <input className="inputttt" id="code" type="text" inputMode="numeric" maxLength={6} placeholder="Enter code" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Verification code" />
          {msg.error && <div className="error-message" role="alert">{msg.error}</div>}
          {msg.info && <div className="success-message">{msg.info}</div>}
          <button className="reset-btn" type="submit" disabled={loading}>{loading ? 'Verifying…' : 'Verify Email'}</button>
          <p>Didn't get it? <a href="#resend" onClick={(e) => { e.preventDefault(); resend(); }}>Resend code</a></p>
          <p>Want to change email? <Link to="/signup">Go back to Signup</Link></p>
        </form>
      </div>
    </div>
  );
}
