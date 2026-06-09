import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Grade from '../models/Grade.js';
import Group from '../models/Group.js';

const router = express.Router();

// Log a grade
router.post('/:groupId/grades', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });

    const { assignmentId, assignmentTitle, scored, total } = req.body;
    const grade = await Grade.findOneAndUpdate(
      { groupId: group._id, uid: req.user.uid, assignmentId },
      { assignmentTitle, scored, total, recordedAt: new Date() },
      { upsert: true, new: true }
    );
    res.json(grade);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get my grades in a group
router.get('/:groupId/grades/me', verifyFirebaseToken, async (req, res) => {
  try {
    const grades = await Grade.find({ groupId: req.params.groupId, uid: req.user.uid }).sort({ recordedAt: 1 });
    res.json(grades);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
