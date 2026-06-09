import mongoose from 'mongoose';

const embeddingSchema = new mongoose.Schema({
  groupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  sourceType: { type: String, enum: ['assignment', 'announcement', 'exam'], required: true },
  sourceId: { type: String, required: true },
  text: { type: String, required: true },
  vector: { type: [Number], required: true },
}, { timestamps: true });

embeddingSchema.index({ groupId: 1 });

export default mongoose.model('Embedding', embeddingSchema);
