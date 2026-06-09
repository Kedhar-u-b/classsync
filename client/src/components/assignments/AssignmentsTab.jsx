import { useState } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { Plus, Check, Trash2, ExternalLink, Clock, Flag } from 'lucide-react';

const PRIORITY_COLORS = { low: '#10b981', medium: '#f59e0b', high: '#ef4444' };
const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

function formatDate(d) {
  const date = new Date(d);
  const now = new Date();
  const diff = Math.ceil((date - now) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { label: 'Overdue', color: '#ef4444' };
  if (diff === 0) return { label: 'Due today', color: '#f59e0b' };
  if (diff === 1) return { label: 'Due tomorrow', color: '#f59e0b' };
  return { label: `Due ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`, color: 'var(--text-secondary)' };
}

export default function AssignmentsTab({ groupId, isAdmin }) {
  const { assignments, user } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', driveLink: '', priority: 'medium', tags: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await api.post(`/api/groups/${groupId}/assignments`, {
        ...form,
        tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      });
      setShowAdd(false);
      setForm({ title: '', description: '', dueDate: '', driveLink: '', priority: 'medium', tags: '' });
    } catch (err) { setError(err.response?.data?.error || err.message); }
    finally { setLoading(false); }
  };

  const toggleCheckoff = async (assignment) => {
    try {
      await api.patch(`/api/groups/${groupId}/assignments/${assignment._id}/checkoff`);
    } catch (err) { console.error(err); }
  };

  const deleteAssignment = async (id) => {
    if (!confirm('Delete this assignment?')) return;
    try { await api.delete(`/api/groups/${groupId}/assignments/${id}`); }
    catch (err) { console.error(err); }
  };

  const sortedAssignments = [...assignments].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  const totalMembers = useStore.getState().activeGroup?.members?.length || 1;

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Assignments</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{assignments.length} total · {assignments.filter(a => a.checkoffs?.find(c => c.uid === user?.uid)).length} completed by you</p>
        </div>
        {isAdmin && <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Plus size={15} /> Add Assignment</button>}
      </div>

      {assignments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>No assignments yet</h3>
          <p>{isAdmin ? 'Add the first assignment for your group.' : 'The admin hasn\'t added any assignments yet.'}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {sortedAssignments.map(a => {
            const due = formatDate(a.dueDate);
            const checkedOff = a.checkoffs?.find(c => c.uid === user?.uid);
            const progress = Math.round((a.checkoffs?.length || 0) / totalMembers * 100);

            return (
              <div key={a._id} className="card p-4" style={{ borderLeft: `3px solid ${PRIORITY_COLORS[a.priority]}` }}>
                <div className="flex justify-between items-center gap-2" style={{ marginBottom: 8 }}>
                  <div className="flex items-center gap-3" style={{ flex: 1, minWidth: 0 }}>
                    <button
                      onClick={() => toggleCheckoff(a)}
                      style={{ width: 24, height: 24, borderRadius: '50%', border: `2px solid ${checkedOff ? 'var(--success)' : 'var(--glass-border)'}`, background: checkedOff ? 'var(--success)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, cursor: 'pointer' }}>
                      {checkedOff && <Check size={13} color="white" />}
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <h4 style={{ fontWeight: 600, fontSize: '0.95rem', textDecoration: checkedOff ? 'line-through' : 'none', opacity: checkedOff ? 0.6 : 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</h4>
                      {a.description && <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.description}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2" style={{ flexShrink: 0 }}>
                    <span style={{ fontSize: '0.75rem', color: due.color, fontWeight: 500 }}><Clock size={11} style={{ display: 'inline', marginRight: 3 }} />{due.label}</span>
                    {a.driveLink && <a href={a.driveLink} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm btn-icon"><ExternalLink size={13} /></a>}
                    {isAdmin && <button className="btn btn-danger btn-sm btn-icon" onClick={() => deleteAssignment(a._id)}><Trash2 size={13} /></button>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <div className="progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0 }}>
                    {a.checkoffs?.length}/{totalMembers} done
                  </span>
                  {a.tags?.length > 0 && a.tags.slice(0,2).map(tag => (
                    <span key={tag} className="badge badge-cyan" style={{ fontSize: '0.65rem' }}>{tag}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">New Assignment</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group"><label className="label">Title *</label><input className="input" placeholder="Assignment title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required /></div>
              <div className="form-group"><label className="label">Description</label><textarea className="input" placeholder="Details..." value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></div>
              <div className="grid-2">
                <div className="form-group"><label className="label">Due Date *</label><input className="input" type="datetime-local" value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} required /></div>
                <div className="form-group"><label className="label">Priority</label>
                  <select className="input" value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                  </select>
                </div>
              </div>
              <div className="form-group"><label className="label">Google Drive Link</label><input className="input" placeholder="https://drive.google.com/..." value={form.driveLink} onChange={e => setForm({ ...form, driveLink: e.target.value })} /></div>
              <div className="form-group"><label className="label">Tags (comma-separated)</label><input className="input" placeholder="math, homework, lab" value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} /></div>
              {error && <div className="alert alert-error mb-4">{error}</div>}
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">{loading ? <><div className="spinner" /> Saving...</> : 'Create Assignment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
