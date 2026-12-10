import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import ForgotModal from '../../components/ui/ForgotModal';

/** Landing page of the e-mailed reset link: /reset-password?uid=…&token=… */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.new_password) return setMsg({ error: 'New password is required', info: '' });
    if (form.new_password !== form.confirm_password) return setMsg({ error: 'Passwords do not match', info: '' });
    setLoading(true);
    try {
      await auth.resetConfirm({ uid: params.get('uid'), token: params.get('token'), ...form });
      navigate('/success-password-reset');
    } catch (ex) { setMsg({ error: errorMessage(ex, 'Password reset failed'), info: '' }); }
    finally { setLoading(false); }
  };

  return (
    <ForgotModal title="Reset your Password" onSubmit={submit} loading={loading} button="Reset password" busy="Resetting..." msg={msg}>
      <label className="forgot-label" htmlFor="np">New Password</label>
      <input id="np" type="password" autoComplete="new-password" className="forgot-input" placeholder="Enter new password ...." value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} />
      <label className="forgot-label" htmlFor="cp">Confirm New Password</label>
      <input id="cp" type="password" autoComplete="new-password" className="forgot-input" placeholder="Confirm new password ...." value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} />
    </ForgotModal>
  );
}
