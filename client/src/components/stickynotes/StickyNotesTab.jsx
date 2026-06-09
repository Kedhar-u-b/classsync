import { useEffect, useState } from 'react';
import api from '../../api/axios.js';
import useStore from '../../store/useStore.js';
import { Plus, Trash2, Pencil } from 'lucide-react';

const COLORS = ['#fbbf24','#6366f1','#10b981','#ec4899','#06b6d4','#f97316'];
const CATEGORIES = ['general','important','reminder','idea','todo'];

export default function StickyNotesTab({ groupId }) {
  const { stickyNotes, setStickyNotes, addStickyNote, updateStickyNote, removeStickyNote, user } = useStore();
  const [showAdd, setShowAdd] = useState(false);
  const [editNote, setEditNote] = useState(null);
  const [form, setForm] = useState({ text: '', color: '#fbbf24', category: 'general' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get(`/api/groups/${groupId}/stickynotes`).then(r => setStickyNotes(r.data)).catch(console.error);
  }, [groupId]);

  const handleSave = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      if (editNote) {
        const res = await api.patch(`/api/groups/${groupId}/stickynotes/${editNote._id}`, form);
        updateStickyNote(res.data);
        setEditNote(null);
      } else {
        const res = await api.post(`/api/groups/${groupId}/stickynotes`, form);
        addStickyNote(res.data);
        setShowAdd(false);
      }
      setForm({ text: '', color: '#fbbf24', category: 'general' });
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const handleDelete = async (id) => {
    try { await api.delete(`/api/groups/${groupId}/stickynotes/${id}`); removeStickyNote(id); }
    catch (err) { console.error(err); }
  };

  const NoteForm = ({ onClose }) => (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3 className="modal-title">{editNote ? 'Edit Note' : 'Add Sticky Note'}</h3>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="label">Note</label>
            <textarea className="input" placeholder="Write something..." value={form.text} onChange={e => setForm({ ...form, text: e.target.value })} required style={{ minHeight: 100 }} />
          </div>
          <div className="form-group">
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map(c => <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="label">Color</label>
            <div className="flex gap-2">
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm({ ...form, color: c })}
                  style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.color === c ? '3px solid white' : '3px solid transparent', cursor: 'pointer' }} />
              ))}
            </div>
          </div>
          <div className="flex gap-2 justify-between">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={loading} className="btn btn-primary">{loading ? <><div className="spinner" /> Saving...</> : 'Save Note'}</button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 style={{ fontWeight: 700, fontSize: '1.1rem' }}>Sticky Notes Board</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>{stickyNotes.length} notes · Real-time shared board</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Plus size={15} /> Add Note</button>
      </div>

      {stickyNotes.length === 0 ? (
        <div className="empty-state"><div className="empty-state-icon">🗒️</div><h3>Board is empty</h3><p>Add sticky notes for the group. They appear in real-time for everyone.</p></div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {stickyNotes.map(note => (
            <div key={note._id} className="sticky-note" style={{ background: `${note.color}18`, border: `1px solid ${note.color}44` }}>
              <div className="flex justify-between items-center mb-2">
                <span className="badge" style={{ background: `${note.color}22`, color: note.color, border: `1px solid ${note.color}44`, fontSize: '0.65rem' }}>{note.category}</span>
                <div className="flex gap-1">
                  <button className="btn-icon" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4 }}
                    onClick={() => { setEditNote(note); setForm({ text: note.text, color: note.color, category: note.category }); }}>
                    <Pencil size={12} />
                  </button>
                  <button className="btn-icon" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#f87171', padding: 4 }} onClick={() => handleDelete(note._id)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
              <p style={{ fontSize: '0.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{note.text}</p>
              <div style={{ marginTop: 10, fontSize: '0.68rem', color: 'var(--text-muted)' }}>by {note.createdByName} · {new Date(note.updatedAt || note.createdAt).toLocaleDateString('en-IN')}</div>
            </div>
          ))}
        </div>
      )}

      {showAdd && <NoteForm onClose={() => setShowAdd(false)} />}
      {editNote && <NoteForm onClose={() => { setEditNote(null); setForm({ text: '', color: '#fbbf24', category: 'general' }); }} />}
    </div>
  );
}
