const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');
const { connectDatabase } = require('../src/config/db');
const store = require('../src/services/store');

let server;
let baseUrl;
let userToken;
let adminToken;
let conversationId;
let assistantMessageId;

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = '';
  process.env.USE_IN_MEMORY_FALLBACK = 'true';
  process.env.AI_PROVIDER = 'mock';

  await connectDatabase();
  await store.ensureDemoAccountsInMongo();

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

async function api(path, options = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await res.json().catch(() => ({}));
  return { status: res.status, body };
}

describe('AI Chatbot Backend API', () => {
  it('returns healthy status from /api/health', async () => {
    const { status, body } = await api('/api/health');
    assert.equal(status, 200);
    assert.equal(body.status, 'ok');
    assert.equal(body.dbMode, 'memory');
    assert.ok(body.aiProvider);
  });

  it('registers a new user and rejects duplicate email', async () => {
    const payload = {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'Password123!',
    };
    const first = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(first.status, 201);
    assert.ok(first.body.token);
    assert.equal(first.body.user.email, 'testuser@example.com');
    userToken = first.body.token;

    const duplicate = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    assert.equal(duplicate.status, 409);
  });

  it('protects private routes without JWT', async () => {
    const { status } = await api('/api/chat/conversations');
    assert.equal(status, 401);
  });

  it('creates conversation, sends message, caches repeat query, and saves rating', async () => {
    const createRes = await api('/api/chat/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ category: 'coding' }),
    });
    assert.equal(createRes.status, 201);
    conversationId = createRes.body.conversation.id;

    const firstMsg = await api(`/api/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ content: 'Explain Node.js event loop concisely' }),
    });
    assert.equal(firstMsg.status, 201);
    assert.equal(firstMsg.body.userMessage.role, 'user');
    assert.equal(firstMsg.body.assistantMessage.role, 'assistant');
    assert.equal(firstMsg.body.meta.cached, false);
    assistantMessageId = firstMsg.body.assistantMessage.id;

    // Second new conversation with identical prompt should hit cache
    const conv2 = await api('/api/chat/conversations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ category: 'coding' }),
    });
    const repeatMsg = await api(`/api/chat/conversations/${conv2.body.conversation.id}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ content: 'Explain Node.js event loop concisely' }),
    });
    assert.equal(repeatMsg.status, 201);
    assert.equal(repeatMsg.body.meta.cached, true);

    // Rate assistant response
    const rateRes = await api(`/api/chat/messages/${assistantMessageId}/feedback`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({ rating: 'up', feedback: 'Super helpful!' }),
    });
    assert.equal(rateRes.status, 200);
    assert.equal(rateRes.body.message.rating, 'up');
    assert.equal(rateRes.body.message.feedback, 'Super helpful!');
  });

  it('updates user preferences', async () => {
    const res = await api('/api/user/preferences', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        chatbotName: 'Atlas Bot',
        themeMode: 'light',
        defaultCategory: 'professional',
      }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.preferences.chatbotName, 'Atlas Bot');
    assert.equal(res.body.preferences.themeMode, 'light');
  });

  it('blocks non-admin from /api/admin/analytics and allows demo admin', async () => {
    const denied = await api('/api/admin/analytics', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(denied.status, 403);

    const loginRes = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@chatbot.dev', password: 'Admin123!' }),
    });
    assert.equal(loginRes.status, 200);
    adminToken = loginRes.body.token;

    const allowed = await api('/api/admin/analytics', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(allowed.status, 200);
    assert.ok(allowed.body.kpis.totalUsers >= 2);
    assert.ok(allowed.body.dailyMessages.length === 7);
    assert.ok(allowed.body.system.dbMode === 'memory');
  });

  it('deletes conversation cleanly', async () => {
    const del = await api(`/api/chat/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(del.status, 200);
    assert.equal(del.body.success, true);

    const getAgain = await api(`/api/chat/conversations/${conversationId}`, {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    assert.equal(getAgain.status, 404);
  });
});
