import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Exam from '../models/Exam.js';
import Group from '../models/Group.js';

const router = express.Router();

router.post('/:groupId/exams', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || group.adminUid !== req.user.uid) return res.status(403).json({ error: 'Admin only' });
    const { subject, date, venue, notes } = req.body;
    const exam = await Exam.create({ groupId: group._id, subject, date, venue, notes, createdBy: req.user.uid });
    if (req.io) req.io.to(group._id.toString()).emit('exam-update', { action: 'created', exam });
    res.status(201).json(exam);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.get('/:groupId/exams', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });
    const exams = await Exam.find({ groupId: group._id }).sort({ date: 1 });
    res.json(exams);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:groupId/exams/:examId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || group.adminUid !== req.user.uid) return res.status(403).json({ error: 'Admin only' });
    await Exam.findByIdAndDelete(req.params.examId);
    if (req.io) req.io.to(group._id.toString()).emit('exam-update', { action: 'deleted', examId: req.params.examId });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
