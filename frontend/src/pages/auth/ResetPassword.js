import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import AuthLayout from '../../components/layout/AuthLayout';

/** Landing page of the e-mailed reset link: /reset-password?uid=…&token=… */
export default function ResetPassword() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ new_password: '', confirm_password: '' });
  const [msg, setMsg] = useState({ error: '' });
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!form.new_password) return setMsg({ error: 'Choose a new password.' });
    if (form.new_password !== form.confirm_password) return setMsg({ error: 'The passwords do not match.' });
    setLoading(true);
    try { await auth.resetConfirm({ uid: params.get('uid'), token: params.get('token'), ...form }); navigate('/success-password-reset'); }
    catch (ex) { setMsg({ error: errorMessage(ex, 'This link is no longer valid. Request a new one.') }); } finally { setLoading(false); }
  };
  return (
    <AuthLayout title="Choose a new password">
      <form className="stack" onSubmit={submit}>
        <div className="field"><label htmlFor="np">New password</label><input id="np" type="password" autoComplete="new-password" className="input" value={form.new_password} onChange={(e) => setForm({ ...form, new_password: e.target.value })} /></div>
        <div className="field"><label htmlFor="cp">Confirm new password</label><input id="cp" type="password" autoComplete="new-password" className="input" value={form.confirm_password} onChange={(e) => setForm({ ...form, confirm_password: e.target.value })} /></div>
        {msg.error && <div className="form-error" role="alert">{msg.error}</div>}
        <button className="btn btn-block" type="submit" disabled={loading}>{loading ? 'Saving…' : 'Save new password'}</button>
      </form>
    </AuthLayout>
  );
}
