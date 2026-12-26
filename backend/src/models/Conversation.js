const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 120, default: 'New Conversation' },
    category: {
      type: String,
      enum: ['casual', 'professional', 'creative', 'coding', 'tutor'],
      default: 'casual',
      index: true,
    },
    messageCount: { type: Number, default: 0 },
    lastMessagePreview: { type: String, default: '', maxlength: 180 },
    lastMessageAt: { type: Date, default: Date.now },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, lastMessageAt: -1 });
conversationSchema.index({ userId: 1, category: 1, updatedAt: -1 });

module.exports =
  mongoose.models.Conversation || mongoose.model('Conversation', conversationSchema);
