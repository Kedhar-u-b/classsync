import mongoose from 'mongoose';

const memberSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  avatar: { type: String, default: '' },
  role: { type: String, enum: ['admin', 'member'], default: 'member' },
  joinedAt: { type: Date, default: Date.now },
});

const groupSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  subject: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  adminUid: { type: String, required: true },
  inviteCode: { type: String, required: true, unique: true },
  members: [memberSchema],
  color: { type: String, default: '#6366f1' },
}, { timestamps: true });

export default mongoose.model('Group', groupSchema);
