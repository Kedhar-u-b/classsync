import express from 'express';
import { verifyFirebaseToken } from '../middleware/auth.js';
import Assignment from '../models/Assignment.js';
import Group from '../models/Group.js';
import { embedText } from '../lib/gemini.js';
import Embedding from '../models/Embedding.js';

const router = express.Router();

const isMember = (group, uid) => group.members.find(m => m.uid === uid);
const isAdmin = (group, uid) => group.adminUid === uid;

// Create assignment
router.post('/:groupId/assignments', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (!isAdmin(group, req.user.uid)) return res.status(403).json({ error: 'Admin only' });

    const { title, description, dueDate, driveLink, tags, priority } = req.body;
    const assignment = await Assignment.create({
      groupId: group._id,
      title, description, dueDate, driveLink,
      tags: tags || [],
      priority: priority || 'medium',
      createdBy: req.user.uid,
      createdByName: req.user.name || req.user.email,
    });

    // Embed in background
    embedText(`${title}. ${description}`)
      .then(vector => {
        if (vector) {
          Embedding.create({
            groupId: group._id,
            sourceType: 'assignment',
            sourceId: assignment._id.toString(),
            text: `Assignment: ${title}. Due: ${new Date(dueDate).toDateString()}. ${description}`,
            vector,
          }).catch(console.error);
        }
      }).catch(console.error);

    if (req.io) {
      req.io.to(group._id.toString()).emit('assignment-update', { action: 'created', assignment });
    }

    res.status(201).json(assignment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get assignments
router.get('/:groupId/assignments', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });
    if (!isMember(group, req.user.uid)) return res.status(403).json({ error: 'Not a member' });

    const assignments = await Assignment.find({ groupId: group._id }).sort({ dueDate: 1 });
    res.json(assignments);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Check off assignment
router.patch('/:groupId/assignments/:assignmentId/checkoff', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !isMember(group, req.user.uid)) return res.status(403).json({ error: 'Forbidden' });

    const assignment = await Assignment.findById(req.params.assignmentId);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });

    const uid = req.user.uid;
    const already = assignment.checkoffs.find(c => c.uid === uid);

    if (already) {
      // Toggle off
      assignment.checkoffs = assignment.checkoffs.filter(c => c.uid !== uid);
    } else {
      assignment.checkoffs.push({ uid, name: req.user.name || req.user.email });
    }
    await assignment.save();

    if (req.io) {
      req.io.to(group._id.toString()).emit('assignment-update', { action: 'checkoff', assignment });
    }

    res.json(assignment);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete assignment (admin)
router.delete('/:groupId/assignments/:assignmentId', verifyFirebaseToken, async (req, res) => {
  try {
    const group = await Group.findById(req.params.groupId);
    if (!group || !isAdmin(group, req.user.uid)) return res.status(403).json({ error: 'Admin only' });

    await Assignment.findByIdAndDelete(req.params.assignmentId);
    await Embedding.deleteMany({ sourceId: req.params.assignmentId });

    if (req.io) {
      req.io.to(group._id.toString()).emit('assignment-update', {
        action: 'deleted',
        assignmentId: req.params.assignmentId,
      });
    }

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
