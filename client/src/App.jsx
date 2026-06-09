import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useEffect, useState, useRef } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase/config.js';
import useStore from './store/useStore.js';
import api from './api/axios.js';
import { connectSocket, disconnectSocket } from './api/socket.js';
import LandingPage from './pages/LandingPage.jsx';
import AuthPage from './pages/AuthPage.jsx';
import Dashboard from './pages/Dashboard.jsx';
import GroupPage from './pages/GroupPage.jsx';
import VerifyEmailPage from './pages/VerifyEmailPage.jsx';

function App() {
  const { token, setUser, setToken, logout } = useStore();
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const isInitialLoad = useRef(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      const wasInitialLoad = isInitialLoad.current;
      isInitialLoad.current = false;

      if (firebaseUser) {
        // GATE: Require email verification for email/password accounts
        // (Google sign-in is already verified by default)
        if (!firebaseUser.emailVerified && firebaseUser.providerData[0]?.providerId === 'password') {
          // User exists but hasn't verified their email yet
          setLoading(false);
          if (!wasInitialLoad) {
            navigate('/verify-email', { replace: true });
          }
          return;
        }

        setLoading(true);
        const firebaseToken = await firebaseUser.getIdToken(true);

        try {
          const res = await api.post('/api/auth/register', {}, {
            headers: { Authorization: `Bearer ${firebaseToken}` },
          });
          setToken(res.data.token);
          setUser(res.data.user);
        } catch (err) {
          // Backend failed — use Firebase info as fallback
          console.warn('Backend unavailable:', err?.response?.data?.error || err?.message);
          setToken(firebaseToken);
          setUser({
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'User',
            avatar: firebaseUser.photoURL || '',
          });
        }

        connectSocket();
        setLoading(false);

        // Only auto-navigate on fresh login, not page refresh
        if (!wasInitialLoad) {
          navigate('/dashboard', { replace: true });
        }
      } else {
        disconnectSocket();
        logout();
        setLoading(false);

        const protectedRoutes = ['/dashboard', '/group'];
        if (!wasInitialLoad && protectedRoutes.some(r => location.pathname.startsWith(r))) {
          navigate('/auth', { replace: true });
        }
      }
    });
    return unsub;
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-logo">ClassSync</div>
        <div className="spinner" style={{ width: 32, height: 32 }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Loading your workspace...</p>
      </div>
    );
  }

  return (
    <>
      <div className="app-bg" />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth" element={token ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/dashboard" element={token ? <Dashboard /> : <Navigate to="/auth" replace />} />
        <Route path="/group/:groupId" element={token ? <GroupPage /> : <Navigate to="/auth" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
