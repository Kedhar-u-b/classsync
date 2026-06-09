import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase/config.js';
import api from '../api/axios.js';
import useStore from '../store/useStore.js';
import { Users, Plus, LogIn, LogOut, BookOpen, Sparkles } from 'lucide-react';
import QRCode from 'qrcode';

export default function Dashboard() {
  const { user, groups, setGroups, addGroup, logout } = useStore();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [form, setForm] = useState({ name: '', subject: '', description: '', color: '#6366f1' });
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [qrModal, setQrModal] = useState(null);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    api.get('/api/groups').then(r => setGroups(r.data)).catch(console.error);
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await api.post('/api/groups', form);
      addGroup(res.data);
      setShowCreate(false);
      setForm({ name: '', subject: '', description: '', color: '#6366f1' });
      navigate(`/group/${res.data._id}`);
    } catch (err) { setError(err.response?.data?.error || err.message); }
    finally { setLoading(false); }
  };

  const handleJoin = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await api.post('/api/groups/join', { inviteCode });
      addGroup(res.data);
      setShowJoin(false);
      navigate(`/group/${res.data._id}`);
    } catch (err) { setError(err.response?.data?.error || err.message); }
    finally { setLoading(false); }
  };

  const showQR = async (group) => {
    setQrModal(group);
    const url = await QRCode.toDataURL(group.inviteCode, { width: 250, margin: 2, color: { dark: '#6366f1', light: '#0a0a0f' } });
    setQrUrl(url);
  };

  const handleLogout = async () => {
    await signOut(auth);
    logout();
    navigate('/');
  };

  const GROUP_COLORS = ['#6366f1','#ec4899','#06b6d4','#10b981','#f59e0b','#8b5cf6'];

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1>ClassSync</h1>
          <span>Classroom Collaboration</span>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">Your Groups</div>
          {groups.map(g => (
            <button key={g._id} className="sidebar-item" onClick={() => navigate(`/group/${g._id}`)}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: g.color, flexShrink: 0 }} />
              <span className="truncate">{g.name}</span>
            </button>
          ))}
          <div className="divider" />
          <button className="sidebar-item" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Create Group
          </button>
          <button className="sidebar-item" onClick={() => setShowJoin(true)}>
            <LogIn size={16} /> Join Group
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className="sidebar-item" style={{ marginBottom: 4 }}>
            <div className="avatar avatar-sm">{user?.name?.[0]?.toUpperCase()}</div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</div>
              <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</div>
            </div>
          </div>
          <button className="sidebar-item" onClick={handleLogout} style={{ color: '#f87171' }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="main-content animate-fadeIn">
        <div className="page-header flex justify-between items-center">
          <div>
            <h2 className="page-title">Dashboard</h2>
            <p className="page-subtitle">Welcome back, {user?.name?.split(' ')[0]}! 👋</p>
          </div>
          <div className="flex gap-2">
            <button className="btn btn-secondary btn-sm" onClick={() => setShowJoin(true)}>
              <LogIn size={15} /> Join Group
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
              <Plus size={15} /> Create Group
            </button>
          </div>
        </div>

        {groups.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><BookOpen size={48} opacity={0.3} /></div>
            <h3>No groups yet</h3>
            <p>Create a classroom group or join one with an invite code to get started.</p>
            <div className="flex gap-2 mt-4">
              <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Create Group</button>
              <button className="btn btn-secondary" onClick={() => setShowJoin(true)}><LogIn size={16} /> Join Group</button>
            </div>
          </div>
        ) : (
          <div className="grid-auto">
            {groups.map(g => (
              <div key={g._id} className="card p-6" style={{ cursor: 'pointer', borderLeft: `3px solid ${g.color}` }}
                onClick={() => navigate(`/group/${g._id}`)}>
                <div className="flex justify-between items-center" style={{ marginBottom: 12 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: `${g.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <BookOpen size={20} color={g.color} />
                  </div>
                  <span className="badge badge-purple">{g.members?.length || 1} members</span>
                </div>
                <h3 style={{ fontWeight: 700, marginBottom: 4 }}>{g.name}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginBottom: 12 }}>{g.subject}</p>
                {g.description && <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 12 }}>{g.description}</p>}
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontFamily: 'monospace', letterSpacing: '0.1em' }}>
                    🔑 {g.inviteCode}
                  </span>
                  <button className="btn btn-secondary btn-sm" onClick={e => { e.stopPropagation(); showQR(g); }}>
                    QR Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create Group Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title flex gap-2 items-center"><Sparkles size={20} color="var(--accent-light)" /> Create New Group</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group">
                <label className="label">Group Name *</label>
                <input className="input" placeholder="e.g. CS 2025 Batch A" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="label">Subject *</label>
                <input className="input" placeholder="e.g. Data Structures" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="label">Description</label>
                <textarea className="input" placeholder="What is this group about?" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="label">Group Color</label>
                <div className="flex gap-2">
                  {GROUP_COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                      style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '3px solid transparent', cursor: 'pointer' }} />
                  ))}
                </div>
              </div>
              {error && <div className="alert alert-error mb-4">{error}</div>}
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? <><div className="spinner" /> Creating...</> : 'Create Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Group Modal */}
      {showJoin && (
        <div className="modal-overlay" onClick={() => setShowJoin(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Join a Group</h3>
            <form onSubmit={handleJoin}>
              <div className="form-group">
                <label className="label">Invite Code</label>
                <input className="input" placeholder="e.g. A1B2C3D4" value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} required style={{ letterSpacing: '0.15em', fontFamily: 'monospace', fontSize: '1.1rem', textAlign: 'center' }} />
              </div>
              {error && <div className="alert alert-error mb-4">{error}</div>}
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowJoin(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">
                  {loading ? <><div className="spinner" /> Joining...</> : 'Join Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Code Modal */}
      {qrModal && (
        <div className="modal-overlay" onClick={() => setQrModal(null)}>
          <div className="modal" style={{ textAlign: 'center', maxWidth: 340 }} onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Share Group Invite</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 16, fontSize: '0.9rem' }}>Scan or share the code to join <strong>{qrModal.name}</strong></p>
            {qrUrl && <img src={qrUrl} alt="QR Code" style={{ borderRadius: 12, marginBottom: 16, width: 220 }} />}
            <div style={{ fontFamily: 'monospace', fontSize: '1.5rem', letterSpacing: '0.2em', fontWeight: 700, color: 'var(--accent-light)', marginBottom: 20 }}>
              {qrModal.inviteCode}
            </div>
            <button className="btn btn-secondary w-full" onClick={() => setQrModal(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
