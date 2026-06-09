import { create } from 'zustand';

const useStore = create((set, get) => ({
  // Auth
  user: null,
  token: localStorage.getItem('classsync_token') || null,
  setUser: (user) => set({ user }),
  setToken: (token) => {
    localStorage.setItem('classsync_token', token);
    set({ token });
  },
  logout: () => {
    localStorage.removeItem('classsync_token');
    set({ user: null, token: null, groups: [], activeGroup: null, assignments: [], messages: [] });
  },

  // Groups
  groups: [],
  activeGroup: null,
  setGroups: (groups) => set({ groups }),
  setActiveGroup: (group) => set({ activeGroup: group }),
  addGroup: (group) => set((s) => ({ groups: [...s.groups, group] })),
  updateGroup: (updated) => set((s) => ({
    groups: s.groups.map(g => g._id === updated._id ? updated : g),
    activeGroup: s.activeGroup?._id === updated._id ? updated : s.activeGroup,
  })),

  // Assignments
  assignments: [],
  setAssignments: (assignments) => set({ assignments }),
  addAssignment: (a) => set((s) => ({ assignments: [...s.assignments, a] })),
  updateAssignment: (updated) => set((s) => ({
    assignments: s.assignments.map(a => a._id === updated._id ? updated : a),
  })),
  removeAssignment: (id) => set((s) => ({
    assignments: s.assignments.filter(a => a._id !== id),
  })),

  // Messages
  messages: [],
  setMessages: (messages) => set({ messages }),
  addMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  prependMessages: (msgs) => set((s) => ({ messages: [...msgs, ...s.messages] })),

  // Exams
  exams: [],
  setExams: (exams) => set({ exams }),
  addExam: (exam) => set((s) => ({ exams: [...s.exams, exam] })),
  removeExam: (id) => set((s) => ({ exams: s.exams.filter(e => e._id !== id) })),

  // Attendance
  attendanceSessions: [],
  setAttendanceSessions: (sessions) => set({ attendanceSessions: sessions }),
  addAttendanceSession: (s) => set((state) => ({ attendanceSessions: [s, ...state.attendanceSessions] })),
  updateAttendanceSession: (updated) => set((state) => ({
    attendanceSessions: state.attendanceSessions.map(s => s._id === updated._id ? updated : s),
  })),

  // Sticky Notes
  stickyNotes: [],
  setStickyNotes: (notes) => set({ stickyNotes: notes }),
  addStickyNote: (note) => set((s) => ({ stickyNotes: [note, ...s.stickyNotes] })),
  updateStickyNote: (updated) => set((s) => ({
    stickyNotes: s.stickyNotes.map(n => n._id === updated._id ? updated : n),
  })),
  removeStickyNote: (id) => set((s) => ({ stickyNotes: s.stickyNotes.filter(n => n._id !== id) })),

  // Grades
  grades: [],
  setGrades: (grades) => set({ grades }),
  upsertGrade: (grade) => set((s) => {
    const exists = s.grades.find(g => g._id === grade._id);
    if (exists) return { grades: s.grades.map(g => g._id === grade._id ? grade : g) };
    return { grades: [...s.grades, grade] };
  }),

  // UI
  activeTab: 'assignments',
  setActiveTab: (tab) => set({ activeTab: tab }),
}));

export default useStore;
