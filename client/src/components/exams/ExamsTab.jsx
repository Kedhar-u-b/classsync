import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { Plus, Trash2 } from 'lucide-react';

function useCountdown(targetDate) {
  const [timeLeft, setTimeLeft] = useState({});
  useEffect(() => {
    const calc = () => {
      const diff = new Date(targetDate) - new Date();
      if (diff <= 0) return setTimeLeft({ expired: true });
      setTimeLeft({
        days: Math.floor(diff / 86400000),
        hours: Math.floor((diff % 86400000) / 3600000),
        minutes: Math.floor((diff % 3600000) / 60000),
        seconds: Math.floor((diff % 60000) / 1000),
      });
    };
    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);
  return timeLeft;
}

function ExamCard({ exam, isAdmin, onDelete }) {
  const t = useCountdown(exam.date);
  const daysLeft = t.days;
  const color = t.expired ? '#64748b' : daysLeft <= 1 ? '#ef4444' : daysLeft <= 7 ? '#f59e0b' : '#10b981';

  return (
    <div className="card countdown-card" style={{ borderTop: `3px solid ${color}` }}>
      <div className="flex justify-between items-center mb-2">
        <span className="badge" style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}>
          {t.expired ? '✓ Passed' : daysLeft <= 1 ? '🔴 Soon' : daysLeft <= 7 ? '🟡 Coming up' : '🟢 Scheduled'}
        </span>
        {isAdmin && <button className="btn btn-danger btn-sm btn-icon" onClick={() => onDelete(exam._id)}><Trash2 size={13} /></button>}
      </div>
      <h3 style={{ fontWeight: 700, fontSize: '1.1rem', marginBottom: 4 }}>{exam.subject}</h3>
      {exam.venue && <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', marginBottom: 12 }}>📍 {exam.venue}</p>}
      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 16 }}>
        {new Date(exam.date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
      </p>
      {!t.expired && (
        <div className="countdown-timer">
          {[['days', t.days], ['hrs', t.hours], ['min', t.minutes], ['sec', t.seconds]].map(([label, val]) => (
            <div key={label} className="countdown-unit">
              <div className="countdown-value" style={{ color }}>{String(val).padStart(2, '0')}</div>
              <div className="countdown-label">{label}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExamsTab({ groupId, isAdmin }) {
  const { exams, setExams, addExam, removeExam } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ subject: '', date: '', venue: '', notes: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/api/groups/${groupId}/exams`).then(r => setExams(r.data)).catch(console.error);
  }, [groupId]);

  const handleCreate = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await api.post(`/api/groups/${groupId}/exams`, form);
      addExam(res.data);
      setShowAdd(false);
      setForm({ subject: '', date: '', venue: '', notes: '' });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this exam?')) return;
    try { await api.delete(`/api/groups/${groupId}/exams/${id}`); removeExam(id); }
    catch (err) { console.error(err); }
  };

  const upcoming = exams.filter(e => new Date(e.date) > new Date()).sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = exams.filter(e => new Date(e.date) <= new Date()).sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Exam Countdown</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{upcoming.length} upcoming · {past.length} past</p>
        </div>
        {isAdmin && <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Plus size={15} /> Add Exam</button>}
      </div>

      {exams.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🎓</div><h3>No exams scheduled</h3><p>{isAdmin ? 'Add exam dates for your group.' : 'No exams scheduled yet.'}</p></div>
      ) : (
        <>
          {upcoming.length > 0 && (
            <>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.78rem', fontWeight: 600, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Upcoming</p>
              <div className="grid-auto mb-4">
                {upcoming.map(e => <ExamCard key={e._id} exam={e} isAdmin={isAdmin} onDelete={handleDelete} />)}
              </div>
            </>
          )}
          {past.length > 0 && (
            <>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', fontWeight: 600, marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Past</p>
              <div className="grid-auto" style={{ opacity: 0.5 }}>
                {past.map(e => <ExamCard key={e._id} exam={e} isAdmin={isAdmin} onDelete={handleDelete} />)}
              </div>
            </>
          )}
        </>
      )}

      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 className="modal-title">Add Exam</h3>
            <form onSubmit={handleCreate}>
              <div className="form-group"><label className="label">Subject *</label><input className="input" placeholder="e.g. Data Structures Final" value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} required /></div>
              <div className="form-group"><label className="label">Date & Time *</label><input className="input" type="datetime-local" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required /></div>
              <div className="form-group"><label className="label">Venue</label><input className="input" placeholder="e.g. Hall A, Block 3" value={form.venue} onChange={e => setForm({ ...form, venue: e.target.value })} /></div>
              <div className="form-group"><label className="label">Notes</label><textarea className="input" placeholder="Syllabus, instructions..." value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">{loading ? <><div className="spinner" /> Saving...</> : 'Add Exam'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
