import express from 'express';
import jwt from 'jsonwebtoken';
import { verifyFirebaseToken, admin } from '../middleware/auth.js';
import User from '../models/User.js';

const router = express.Router();

// Register or update user after Firebase login
router.post('/register', verifyFirebaseToken, async (req, res) => {
  try {
    const { uid, email, name, picture } = req.user;
    const { fcmToken } = req.body;

    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      user = await User.create({
        firebaseUid: uid,
        name: name || email.split('@')[0],
        email,
        avatar: picture || '',
        fcmToken: fcmToken || '',
      });
    } else {
      user.name = name || user.name;
      user.avatar = picture || user.avatar;
      if (fcmToken) user.fcmToken = fcmToken;
      await user.save();
    }

    // Issue our own JWT
    const token = jwt.sign(
      { uid, email, name: user.name, avatar: user.avatar },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { uid, email, name: user.name, avatar: user.avatar } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update FCM token
router.patch('/fcm-token', verifyFirebaseToken, async (req, res) => {
  try {
    const { fcmToken } = req.body;
    await User.findOneAndUpdate(
      { firebaseUid: req.user.uid },
      { fcmToken },
      { new: true }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user
router.get('/me', verifyFirebaseToken, async (req, res) => {
  try {
    const user = await User.findOne({ firebaseUid: req.user.uid });
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
