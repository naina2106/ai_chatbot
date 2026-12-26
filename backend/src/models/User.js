const mongoose = require('mongoose');

const preferencesSchema = new mongoose.Schema(
  {
    chatbotName: { type: String, default: 'Nova AI', trim: true, maxlength: 40 },
    systemPersona: {
      type: String,
      default: 'You are a helpful, concise, and friendly AI assistant.',
      trim: true,
      maxlength: 500,
    },
    themeMode: { type: String, enum: ['light', 'dark', 'system'], default: 'dark' },
    defaultCategory: {
      type: String,
      enum: ['casual', 'professional', 'creative', 'coding', 'tutor'],
      default: 'casual',
    },
    enterToSend: { type: Boolean, default: true },
    enableCache: { type: Boolean, default: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    preferences: { type: preferencesSchema, default: () => ({}) },
    lastLoginAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

userSchema.index({ role: 1 });
userSchema.index({ createdAt: -1 });

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
