const mongoose = require('mongoose');

const analyticsEventSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    eventType: {
      type: String,
      enum: ['signup', 'login', 'chat_message', 'ai_response', 'feedback', 'cache_hit', 'error'],
      required: true,
      index: true,
    },
    category: { type: String, default: null },
    provider: { type: String, default: null },
    latencyMs: { type: Number, default: null },
    cached: { type: Boolean, default: false },
    rating: { type: String, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

analyticsEventSchema.index({ createdAt: -1 });
analyticsEventSchema.index({ eventType: 1, createdAt: -1 });

module.exports =
  mongoose.models.AnalyticsEvent || mongoose.model('AnalyticsEvent', analyticsEventSchema);
