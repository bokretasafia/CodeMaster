import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import robotImage from '../../assets/images/robot.png';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);
  useDocumentTitle('Forgot password');

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setMsg({ error: 'Email is required', info: '' });
    setLoading(true);
    try { const r = await auth.resetRequest(email.trim()); setMsg({ error: '', info: r.message }); }
    catch (ex) { setMsg({ error: errorMessage(ex), info: '' }); }
    finally { setLoading(false); }
  };

  return (
    <div className="forgot-password-container">
      <div className="background-box" style={{ backgroundImage: `url(${robotImage})` }}>
        <form className="forgot-password-box" onSubmit={submit}>
          <h1>Forgot Password?</h1>
          <h3>Email</h3>
          <input className="inputtt" type="email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
          {msg.error && <div className="error-message" role="alert">{msg.error}</div>}
          {msg.info && <div className="success-message">{msg.info}</div>}
          <button className="reset-btn" type="submit" disabled={loading}>{loading ? 'Sending…' : 'Reset Password'}</button>
          <p>Remembered your password? <Link to="/login">Go back to Login</Link></p>
        </form>
      </div>
    </div>
  );
}
