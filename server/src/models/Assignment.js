import mongoose from 'mongoose';

const checkoffSchema = new mongoose.Schema({
  uid: { type: String, required: true },
  name: { type: String, required: true },
  checkedAt: { type: Date, default: Date.now },
});

const assignmentSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  dueDate: { type: Date, required: true },
  driveLink: { type: String, default: '' },
  tags: [String],
  createdBy: { type: String, required: true },
  createdByName: { type: String, required: true },
  checkoffs: [checkoffSchema],
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
}, { timestamps: true });

assignmentSchema.index({ groupId: 1, dueDate: 1 });

export default mongoose.model('Assignment', assignmentSchema);
