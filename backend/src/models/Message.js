const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true, maxlength: 20000 },
    provider: { type: String, default: null },
    model: { type: String, default: null },
    latencyMs: { type: Number, default: null },
    cached: { type: Boolean, default: false },
    rating: { type: String, enum: ['up', 'down', null], default: null },
    feedback: { type: String, default: '', maxlength: 500 },
    ratedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ userId: 1, createdAt: -1 });
messageSchema.index({ role: 1, rating: 1 });

module.exports = mongoose.models.Message || mongoose.model('Message', messageSchema);
