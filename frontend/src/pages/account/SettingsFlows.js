import React, { useState } from 'react';
import { LuCircleCheck } from 'react-icons/lu';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import FormCard from '../../components/ui/FormCard';
import { useAuth } from '../../context/AuthContext';

const useForm = (initial) => {
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);
  return { v, set: (k) => (e) => setV({ ...v, [k]: e.target.value }), msg, setMsg, loading, setLoading };
};
const Pw = ({ id, label, value, onChange, auto = 'new-password' }) => (
  <div className="field"><label htmlFor={id}>{label}</label><input id={id} type="password" autoComplete={auto} className="input" value={value} onChange={onChange} /></div>
);

/** Settings: e-mail a 6-digit code to the account address. */
export function ForgotPasswordProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const f = useForm({});
  const submit = async (e) => {
    e.preventDefault(); f.setLoading(true);
    try { await auth.codeRequest(); navigate('/reset-password-profile'); } catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <FormCard title="Forgot your password?" subtitle="We will e-mail a 6-digit code to your account address." onSubmit={submit} loading={f.loading} button="Send reset code" busy="Sending…" msg={f.msg}>
      <div className="field"><label htmlFor="em">E-mail</label><input id="em" type="email" value={user.email} readOnly className="input" /></div>
    </FormCard>
  );
}

export function ResetPasswordProfile() {
  const navigate = useNavigate();
  const f = useForm({ code: '', new_password: '', confirm_password: '' });
  const save = async (e) => {
    e.preventDefault();
    if (f.v.new_password !== f.v.confirm_password) return f.setMsg({ error: 'The passwords do not match.', info: '' });
    f.setLoading(true);
    try { await auth.codeConfirm({ code: f.v.code.trim(), new_password: f.v.new_password, confirm_password: f.v.confirm_password }); navigate('/successful-reset-password-profile'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <FormCard title="Reset your password" subtitle="Enter the code we e-mailed you and choose a new password." onSubmit={save} loading={f.loading} button="Reset password" busy="Saving…" msg={f.msg} back={{ to: '/forgot-password-profile', label: 'the previous step' }}>
      <div className="field"><label htmlFor="c">E-mail code</label><input id="c" className="input code-input" inputMode="numeric" maxLength={6} value={f.v.code} onChange={f.set('code')} /></div>
      <Pw id="n" label="New password" value={f.v.new_password} onChange={f.set('new_password')} />
      <Pw id="cn" label="Confirm new password" value={f.v.confirm_password} onChange={f.set('confirm_password')} />
    </FormCard>
  );
}

export function ChangePasswordProfile() {
  const navigate = useNavigate();
  const f = useForm({ current_password: '', new_password: '', confirm_password: '' });
  const submit = async (e) => {
    e.preventDefault();
    if (f.v.new_password !== f.v.confirm_password) return f.setMsg({ error: 'The passwords do not match.', info: '' });
    f.setLoading(true);
    try { await auth.changePassword(f.v); navigate('/successful-password-change-profile'); } catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <FormCard title="Change password" onSubmit={submit} loading={f.loading} button="Change password" busy="Saving…" msg={f.msg}>
      <Pw id="current_password" label="Current password" auto="current-password" value={f.v.current_password} onChange={f.set('current_password')} />
      <Pw id="new_password" label="New password" value={f.v.new_password} onChange={f.set('new_password')} />
      <Pw id="confirm_password" label="Confirm new password" value={f.v.confirm_password} onChange={f.set('confirm_password')} />
    </FormCard>
  );
}

export function ChangeEmailProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const f = useForm({ new_email: '' });
  const submit = async (e) => {
    e.preventDefault(); f.setLoading(true);
    try { await auth.changeEmail(f.v.new_email.trim()); navigate('/confirm-email-change', { state: { newEmail: f.v.new_email.trim() } }); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <FormCard title="Change e-mail" subtitle="We send a code to your current address and another to the new one." onSubmit={submit} loading={f.loading} button="Send verification codes" busy="Sending…" msg={f.msg}>
      <div className="field"><label>Current e-mail</label><input type="email" value={user.email} readOnly className="input" aria-label="Current e-mail" /></div>
      <div className="field"><label htmlFor="ne">New e-mail</label><input id="ne" type="email" className="input" value={f.v.new_email} onChange={f.set('new_email')} /></div>
    </FormCard>
  );
}

export function ConfirmEmailChange() {
  const { user, reload } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const f = useForm({ old_code: '', new_code: '' });
  const submit = async (e) => {
    e.preventDefault(); f.setLoading(true);
    try { await auth.changeEmailConfirm({ new_email: state?.newEmail, old_code: f.v.old_code.trim(), new_code: f.v.new_code.trim() }); await reload(); navigate('/successful-email-change-profile'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  if (!state?.newEmail) return <AppLayout title="Confirm e-mail change" back={{ to: '/settings', label: 'Settings' }} width="narrow"><p>Start from <Link to="/change-email-profile">Change e-mail</Link>.</p></AppLayout>;
  return (
    <FormCard title="Confirm e-mail change" subtitle="Enter both codes to finish." onSubmit={submit} loading={f.loading} button="Confirm change" busy="Confirming…" msg={f.msg} back={{ to: '/change-email-profile', label: 'Change e-mail' }}>
      <div className="field"><label htmlFor="oc">Code sent to {user.email}</label><input id="oc" className="input code-input" inputMode="numeric" maxLength={6} placeholder="Old e-mail code" value={f.v.old_code} onChange={f.set('old_code')} required /></div>
      <div className="field"><label htmlFor="nc">Code sent to {state.newEmail}</label><input id="nc" className="input code-input" inputMode="numeric" maxLength={6} placeholder="New e-mail code" value={f.v.new_code} onChange={f.set('new_code')} required /></div>
    </FormCard>
  );
}

export function DeleteAccount() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const f = useForm({ password: '' });
  const del = async (e) => {
    e.preventDefault();
    if (!window.confirm('This permanently deletes your account and all progress. Continue?')) return;
    f.setLoading(true);
    try { await auth.deleteAccount(f.v.password); await logout(); navigate('/successful-delete-account'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <FormCard title="Delete account" subtitle="Enter your password to confirm. This cannot be undone." onSubmit={del} loading={f.loading} button="Delete my account" busy="Deleting…" msg={f.msg} danger>
      <Pw id="pw" label="Password" auto="current-password" value={f.v.password} onChange={f.set('password')} />
    </FormCard>
  );
}

const Done = ({ title, text, back = '/settings' }) => (
  <AppLayout title={title} width="narrow" headless documentTitle={title}>
    <section className="panel stack result"><LuCircleCheck className="result-icon" aria-hidden="true" /><h1>{title}</h1>{text && <p className="muted">{text}</p>}<Link to={back} className="btn">Back to settings</Link></section>
  </AppLayout>
);
export const EmailChanged = () => <Done title="E-mail changed" text="Use your new address the next time you log in." />;
export const PasswordChanged = () => <Done title="Password changed" text="Use your new password the next time you log in." />;
export const PasswordResetProfileDone = () => <Done title="Password reset" text="Use your new password the next time you log in." />;
export function AccountDeleted() {
  return (
    <div className="auth"><main className="auth-main"><div className="auth-card"><div className="stack result"><LuCircleCheck className="result-icon" aria-hidden="true" /><h1>Account deleted</h1><p className="muted">Your account and progress were removed. We are sorry to see you go.</p><Link to="/home" className="btn">Back to home</Link></div></div></main></div>
  );
}
