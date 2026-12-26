const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { isMongoActive } = require('../config/db');
const User = require('../models/User');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const AnalyticsEvent = require('../models/AnalyticsEvent');

const DEFAULT_PREFERENCES = {
  chatbotName: 'Nova AI',
  systemPersona: 'You are a helpful, concise, and friendly AI assistant.',
  themeMode: 'dark',
  defaultCategory: 'casual',
  enterToSend: true,
  enableCache: true,
};

const memory = {
  users: new Map(),
  conversations: new Map(),
  messages: new Map(),
  analytics: [],
  seeded: false,
};

function makeId() {
  return crypto.randomBytes(12).toString('hex');
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const raw = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const id = String(raw._id || raw.id);
  return { ...raw, id, _id: id };
}

function sanitizeUser(user) {
  if (!user) return null;
  const normalized = normalizeDoc(user);
  const { passwordHash, __v, ...safe } = normalized;
  safe.preferences = { ...DEFAULT_PREFERENCES, ...(safe.preferences || {}) };
  return safe;
}

async function seedMemoryIfNeeded() {
  if (memory.seeded) return;
  memory.seeded = true;

  const now = Date.now();
  const day = 86400000;

  const adminId = '000000000000000000000001';
  const demoId = '000000000000000000000002';

  const adminHash = await bcrypt.hash('Admin123!', 10);
  const demoHash = await bcrypt.hash('Demo123!', 10);

  memory.users.set(adminId, {
    _id: adminId,
    id: adminId,
    name: 'Alex Morgan (Admin)',
    email: 'admin@chatbot.dev',
    passwordHash: adminHash,
    role: 'admin',
    preferences: { ...DEFAULT_PREFERENCES, chatbotName: 'Nova Admin AI' },
    lastLoginAt: new Date(now - 1000 * 60 * 12),
    createdAt: new Date(now - 10 * day),
    updatedAt: new Date(now - 1000 * 60 * 12),
  });

  memory.users.set(demoId, {
    _id: demoId,
    id: demoId,
    name: 'Jordan Lee',
    email: 'demo@chatbot.dev',
    passwordHash: demoHash,
    role: 'user',
    preferences: { ...DEFAULT_PREFERENCES, chatbotName: 'Nova AI', defaultCategory: 'coding' },
    lastLoginAt: new Date(now - 1000 * 60 * 40),
    createdAt: new Date(now - 6 * day),
    updatedAt: new Date(now - 1000 * 60 * 40),
  });

  const conv1 = '100000000000000000000001';
  const conv2 = '100000000000000000000002';

  memory.conversations.set(conv1, {
    _id: conv1,
    id: conv1,
    userId: demoId,
    title: 'Welcome to Nova AI Chatbot',
    category: 'coding',
    messageCount: 2,
    lastMessagePreview: 'Here is a quick overview of how WebSockets and REST work together...',
    lastMessageAt: new Date(now - 1000 * 60 * 50),
    isArchived: false,
    createdAt: new Date(now - 1000 * 60 * 55),
    updatedAt: new Date(now - 1000 * 60 * 50),
  });

  memory.conversations.set(conv2, {
    _id: conv2,
    id: conv2,
    userId: adminId,
    title: 'Product launch brainstorming',
    category: 'creative',
    messageCount: 2,
    lastMessagePreview: 'Here are 3 crisp taglines for your AI assistant launch...',
    lastMessageAt: new Date(now - 2 * day),
    isArchived: false,
    createdAt: new Date(now - 2 * day - 1000 * 60 * 10),
    updatedAt: new Date(now - 2 * day),
  });

  const msgSeeds = [
    {
      _id: '200000000000000000000001',
      conversationId: conv1,
      userId: demoId,
      role: 'user',
      content: 'How does this chatbot combine Socket.io and REST APIs?',
      createdAt: new Date(now - 1000 * 60 * 52),
    },
    {
      _id: '200000000000000000000002',
      conversationId: conv1,
      userId: demoId,
      role: 'assistant',
      content:
        'Great question! This app uses **both** for reliability and speed:\n\n1. **REST API (`/api/chat/...`)** handles authentication, loading conversation history, renaming chats, saving settings, and submitting ratings.\n2. **Socket.io (`chat:send`)** streams AI responses live to your browser token-by-token without page refreshes.\n\nIf a WebSocket disconnects, the UI automatically falls back to REST so messages are never lost.',
      provider: 'mock',
      model: 'nova-demo-v1',
      latencyMs: 142,
      cached: false,
      rating: 'up',
      feedback: 'Clear and concise explanation!',
      ratedAt: new Date(now - 1000 * 60 * 48),
      createdAt: new Date(now - 1000 * 60 * 50),
    },
    {
      _id: '200000000000000000000003',
      conversationId: conv2,
      userId: adminId,
      role: 'user',
      content: 'Give me 3 punchy taglines for launching our real-time AI chatbot.',
      createdAt: new Date(now - 2 * day - 1000 * 60 * 5),
    },
    {
      _id: '200000000000000000000004',
      conversationId: conv2,
      userId: adminId,
      role: 'assistant',
      content:
        'Here are 3 crisp taglines for your AI assistant launch:\n\n- **"Conversations at the speed of thought."**\n- **"Smart answers, live streaming, tailored to you."**\n- **"Your always-on AI workspace—built for real-time flow."**',
      provider: 'mock',
      model: 'nova-demo-v1',
      latencyMs: 188,
      cached: false,
      rating: 'up',
      feedback: 'Loved the first tagline.',
      ratedAt: new Date(now - 2 * day + 1000 * 60 * 5),
      createdAt: new Date(now - 2 * day),
    },
  ];

  for (const m of msgSeeds) {
    memory.messages.set(m._id, {
      ...m,
      id: m._id,
      updatedAt: m.createdAt,
    });
  }

  // Seed 7 days of analytics events so charts look meaningful immediately
  const sampleCategories = ['casual', 'coding', 'professional', 'creative', 'tutor'];
  for (let d = 6; d >= 0; d -= 1) {
    const count = 4 + ((6 - d) % 5) * 2;
    for (let i = 0; i < count; i += 1) {
      const ts = new Date(now - d * day - i * 3600000);
      const category = sampleCategories[(d + i) % sampleCategories.length];
      memory.analytics.push({
        id: makeId(),
        userId: i % 2 === 0 ? demoId : adminId,
        eventType: 'chat_message',
        category,
        provider: 'mock',
        latencyMs: 120 + ((d * 17 + i * 31) % 240),
        cached: i % 4 === 0,
        rating: null,
        createdAt: ts,
      });
      memory.analytics.push({
        id: makeId(),
        userId: i % 2 === 0 ? demoId : adminId,
        eventType: 'ai_response',
        category,
        provider: 'mock',
        latencyMs: 110 + ((d * 23 + i * 29) % 260),
        cached: i % 4 === 0,
        rating: i % 3 === 0 ? 'up' : i === 5 ? 'down' : null,
        createdAt: ts,
      });
    }
  }
}

async function ensureDemoAccountsInMongo() {
  if (!isMongoActive()) {
    await seedMemoryIfNeeded();
    return;
  }

  const adminEmail = 'admin@chatbot.dev';
  const existingAdmin = await User.findOne({ email: adminEmail }).lean();
  if (!existingAdmin) {
    const adminHash = await bcrypt.hash('Admin123!', 10);
    await User.create({
      name: 'Alex Morgan (Admin)',
      email: adminEmail,
      passwordHash: adminHash,
      role: 'admin',
      preferences: { ...DEFAULT_PREFERENCES, chatbotName: 'Nova Admin AI' },
    });
  }

  const demoEmail = 'demo@chatbot.dev';
  const existingDemo = await User.findOne({ email: demoEmail }).lean();
  if (!existingDemo) {
    const demoHash = await bcrypt.hash('Demo123!', 10);
    await User.create({
      name: 'Jordan Lee',
      email: demoEmail,
      passwordHash: demoHash,
      role: 'user',
      preferences: { ...DEFAULT_PREFERENCES, defaultCategory: 'coding' },
    });
  }
}

// Users
async function findUserByEmail(email) {
  const normalizedEmail = String(email || '').trim().toLowerCase();
  if (isMongoActive()) {
    const doc = await User.findOne({ email: normalizedEmail }).lean();
    return normalizeDoc(doc);
  }
  await seedMemoryIfNeeded();
  for (const user of memory.users.values()) {
    if (user.email === normalizedEmail) return normalizeDoc(user);
  }
  return null;
}

async function findUserById(id) {
  if (!id) return null;
  if (isMongoActive()) {
    try {
      const doc = await User.findById(id).lean();
      return normalizeDoc(doc);
    } catch {
      return null;
    }
  }
  await seedMemoryIfNeeded();
  return normalizeDoc(memory.users.get(String(id)) || null);
}

async function createUser({ name, email, passwordHash, role = 'user', preferences = {} }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const mergedPrefs = { ...DEFAULT_PREFERENCES, ...preferences };

  if (isMongoActive()) {
    const doc = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role,
      preferences: mergedPrefs,
      lastLoginAt: new Date(),
    });
    return normalizeDoc(doc);
  }

  await seedMemoryIfNeeded();
  const id = makeId();
  const now = new Date();
  const user = {
    _id: id,
    id,
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    preferences: mergedPrefs,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
  };
  memory.users.set(id, user);
  return normalizeDoc(user);
}

async function updateUser(id, updates) {
  if (isMongoActive()) {
    const doc = await User.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    return normalizeDoc(doc);
  }

  await seedMemoryIfNeeded();
  const existing = memory.users.get(String(id));
  if (!existing) return null;
  const updated = {
    ...existing,
    ...updates,
    preferences: updates.preferences
      ? { ...DEFAULT_PREFERENCES, ...existing.preferences, ...updates.preferences }
      : existing.preferences,
    updatedAt: new Date(),
  };
  memory.users.set(String(id), updated);
  return normalizeDoc(updated);
}

async function updateUserPreferences(id, partialPrefs) {
  const existing = await findUserById(id);
  if (!existing) return null;
  const merged = { ...DEFAULT_PREFERENCES, ...(existing.preferences || {}), ...partialPrefs };
  return updateUser(id, { preferences: merged });
}

// Conversations
async function createConversation({ userId, title = 'New Conversation', category = 'casual' }) {
  if (isMongoActive()) {
    const doc = await Conversation.create({
      userId,
      title: title.trim() || 'New Conversation',
      category,
      lastMessageAt: new Date(),
    });
    return normalizeDoc(doc);
  }

  await seedMemoryIfNeeded();
  const id = makeId();
  const now = new Date();
  const conv = {
    _id: id,
    id,
    userId: String(userId),
    title: title.trim() || 'New Conversation',
    category,
    messageCount: 0,
    lastMessagePreview: '',
    lastMessageAt: now,
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  };
  memory.conversations.set(id, conv);
  return normalizeDoc(conv);
}

async function listConversations({ userId, category, search }) {
  const q = String(search || '').trim().toLowerCase();

  if (isMongoActive()) {
    const filter = { userId, isArchived: false };
    if (category && category !== 'all') filter.category = category;
    if (q) {
      filter.$or = [
        { title: { $regex: q, $options: 'i' } },
        { lastMessagePreview: { $regex: q, $options: 'i' } },
      ];
    }
    const docs = await Conversation.find(filter).sort({ lastMessageAt: -1 }).limit(100).lean();
    return docs.map(normalizeDoc);
  }

  await seedMemoryIfNeeded();
  return Array.from(memory.conversations.values())
    .filter((c) => {
      if (String(c.userId) !== String(userId) || c.isArchived) return false;
      if (category && category !== 'all' && c.category !== category) return false;
      if (q) {
        const hay = `${c.title} ${c.lastMessagePreview}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt))
    .map(normalizeDoc);
}

async function findConversationById(id, userId = null) {
  if (!id) return null;
  if (isMongoActive()) {
    try {
      const filter = { _id: id };
      if (userId) filter.userId = userId;
      const doc = await Conversation.findOne(filter).lean();
      return normalizeDoc(doc);
    } catch {
      return null;
    }
  }

  await seedMemoryIfNeeded();
  const conv = memory.conversations.get(String(id));
  if (!conv) return null;
  if (userId && String(conv.userId) !== String(userId)) return null;
  return normalizeDoc(conv);
}

async function updateConversation(id, userId, updates) {
  if (isMongoActive()) {
    const doc = await Conversation.findOneAndUpdate(
      { _id: id, userId },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();
    return normalizeDoc(doc);
  }

  await seedMemoryIfNeeded();
  const existing = memory.conversations.get(String(id));
  if (!existing || String(existing.userId) !== String(userId)) return null;
  const updated = { ...existing, ...updates, updatedAt: new Date() };
  memory.conversations.set(String(id), updated);
  return normalizeDoc(updated);
}

async function deleteConversation(id, userId) {
  if (isMongoActive()) {
    const deleted = await Conversation.findOneAndDelete({ _id: id, userId }).lean();
    if (!deleted) return false;
    await Message.deleteMany({ conversationId: id, userId });
    return true;
  }

  await seedMemoryIfNeeded();
  const existing = memory.conversations.get(String(id));
  if (!existing || String(existing.userId) !== String(userId)) return false;
  memory.conversations.delete(String(id));
  for (const [mid, msg] of memory.messages.entries()) {
    if (String(msg.conversationId) === String(id)) {
      memory.messages.delete(mid);
    }
  }
  return true;
}

// Messages
async function createMessage({
  conversationId,
  userId,
  role,
  content,
  provider = null,
  model = null,
  latencyMs = null,
  cached = false,
}) {
  const preview = String(content).replace(/\s+/g, ' ').trim().slice(0, 140);
  const now = new Date();

  if (isMongoActive()) {
    const doc = await Message.create({
      conversationId,
      userId,
      role,
      content,
      provider,
      model,
      latencyMs,
      cached,
    });
    await Conversation.findByIdAndUpdate(conversationId, {
      $inc: { messageCount: 1 },
      $set: { lastMessagePreview: preview, lastMessageAt: now },
    });
    return normalizeDoc(doc);
  }

  await seedMemoryIfNeeded();
  const id = makeId();
  const msg = {
    _id: id,
    id,
    conversationId: String(conversationId),
    userId: String(userId),
    role,
    content,
    provider,
    model,
    latencyMs,
    cached,
    rating: null,
    feedback: '',
    ratedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  memory.messages.set(id, msg);

  const conv = memory.conversations.get(String(conversationId));
  if (conv) {
    conv.messageCount = (conv.messageCount || 0) + 1;
    conv.lastMessagePreview = preview;
    conv.lastMessageAt = now;
    conv.updatedAt = now;
  }

  return normalizeDoc(msg);
}

async function listMessages(conversationId, limit = 100) {
  if (isMongoActive()) {
    const docs = await Message.find({ conversationId })
      .sort({ createdAt: 1 })
      .limit(limit)
      .lean();
    return docs.map(normalizeDoc);
  }

  await seedMemoryIfNeeded();
  return Array.from(memory.messages.values())
    .filter((m) => String(m.conversationId) === String(conversationId))
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(-limit)
    .map(normalizeDoc);
}

async function rateMessage(messageId, userId, { rating, feedback = '' }) {
  const now = new Date();
  if (isMongoActive()) {
    try {
      const doc = await Message.findOneAndUpdate(
        { _id: messageId, userId, role: 'assistant' },
        { $set: { rating, feedback: String(feedback || '').slice(0, 500), ratedAt: now } },
        { new: true }
      ).lean();
      return normalizeDoc(doc);
    } catch {
      return null;
    }
  }

  await seedMemoryIfNeeded();
  const msg = memory.messages.get(String(messageId));
  if (!msg || String(msg.userId) !== String(userId) || msg.role !== 'assistant') return null;
  msg.rating = rating;
  msg.feedback = String(feedback || '').slice(0, 500);
  msg.ratedAt = now;
  msg.updatedAt = now;
  return normalizeDoc(msg);
}

// Analytics
async function logAnalyticsEvent({
  userId = null,
  eventType,
  category = null,
  provider = null,
  latencyMs = null,
  cached = false,
  rating = null,
  metadata = {},
}) {
  if (isMongoActive()) {
    try {
      await AnalyticsEvent.create({
        userId,
        eventType,
        category,
        provider,
        latencyMs,
        cached,
        rating,
        metadata,
      });
    } catch (err) {
      console.warn('[Analytics] Failed to save event:', err.message);
    }
    return;
  }

  await seedMemoryIfNeeded();
  memory.analytics.push({
    id: makeId(),
    userId: userId ? String(userId) : null,
    eventType,
    category,
    provider,
    latencyMs,
    cached,
    rating,
    metadata,
    createdAt: new Date(),
  });
  if (memory.analytics.length > 5000) {
    memory.analytics.splice(0, memory.analytics.length - 5000);
  }
}

async function getAdminDashboardData() {
  const now = new Date();
  const dayKeys = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    dayKeys.push(d.toISOString().slice(0, 10));
  }

  const dailyMap = Object.fromEntries(dayKeys.map((k) => [k, 0]));
  const categoryMap = {};
  const providerMap = {};

  let users = [];
  let conversations = [];
  let messages = [];
  let events = [];

  if (isMongoActive()) {
    const [uDocs, cDocs, mDocs, eDocs] = await Promise.all([
      User.find({}).sort({ createdAt: -1 }).lean(),
      Conversation.find({}).sort({ updatedAt: -1 }).lean(),
      Message.find({}).sort({ createdAt: -1 }).limit(1000).lean(),
      AnalyticsEvent.find({}).sort({ createdAt: -1 }).limit(2000).lean(),
    ]);
    users = uDocs.map(sanitizeUser);
    conversations = cDocs.map(normalizeDoc);
    messages = mDocs.map(normalizeDoc);
    events = eDocs.map(normalizeDoc);
  } else {
    await seedMemoryIfNeeded();
    users = Array.from(memory.users.values())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(sanitizeUser);
    conversations = Array.from(memory.conversations.values()).map(normalizeDoc);
    messages = Array.from(memory.messages.values())
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map(normalizeDoc);
    events = [...memory.analytics].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const assistantMessages = messages.filter((m) => m.role === 'assistant');
  const ratedMessages = assistantMessages.filter((m) => m.rating === 'up' || m.rating === 'down');
  const positiveRatings = ratedMessages.filter((m) => m.rating === 'up').length;
  const negativeRatings = ratedMessages.filter((m) => m.rating === 'down').length;

  let latencyTotal = 0;
  let latencyCount = 0;
  let cacheHits = 0;
  let aiResponseEvents = 0;

  for (const e of events) {
    const dayKey = new Date(e.createdAt).toISOString().slice(0, 10);
    if (e.eventType === 'chat_message' && dailyMap[dayKey] !== undefined) {
      dailyMap[dayKey] += 1;
    }
    if (e.eventType === 'chat_message' && e.category) {
      categoryMap[e.category] = (categoryMap[e.category] || 0) + 1;
    }
    if (e.eventType === 'ai_response') {
      aiResponseEvents += 1;
      if (e.provider) {
        providerMap[e.provider] = (providerMap[e.provider] || 0) + 1;
      }
      if (typeof e.latencyMs === 'number') {
        latencyTotal += e.latencyMs;
        latencyCount += 1;
      }
      if (e.cached) cacheHits += 1;
    }
  }

  // Fallback category counts from conversations if events are empty
  if (Object.keys(categoryMap).length === 0) {
    for (const c of conversations) {
      categoryMap[c.category] = (categoryMap[c.category] || 0) + 1;
    }
  }

  const userLookup = new Map(users.map((u) => [u.id, u]));
  const recentUsers = users.slice(0, 12).map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    chatbotName: u.preferences?.chatbotName || 'Nova AI',
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    conversationCount: conversations.filter((c) => String(c.userId) === u.id).length,
  }));

  const recentFeedback = ratedMessages.slice(0, 10).map((m) => ({
    id: m.id,
    rating: m.rating,
    feedback: m.feedback || '',
    contentPreview: String(m.content || '')
      .replace(/[`*_#>]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 120),
    provider: m.provider || 'mock',
    userName: userLookup.get(String(m.userId))?.name || 'User',
    ratedAt: m.ratedAt || m.updatedAt,
  }));

  return {
    kpis: {
      totalUsers: users.length,
      totalConversations: conversations.length,
      totalMessages: messages.length,
      totalAiResponses: assistantMessages.length,
      avgLatencyMs: latencyCount > 0 ? Math.round(latencyTotal / latencyCount) : 0,
      cacheHitRate:
        aiResponseEvents > 0 ? Number(((cacheHits / aiResponseEvents) * 100).toFixed(1)) : 0,
      positiveRatings,
      negativeRatings,
      satisfactionRate:
        ratedMessages.length > 0
          ? Number(((positiveRatings / ratedMessages.length) * 100).toFixed(1))
          : 100,
    },
    dailyMessages: dayKeys.map((date) => ({
      date,
      label: new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        weekday: 'short',
        timeZone: 'UTC',
      }),
      count: dailyMap[date],
    })),
    categoryBreakdown: Object.entries(categoryMap)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    providerBreakdown: Object.entries(providerMap)
      .map(([provider, count]) => ({ provider, count }))
      .sort((a, b) => b.count - a.count),
    recentUsers,
    recentFeedback,
  };
}

module.exports = {
  DEFAULT_PREFERENCES,
  sanitizeUser,
  ensureDemoAccountsInMongo,
  findUserByEmail,
  findUserById,
  createUser,
  updateUser,
  updateUserPreferences,
  createConversation,
  listConversations,
  findConversationById,
  updateConversation,
  deleteConversation,
  createMessage,
  listMessages,
  rateMessage,
  logAnalyticsEvent,
  getAdminDashboardData,
};
