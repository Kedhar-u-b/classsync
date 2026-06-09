import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore.js';
import { BookOpen, Zap, Shield, Users, ArrowRight, Star } from 'lucide-react';

const FEATURES = [
  { icon: '📋', title: 'Smart Assignments', desc: 'Track deadlines, check off tasks, and see live completion progress for your whole group.' },
  { icon: '💬', title: 'Real-time Chat', desc: 'Message your classmates instantly with Socket.io powered group channels.' },
  { icon: '🤖', title: 'AI Assistant', desc: 'Ask questions about your assignments and get context-aware answers powered by Gemini AI + RAG.' },
  { icon: '📅', title: 'Exam Countdown', desc: 'Live countdown timers for every exam. Never be surprised by a test date again.' },
  { icon: '📸', title: 'Attendance Tracker', desc: 'Class rep marks attendance per session. Students see their running percentage.' },
  { icon: '📊', title: 'Grade Tracker', desc: 'Log your scores, track your GPA over time with beautiful charts.' },
  { icon: '🗒️', title: 'Sticky Notes Board', desc: 'A shared real-time kanban board for your group. Add, edit, color-code notes.' },
  { icon: '🎥', title: 'Video Calls', desc: 'Start a Jitsi Meet video call right inside the app. No signup, no cost, always free.' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { token } = useStore();

  // If already logged in, go directly to dashboard
  const handleCTA = () => navigate(token ? '/dashboard' : '/auth');

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* Nav */}
      <nav style={{ padding: '16px 40px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--glass-border)', backdropFilter: 'blur(20px)', background: 'rgba(10,10,15,0.7)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ fontWeight: 800, fontSize: '1.3rem', background: 'linear-gradient(135deg, #818cf8, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          ClassSync
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {token ? (
            <button className="btn btn-primary btn-sm" onClick={() => navigate('/dashboard')}>
              Go to Dashboard →
            </button>
          ) : (
            <>
              <button className="btn btn-secondary btn-sm" onClick={() => navigate('/auth')}>Sign In</button>
              <button className="btn btn-primary btn-sm" onClick={() => navigate('/auth')}>Get Started Free</button>
            </>
          )}
        </div>
      </nav>

      {/* Hero */}
      <section style={{ textAlign: 'center', padding: '100px 24px 80px', maxWidth: 800, margin: '0 auto' }}>
        <div className="badge badge-purple" style={{ marginBottom: 20, display: 'inline-flex' }}>
          <Star size={12} /> Zero cost · Powered by Gemini AI
        </div>
        <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3.5rem)', fontWeight: 900, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 24 }}>
          Your classroom,{' '}
          <span style={{ background: 'linear-gradient(135deg, #818cf8, #ec4899)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            brilliantly organized
          </span>
        </h1>
        <p style={{ fontSize: '1.15rem', color: 'var(--text-secondary)', marginBottom: 40, lineHeight: 1.7, maxWidth: 560, margin: '0 auto 40px' }}>
          Assignments, real-time chat, AI tutoring, exam countdowns, and attendance — all in one free platform built for student groups.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn btn-primary" style={{ padding: '14px 28px', fontSize: '1rem' }} onClick={handleCTA}>
            <Zap size={18} /> {token ? 'Go to Dashboard' : 'Start for Free — ₹0'}
          </button>
          {!token && (
            <button className="btn btn-secondary" style={{ padding: '14px 28px', fontSize: '1rem' }} onClick={() => navigate('/auth')}>
              <Users size={18} /> Join Existing Group
            </button>
          )}
        </div>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 16 }}>
          {token ? 'You are signed in. Your groups are waiting.' : 'No credit card. No sign-up fees. Free forever.'}
        </p>
      </section>

      {/* Features Grid */}
      <section style={{ padding: '40px 24px 80px', maxWidth: 1100, margin: '0 auto' }}>
        <h2 style={{ textAlign: 'center', fontSize: '1.8rem', fontWeight: 800, marginBottom: 12 }}>Everything your class needs</h2>
        <p style={{ textAlign: 'center', color: 'var(--text-secondary)', marginBottom: 48 }}>Built on MongoDB, React, Socket.io and Google Gemini — all on the free tier.</p>
        <div className="grid-auto">
          {FEATURES.map((f, i) => (
            <div key={i} className="card p-6" style={{ animationDelay: `${i * 0.05}s` }}>
              <div style={{ fontSize: '2rem', marginBottom: 12 }}>{f.icon}</div>
              <h3 style={{ fontWeight: 700, marginBottom: 8 }}>{f.title}</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ textAlign: 'center', padding: '60px 24px 80px', borderTop: '1px solid var(--glass-border)' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: 16 }}>Ready to sync your class?</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32, fontSize: '1rem' }}>Create a group in 30 seconds. Your whole batch can join with one invite code.</p>
        <button className="btn btn-primary" style={{ padding: '14px 32px', fontSize: '1rem' }} onClick={handleCTA}>
          <ArrowRight size={18} /> {token ? 'Open Dashboard' : 'Get Started Now'}
        </button>
      </section>

      <footer style={{ textAlign: 'center', padding: '20px', borderTop: '1px solid var(--glass-border)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        Built with React · MongoDB · Socket.io · Gemini AI · Firebase · ₹0/month
      </footer>
    </div>
  );
}
