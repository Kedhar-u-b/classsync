import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase/config.js';
import { sendEmailVerification, signOut } from 'firebase/auth';

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Auto-check for verification every 3 seconds
  useEffect(() => {
    const timer = setInterval(async () => {
      if (auth.currentUser) {
        await auth.currentUser.reload();
        if (auth.currentUser.emailVerified) {
          clearInterval(timer);
          // Reloading the page forces App.jsx to re-run onAuthStateChanged
          // which will see the verified email and fetch the backend token
          window.location.href = '/dashboard';
        }
      }
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const checkVerification = async () => {
    if (auth.currentUser) {
      setLoading(true);
      await auth.currentUser.reload();
      if (auth.currentUser.emailVerified) {
        window.location.href = '/dashboard';
      } else {
        setError('Email not verified yet. Please check your inbox and click the link.');
        setLoading(false);
      }
    }
  };

  const resendEmail = async () => {
    if (auth.currentUser) {
      setLoading(true);
      setError('');
      try {
        await sendEmailVerification(auth.currentUser);
        setMessage('Verification email sent! Check your inbox.');
      } catch (err) {
        if (err.code === 'auth/too-many-requests') {
          setError('Too many requests. Please wait a bit before trying again.');
        } else {
          setError('Could not send email. Try again later.');
        }
      }
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/auth', { replace: true });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div className="card p-6 animate-slideUp" style={{ maxWidth: 420, width: '100%', textAlign: 'center' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: 16 }}>Verify your email</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24, lineHeight: 1.6 }}>
          We sent a verification email to <strong>{auth.currentUser?.email || 'your email'}</strong>.
          <br /><br />
          Please check your inbox (and spam folder) and click the link to continue. This page will automatically update once you verify.
        </p>
        
        {message && <div className="alert alert-success" style={{ marginBottom: 16 }}>{message}</div>}
        {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button className="btn btn-primary w-full" onClick={checkVerification} disabled={loading}>
            {loading ? <div className="spinner" /> : 'I have verified my email'}
          </button>
          <button className="btn btn-secondary w-full" onClick={resendEmail} disabled={loading}>
            Resend Email
          </button>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', marginTop: 12, padding: 8 }}>
            Sign out / Use a different account
          </button>
        </div>
      </div>
    </div>
  );
}
