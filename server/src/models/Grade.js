import mongoose from 'mongoose';

const gradeSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  assignmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Assignment', required: true },
  uid: { type: String, required: true },
  assignmentTitle: { type: String, required: true },
  scored: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 1 },
  recordedAt: { type: Date, default: Date.now },
}, { timestamps: true });

gradeSchema.index({ groupId: 1, uid: 1 });

export default mongoose.model('Grade', gradeSchema);
