import React, { useEffect, useRef, useState } from 'react';
import { FcGoogle } from 'react-icons/fc';
import { health } from '../../api';
import { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

let gisPromise;
const loadGis = () => {
  gisPromise = gisPromise || new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
  return gisPromise;
};

/** "Continue with Google": the official GIS button when GOOGLE_CLIENT_ID is configured, a plain button otherwise. */
export default function GoogleButton({ label, onSuccess, onError }) {
  const { loginWithGoogle } = useAuth();
  const box = useRef(null);
  const [clientId, setClientId] = useState(null);

  useEffect(() => { health().then((h) => setClientId(h.google_client_id)).catch(() => {}); }, []);
  useEffect(() => {
    if (!clientId || !box.current) return;
    loadGis().then(() => {
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          try { onSuccess(await loginWithGoogle(credential)); } catch (e) { onError(errorMessage(e, 'Google sign-in failed.')); }
        },
      });
      window.google.accounts.id.renderButton(box.current, { theme: 'filled_black', size: 'large', text: label.includes('up') ? 'signup_with' : 'signin_with', width: 320 });
    }).catch(() => onError('Could not load Google sign-in.'));
  }, [clientId, label, loginWithGoogle, onSuccess, onError]);

  if (clientId) return <div className="google-slot" ref={box} />;
  return (
    <button type="button" className="btn btn-secondary btn-block" onClick={() => onError('Google sign-in is not configured on this server (set GOOGLE_CLIENT_ID).')}>
      <FcGoogle aria-hidden="true" />{label}
    </button>
  );
}
