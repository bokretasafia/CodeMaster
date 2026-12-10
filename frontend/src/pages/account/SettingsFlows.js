import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import ForgotModal from '../../components/ui/ForgotModal';
import Navbar from '../../components/layout/NavbarProfile';
import Sidebar from '../../components/layout/Sidebar';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const useForm = (initial) => {
  const [v, setV] = useState(initial);
  const [msg, setMsg] = useState({ error: '', info: '' });
  const [loading, setLoading] = useState(false);
  return { v, set: (k) => (e) => setV({ ...v, [k]: e.target.value }), msg, setMsg, loading, setLoading };
};

/** Settings ▸ Forgot password: e-mail a 6-digit code to the account address. */
export function ForgotPasswordProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const f = useForm({});
  const submit = async (e) => {
    e.preventDefault(); f.setLoading(true);
    try { await auth.codeRequest(); navigate('/reset-password-profile'); } catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <ForgotModal title="Forgot Password ?" onSubmit={submit} loading={f.loading} button="Send Reset Code" busy="Sending..." msg={f.msg}>
      <label className="forgot-label" htmlFor="em">Email</label>
      <input id="em" type="email" value={user.email} readOnly className="forgot-input" />
    </ForgotModal>
  );
}

/** Enter the e-mailed code + a new password. */
export function ResetPasswordProfile() {
  const navigate = useNavigate();
  const f = useForm({ code: '', new_password: '', confirm_password: '' });
  useDocumentTitle('Reset password');
  const save = async () => {
    if (f.v.new_password !== f.v.confirm_password) return f.setMsg({ error: 'Passwords do not match', info: '' });
    f.setLoading(true);
    try { await auth.codeConfirm({ code: f.v.code.trim(), new_password: f.v.new_password, confirm_password: f.v.confirm_password }); navigate('/successful-reset-password-profile'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <div className="profile4-container">
      <Sidebar />
      <div className="profile4-content">
        <div>
          <h1 className="section-title">Settings</h1>
          <div className="profilee4-main">
            <div className="edit-form4">
              <h2 className="labell4">Reset your Password</h2>
              <div className="form4-group"><label className="labelll" htmlFor="c">Enter email code</label><input id="c" type="text" inputMode="numeric" maxLength={6} value={f.v.code} onChange={f.set('code')} className="input-field" /></div>
              <div className="form4-group"><label className="labelll" htmlFor="n">New Password</label><input id="n" type="password" value={f.v.new_password} onChange={f.set('new_password')} className="input-field" autoComplete="new-password" /></div>
              <div className="form4-group"><label className="labelll" htmlFor="cn">Confirm New Password</label><input id="cn" type="password" value={f.v.confirm_password} onChange={f.set('confirm_password')} className="input-field" autoComplete="new-password" /></div>
              {f.msg.error && <div className="error-message" role="alert">{f.msg.error}</div>}
              <div className="but4"><button className="save-btn" onClick={save} disabled={f.loading}>{f.loading ? 'Saving…' : 'Reset Password'}</button></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Change password while logged in (current + new). */
export function ChangePasswordProfile() {
  const navigate = useNavigate();
  const f = useForm({ current_password: '', new_password: '', confirm_password: '' });
  const submit = async (e) => {
    e.preventDefault();
    if (f.v.new_password !== f.v.confirm_password) return f.setMsg({ error: 'Passwords do not match', info: '' });
    f.setLoading(true);
    try { await auth.changePassword(f.v); navigate('/successful-password-change-profile'); } catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <ForgotModal title="Change Password" onSubmit={submit} loading={f.loading} button="Change Password" busy="Saving..." msg={f.msg}>
      {[['current_password', 'Current Password', 'current-password'], ['new_password', 'New Password', 'new-password'], ['confirm_password', 'Confirm New Password', 'new-password']].map(([k, l, a]) => (
        <React.Fragment key={k}><label className="forgot-label" htmlFor={k}>{l}</label>
          <input id={k} type="password" autoComplete={a} value={f.v[k]} onChange={f.set(k)} className="forgot-input" /></React.Fragment>
      ))}
    </ForgotModal>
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
    <ForgotModal title="Change Email" onSubmit={submit} loading={f.loading} button="Send Verification Codes" busy="Sending..." msg={f.msg}>
      <label className="forgot-label">Current Email</label>
      <input type="email" value={user.email} readOnly className="forgot-input" />
      <label className="forgot-label" htmlFor="ne">New Email</label>
      <input id="ne" type="email" value={f.v.new_email} onChange={f.set('new_email')} className="forgot-input" placeholder="Enter your new email" />
    </ForgotModal>
  );
}

export function ConfirmEmailChange() {
  const { user, reload } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const f = useForm({ old_code: '', new_code: '' });
  useDocumentTitle('Confirm email change');
  const submit = async (e) => {
    e.preventDefault(); f.setLoading(true);
    try { await auth.changeEmailConfirm({ new_email: state?.newEmail, old_code: f.v.old_code.trim(), new_code: f.v.new_code.trim() }); await reload(); navigate('/successful-email-change-profile'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  if (!state?.newEmail) return <div className="confirm-email-bg"><div className="confirm-email-glass"><p className="confirm-email-desc">Start from <Link to="/change-email-profile">Change Email</Link>.</p></div></div>;
  return (
    <div className="confirm-email-bg">
      <div className="confirm-email-glass">
        <h2 className="confirm-email-title">Confirm Email Change</h2>
        <p className="confirm-email-desc">Enter the code sent to your old email:<br /><b>{user.email}</b></p>
        <form onSubmit={submit}>
          <input className="confirm-email-input" type="text" inputMode="numeric" maxLength={6} placeholder="Code from old email" value={f.v.old_code} onChange={f.set('old_code')} required />
          <p className="confirm-email-desc">…and the code sent to your new email:<br /><b>{state.newEmail}</b></p>
          <input className="confirm-email-input" type="text" inputMode="numeric" maxLength={6} placeholder="Code from new email" value={f.v.new_code} onChange={f.set('new_code')} required />
          {f.msg.error && <div className="error-message" role="alert">{f.msg.error}</div>}
          <button className="confirm-email-btn" type="submit" disabled={f.loading}>{f.loading ? 'Confirming…' : 'Confirm'}</button>
        </form>
      </div>
    </div>
  );
}

export function DeleteAccount() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const f = useForm({ password: '' });
  useDocumentTitle('Delete account');
  const del = async () => {
    if (!window.confirm('This permanently deletes your account and all progress. Continue?')) return;
    f.setLoading(true);
    try { await auth.deleteAccount(f.v.password); await logout(); navigate('/successful-delete-account'); }
    catch (ex) { f.setMsg({ error: errorMessage(ex), info: '' }); } finally { f.setLoading(false); }
  };
  return (
    <div className="profile10-container">
      <Sidebar />
      <div className="profile10-content">
        <div className="delete-10">
          <h1 className="section-title">Settings</h1>
          <div className="profile10-main">
            <div className="edit-form10">
              <h2 className="labell10">Delete Account</h2>
              <div className="form10-group"><label className="labelll10" htmlFor="pw">Enter your Password</label>
                <input id="pw" type="password" value={f.v.password} onChange={f.set('password')} className="input-field" placeholder="Put your last password ..." autoComplete="current-password" /></div>
              {f.msg.error && <div className="error-message" role="alert">{f.msg.error}</div>}
              <div className="button-group"><div className="delete-btn-wrapper"><button className="savee-btn" onClick={del} disabled={f.loading || !f.v.password}>{f.loading ? 'Deleting…' : 'Delete Account'}</button></div></div>
            </div>
          </div>
        </div>
        <div className="navbar-wrapper10"><Navbar /></div>
      </div>
    </div>
  );
}

const Done9 = ({ title, text }) => (
  <div className="settings9-container"><Sidebar />
    <div className="settings9-content">
      <div className="navvv"><Navbar /></div>
      <h1 className="settings-title">Settings</h1>
      <Link to="/settings"><div className="btn9-greeen"><div className="tit9">{title}</div>{text && <div className="tex9">{text}</div>}</div></Link>
    </div>
  </div>
);
export const EmailChanged = () => <Done9 title="Email successful changed !" text="You can now use your new email to login to your account" />;
export const AccountDeleted = () => <Done9 title="Account successfully deleted !" />;

export const PasswordChanged = () => (
  <div className="settings8-container"><Sidebar />
    <div className="settings8-content">
      <h1 className="settings8-title">Settings</h1>
      <div className="button8-row"><Link to="/settings"><button className="btn8-greeen"><div className="tit8">Successful password reset !</div><div className="tex8">You can now use your new password to login to your account</div></button></Link></div>
    </div>
  </div>
);
export const PasswordResetProfileDone = () => (
  <div className="settings5-container"><Sidebar />
    <div className="settings5-content">
      <h1 className="settings-title">Settings</h1>
      <div className="button5-row"><Link to="/settings"><button className="btn5-greeen"><div className="tit5">Successful password reset !</div><div className="tex5">You can now use your new password to login to your account</div></button></Link></div>
    </div>
  </div>
);
