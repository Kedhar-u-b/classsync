import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { Plus, Check, X } from 'lucide-react';

export default function AttendanceTab({ groupId, isAdmin }) {
  const { attendanceSessions, setAttendanceSessions, addAttendanceSession, user } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/api/groups/${groupId}/attendance`).then(r => setAttendanceSessions(r.data)).catch(console.error);
  }, [groupId]);

  const createSession = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const res = await api.post(`/api/groups/${groupId}/attendance`, { date: new Date(), topic });
      addAttendanceSession(res.data);
      setShowAdd(false); setTopic('');
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const markAttendance = async (sessionId, uid, present) => {
    try { await api.patch(`/api/groups/${groupId}/attendance/${sessionId}`, { uid, present }); }
    catch (err) { console.error(err); }
  };

  // Calculate attendance % for current user
  const myTotal = attendanceSessions.length;
  const myPresent = attendanceSessions.filter(s => s.records?.find(r => r.uid === user?.uid && r.present)).length;
  const myPct = myTotal ? Math.round(myPresent / myTotal * 100) : 0;
  const pctColor = myPct >= 75 ? '#10b981' : myPct >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Attendance</h3>
          <div className="flex items-center gap-3 mt-2">
            <div className="progress-bar" style={{ width: 120 }}>
              <div className="progress-fill" style={{ width: `${myPct}%`, background: `linear-gradient(90deg, ${pctColor}, ${pctColor}aa)` }} />
            </div>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: pctColor }}>{myPct}%</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>({myPresent}/{myTotal} sessions)</span>
          </div>
        </div>
        {isAdmin && <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Plus size={15} /> New Session</button>}
      </div>

      {attendanceSessions.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">📸</div><h3>No sessions yet</h3><p>{isAdmin ? 'Create the first attendance session.' : 'No sessions have been recorded yet.'}</p></div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {attendanceSessions.map(s => {
            const presentCount = s.records?.filter(r => r.present).length || 0;
            const total = s.records?.length || 0;
            return (
              <div key={s._id} className="card p-4">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <div style={{ fontWeight: 600 }}>{new Date(s.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                    {s.topic && <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{s.topic}</div>}
                  </div>
                  <span className="badge badge-purple">{presentCount}/{total} present</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {s.records?.map(r => (
                    <div key={r.uid} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 99, background: r.present ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${r.present ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
                      <span style={{ fontSize: '0.78rem', color: r.present ? '#34d399' : '#f87171' }}>{r.name}</span>
                      {isAdmin && (
                        <>
                          <button onClick={() => markAttendance(s._id, r.uid, true)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#34d399', display: 'flex' }}><Check size={13} /></button>
                          <button onClick={() => markAttendance(s._id, r.uid, false)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: '#f87171', display: 'flex' }}><X size={13} /></button>
                        </>
                      )}
                    </div>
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
            <h3 className="modal-title">Create Attendance Session</h3>
            <form onSubmit={createSession}>
              <div className="form-group"><label className="label">Topic / Lecture (optional)</label><input className="input" placeholder="e.g. Lecture 12 - Binary Trees" value={topic} onChange={e => setTopic(e.target.value)} /></div>
              <div className="flex gap-2 justify-between">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" disabled={loading} className="btn btn-primary">{loading ? <><div className="spinner" /> Creating...</> : 'Create Session'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
