import React from 'react';
import { LuCircleCheck } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';

function Result({ title, text, button, to }) {
  return (
    <AuthLayout title={title}>
      <div className="stack result">
        <LuCircleCheck className="result-icon" aria-hidden="true" />
        <p className="muted">{text}</p>
        <Link to={to} className="btn btn-block">{button}</Link>
      </div>
    </AuthLayout>
  );
}
export const EmailVerified = () => <Result title="Email verified" text="Your account is ready. Take a short quiz so we can find the right starting point." button="Find my level" to="/assessment" />;
export const PasswordResetDone = () => <Result title="Password updated" text="You can now log in with your new password." button="Log in" to="/login" />;
