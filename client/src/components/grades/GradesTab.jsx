import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp } from 'lucide-react';

export default function GradesTab({ groupId }) {
  const { grades, setGrades, upsertGrade, assignments, user } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ assignmentId: '', scored: '', total: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/api/groups/${groupId}/grades/me`).then(r => setGrades(r.data)).catch(console.error);
  }, [groupId]);

  const handleLog = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const assignment = assignments.find(a => a._id === form.assignmentId);
      const res = await api.post(`/api/groups/${groupId}/grades`, {
        assignmentId: form.assignmentId,
        assignmentTitle: assignment?.title || 'Unknown',
        scored: Number(form.scored),
        total: Number(form.total),
      });
      upsertGrade(res.data);
      setShowAdd(false);
      setForm({ assignmentId: '', scored: '', total: '' });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const avg = grades.length ? Math.round(grades.reduce((s, g) => s + (g.scored / g.total) * 100, 0) / grades.length) : 0;
  const avgColor = avg >= 75 ? '#10b981' : avg >= 50 ? '#f59e0b' : '#ef4444';

  const chartData = grades.map((g, i) => ({
    name: g.assignmentTitle?.slice(0, 12) + (g.assignmentTitle?.length > 12 ? '...' : ''),
    pct: Math.round((g.scored / g.total) * 100),
    index: i + 1,
  }));

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Grade Tracker</h3>
          <div className="flex items-center gap-2 mt-1">
            <TrendingUp size={14} color={avgColor} />
            <span style={{ fontSize: '0.9rem', fontWeight: 600, color: avgColor }}>Running Average: {avg}%</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>({grades.length} grades logged)</span>
          </div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>+ Log Grade</button>
      </div>

      {grades.length > 1 && (
        <div className="card p-4 mb-4" style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} tickFormatter={v => `${v}%`} />
              <Tooltip contentStyle={{ background: '#13131a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8 }} formatter={v => [`${v}%`, 'Score']} />
              <Line type="monotone" dataKey="pct" stroke="#6366f1" strokeWidth={2} dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {grades.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">📊</div><h3>No grades logged</h3><p>Log your assignment scores to track your progress over the semester.</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {grades.map(g => {
            const pct = Math.round((g.scored / g.total) * 100);
            const color = pct >= 75 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
            return (
              <div key={g._id} className="card p-4 flex justify-between items-center">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.assignmentTitle}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(g.recordedAt).toLocaleDateString('en-IN')}</div>
                </div>
                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                  <div style={{ fontWeight: 700, color, fontSize: '1.1rem' }}>{pct}%</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{g.scored}/{g.total}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Log a Grade</h3>
            <form onSubmit={handleLog}>
              <div className="form-group">
                <label className="label">Assignment</label>
                <select className="input" value={form.assignmentId} onChange={e => setForm({ ...form, assignmentId: e.target.value })} required>
                  <option value="">Select assignment...</option>
                  {assignments.map(a => <option key={a._id} value={a._id}>{a.title}</option>)}
                </select>
              </div>
              <div className="grid-2">
                <div className="form-group"><label className="label">Score Obtained</label><input className="input" type="number" min="0" placeholder="42" value={form.scored} onChange={e => setForm({ ...form, scored: e.target.value })} required /></div>
                <div className="form-group"><label className="label">Total Marks</label><input className="input" type="number" min="1" placeholder="50" value={form.total} onChange={e => setForm({ ...form, total: e.target.value })} required /></div>
              </div>
              {form.scored && form.total && <div className="alert alert-info mb-4">Your score: {Math.round((form.scored / form.total) * 100)}%</div>}
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">{loading ? <><div className="spinner" /> Saving...</> : 'Log Grade'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
