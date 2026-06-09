import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import StickyNote from '../models/StickyNote.js';
import Group from '../models/Group.js';

const router = express.Router();

router.get('/:groupId/stickynotes', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });
    const notes = await StickyNote.find({ groupId: group._id }).sort({ updatedAt: -1 });
    res.json(notes);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.post('/:groupId/stickynotes', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });
    const { text, color, category } = req.body;
    const note = await StickyNote.create({
      groupId: group._id, text, color: color || '#fbbf24',
      category: category || 'general',
      createdBy: req.user.uid, createdByName: req.user.name || req.user.email,
    });
    if (req.io) req.io.to(group._id.toString()).emit('note-update', { action: 'created', note });
    res.status(201).json(note);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.patch('/:groupId/stickynotes/:noteId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });
    const note = await StickyNote.findByIdAndUpdate(req.params.noteId, { ...req.body, updatedAt: new Date() }, { new: true });
    if (req.io) req.io.to(group._id.toString()).emit('note-update', { action: 'updated', note });
    res.json(note);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

router.delete('/:groupId/stickynotes/:noteId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Forbidden' });
    await StickyNote.findByIdAndDelete(req.params.noteId);
    if (req.io) req.io.to(group._id.toString()).emit('note-update', { action: 'deleted', noteId: req.params.noteId });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

export default router;
