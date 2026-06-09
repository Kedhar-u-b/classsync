import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Message from '../models/Message.js';
import Group from '../models/Group.js';

const router = express.Router();

// Get messages with pagination
router.get('/:groupId/messages', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (!group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Not a member' });

    const { before, limit = 50 } = req.query;
    const query = { groupId: group._id };
    if (before) query.createdAt = { $lt: new Date(before) };

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json(messages.reverse());
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send message
router.post('/:groupId/messages', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (!group.members.find(m => m.uid === req.user.uid)) return res.status(403).json({ error: 'Not a member' });

    const { text } = req.body;
    if (!text?.trim()) return res.status(400).json({ error: 'Message cannot be empty' });

    const message = await Message.create({
      groupId: group._id,
      senderId: req.user.uid,
      senderName: req.user.name || req.user.email,
      senderAvatar: req.user.avatar || '',
      text: text.trim(),
    });

    if (req.io) {
      req.io.to(group._id.toString()).emit('new-message', message);
    }

    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
