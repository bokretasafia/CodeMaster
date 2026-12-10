import React from 'react';
import { useNavigate } from 'react-router-dom';
import robotImage from '../../assets/images/robot.png';
import useDocumentTitle from '../../hooks/useDocumentTitle';

/** "Successful …" screens that sit on the robot background (original markup). */
export default function Result({ title, text, button, to }) {
  const navigate = useNavigate();
  useDocumentTitle(title);
  return (
    <div className="forgot-password-container">
      <div className="background-box" style={{ backgroundImage: `url(${robotImage})` }}>
        <div className="forgot-password-boxxx">
          <h1>{title}</h1>
          <p>{text}</p>
          <button className="resett-btn" onClick={() => navigate(to)}>{button}</button>
        </div>
      </div>
    </div>
  );
}
export const EmailVerified = () => <Result title="Email Successfully Verified" text="Welcome !" button="Get Started" to="/assessment" />;
export const PasswordResetDone = () => <Result title="Successful password reset !" text="You can now use your new password to login to your account" button="Login" to="/login" />;
