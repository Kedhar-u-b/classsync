import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Group from '../models/Group.js';
import { nanoid } from 'nanoid';

const router = express.Router();

const generateInviteCode = () => nanoid(8).toUpperCase();

// Create group
router.post('/', verifyFirebaseToken, async (req, res) => {
  try {
    const { name, subject, description, color } = req.body;
    const { uid, name: userName, email, avatar } = req.user;

    const group = await Group.create({
      name,
      subject,
      description,
      color: color || '#6366f1',
      adminUid: uid,
      inviteCode: generateInviteCode(),
      members: [{ uid, name: userName || email, email, avatar, role: 'admin' }],
    });

    res.status(201).json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Join group by invite code
router.post('/join', verifyFirebaseToken, async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const { uid, name: userName, email, avatar } = req.user;

    const group = await Group.findOne({ inviteCode: inviteCode.toUpperCase() });
    if (!group) return res.status(404).json({ error: 'Invalid invite code' });

    const alreadyMember = group.members.find(m => m.uid === uid);
    if (alreadyMember) return res.json({ group, alreadyMember: true });

    group.members.push({ uid, name: userName || email, email, avatar, role: 'member' });
    await group.save();

    // Notify group via socket
    if (req.io) {
      req.io.to(group._id.toString()).emit('member-joined', {
        uid, name: userName || email, avatar,
      });
    }

    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get my groups
router.get('/', verifyFirebaseToken, async (req, res) => {
  try {
    const groups = await Group.find({ 'members.uid': req.user.uid });
    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single group
router.get('/:groupId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    const isMember = group.members.find(m => m.uid === req.user.uid);
    if (!isMember) return res.status(403).json({ error: 'Not a member' });

    res.json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Regenerate invite code (admin only)
router.patch('/:groupId/regenerate-code', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (group.adminUid !== req.user.uid) return res.status(403).json({ error: 'Admin only' });

    group.inviteCode = generateInviteCode();
    await group.save();
    res.json({ inviteCode: group.inviteCode });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
