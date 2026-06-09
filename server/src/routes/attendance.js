import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Attendance from '../models/Attendance.js';
import Group from '../models/Group.js';

const router = express.Router();

// Create attendance session
router.post('/:groupId/attendance', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.adminUid !== req.user.uid) return res.status(403).json({ error: 'Admin only' });

    const { date, topic } = req.body;
    const records = group.members.map(m => ({ uid: m.uid, name: m.name, present: false }));

    const session = await Attendance.create({
      groupId: group._id,
      date: date || new Date(),
      topic: topic || '',
      records,
      createdBy: req.user.uid,
    });

    res.status(201).json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get sessions
router.get('/:groupId/attendance', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });

    const sessions = await Attendance.find({ groupId: group._id }).sort({ date: -1 });
    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Mark attendance
router.patch('/:groupId/attendance/:sessionId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || group.adminUid !== req.user.uid) return res.status(403).json({ error: 'Admin only' });

    const { uid, present } = req.body;
    const session = await Attendance.findById(req.params.sessionId);
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const record = session.records.find(r => r.uid === uid);
    if (record) record.present = present;
    await session.save();

    if (req.io) {
      req.io.to(group._id.toString()).emit('attendance-update', session);
    }

    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
