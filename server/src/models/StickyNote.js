import mongoose from 'mongoose';

const stickyNoteSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  text: { type: String, required: true, maxlength: 500 },
  color: { type: String, default: '#fbbf24' },
  createdBy: { type: String, required: true },
  createdByName: { type: String, required: true },
  category: { type: String, default: 'general' },
}, { timestamps: true });

export default mongoose.model('StickyNote', stickyNoteSchema);
