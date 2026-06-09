import mongoose from 'mongoose';

const examSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  subject: { type: String, required: true },
  date: { type: Date, required: true },
  venue: { type: String, default: '' },
  notes: { type: String, default: '' },
  createdBy: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model('Exam', examSchema);
