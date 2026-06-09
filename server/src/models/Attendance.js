import mongoose from 'mongoose';

const recordSchema = new mongoose.Schema({
  uid: String,
  name: String,
  present: { type: Boolean, default: false },
});

const attendanceSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  date: { type: Date, required: true },
  topic: { type: String, default: '' },
  records: [recordSchema],
  createdBy: { type: String, required: true },
}, { timestamps: true });

export default mongoose.model('Attendance', attendanceSchema);
