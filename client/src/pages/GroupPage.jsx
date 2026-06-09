import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { socket, joinGroup, leaveGroup } from '../api/socket.js';
import api from '../api/axios.js';
import useStore from '../store/useStore.js';
import AssignmentsTab from '../components/assignments/AssignmentsTab.jsx';
import ChatTab from '../components/chat/ChatTab.jsx';
import AIAssistant from '../components/ai/AIAssistant.jsx';
import AttendanceTab from '../components/attendance/AttendanceTab.jsx';
import GradesTab from '../components/grades/GradesTab.jsx';
import ExamsTab from '../components/exams/ExamsTab.jsx';
import StickyNotesTab from '../components/stickynotes/StickyNotesTab.jsx';
import MembersTab from '../components/ui/MembersTab.jsx';
import {
  ClipboardList, MessageSquare, Bot, CalendarCheck,
  TrendingUp, GraduationCap, StickyNote, Users, ArrowLeft
} from 'lucide-react';

const TABS = [
  { id: 'assignments', label: 'Tasks', icon: ClipboardList },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'ai', label: 'AI', icon: Bot },
  { id: 'exams', label: 'Exams', icon: GraduationCap },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
  { id: 'grades', label: 'Grades', icon: TrendingUp },
  { id: 'notes', label: 'Notes', icon: StickyNote },
  { id: 'members', label: 'Members', icon: Users },
];

export default function GroupPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const {
    activeGroup, setActiveGroup, activeTab, setActiveTab,
    setAssignments, updateAssignment, addAssignment, removeAssignment,
    setMessages, addMessage, prependMessages,
    setExams, addExam, removeExam,
    setAttendanceSessions, addAttendanceSession, updateAttendanceSession,
    setStickyNotes, addStickyNote, updateStickyNote, removeStickyNote,
    user,
  } = useStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [groupRes, assignRes, msgRes, examRes] = await Promise.all([
          api.get(`/api/groups/${groupId}`),
          api.get(`/api/groups/${groupId}/assignments`),
          api.get(`/api/groups/${groupId}/messages?limit=50`),
          api.get(`/api/groups/${groupId}/exams`),
        ]);
        setActiveGroup(groupRes.data);
        setAssignments(assignRes.data);
        setMessages(msgRes.data);
        setExams(examRes.data);
      } catch (err) {
        console.error(err);
        navigate('/dashboard');
      } finally { setLoading(false); }
    };
    load();
    joinGroup(groupId);

    // Socket listeners
    socket.on('new-message', addMessage);
    socket.on('assignment-update', ({ action, assignment, assignmentId }) => {
      if (action === 'created') addAssignment(assignment);
      else if (action === 'checkoff' || action === 'updated') updateAssignment(assignment);
      else if (action === 'deleted') removeAssignment(assignmentId);
    });
    socket.on('exam-update', ({ action, exam, examId }) => {
      if (action === 'created') addExam(exam);
      else if (action === 'deleted') removeExam(examId);
    });
    socket.on('attendance-update', updateAttendanceSession);
    socket.on('note-update', ({ action, note, noteId }) => {
      if (action === 'created') addStickyNote(note);
      else if (action === 'updated') updateStickyNote(note);
      else if (action === 'deleted') removeStickyNote(noteId);
    });

    return () => {
      leaveGroup(groupId);
      socket.off('new-message');
      socket.off('assignment-update');
      socket.off('exam-update');
      socket.off('attendance-update');
      socket.off('note-update');
    };
  }, [groupId]);

  if (loading) return (
    <div className="loading-screen">
      <div className="loading-logo">ClassSync</div>
      <div className="spinner" style={{ width: 32, height: 32 }} />
    </div>
  );

  const isAdmin = activeGroup?.adminUid === user?.uid;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header style={{ padding: '12px 24px', borderBottom: '1px solid var(--glass-border)', background: 'rgba(10,10,15,0.8)', backdropFilter: 'blur(20px)', display: 'flex', alignItems: 'center', gap: 16, position: 'sticky', top: 0, zIndex: 40 }}>
        <button className="btn btn-secondary btn-sm btn-icon" onClick={() => navigate('/dashboard')}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ width: 32, height: 32, borderRadius: 8, background: `${activeGroup?.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <span style={{ color: activeGroup?.color, fontWeight: 700, fontSize: '0.85rem' }}>
            {activeGroup?.name?.[0]}
          </span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h2 style={{ fontWeight: 700, fontSize: '1rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{activeGroup?.name}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>{activeGroup?.subject} · {activeGroup?.members?.length} members {isAdmin && '· Admin'}</p>
        </div>
        {isAdmin && <span className="badge badge-purple">Admin</span>}
      </header>

      {/* Tabs */}
      <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--glass-border)', background: 'rgba(10,10,15,0.6)', overflowX: 'auto' }}>
        <div className="tabs" style={{ minWidth: 'max-content' }}>
          {TABS.map(t => (
            <button key={t.id} className={`tab-btn${activeTab === t.id ? ' active' : ''}`} onClick={() => setActiveTab(t.id)}>
              <t.icon size={14} /> {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div style={{ flex: 1, padding: '20px 24px', maxWidth: 1100, width: '100%', margin: '0 auto' }}>
        {activeTab === 'assignments' && <AssignmentsTab groupId={groupId} isAdmin={isAdmin} />}
        {activeTab === 'chat' && <ChatTab groupId={groupId} />}
        {activeTab === 'ai' && <AIAssistant groupId={groupId} />}
        {activeTab === 'exams' && <ExamsTab groupId={groupId} isAdmin={isAdmin} />}
        {activeTab === 'attendance' && <AttendanceTab groupId={groupId} isAdmin={isAdmin} />}
        {activeTab === 'grades' && <GradesTab groupId={groupId} />}
        {activeTab === 'notes' && <StickyNotesTab groupId={groupId} />}
        {activeTab === 'members' && <MembersTab group={activeGroup} isAdmin={isAdmin} />}
      </div>
    </div>
  );
}
