const API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const TOKEN_KEY = 'ai_chatbot_token';

export function getStoredToken() {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  if (typeof window === 'undefined') return;
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 25000);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status})`);
      error.status = response.status;
      throw error;
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection and try again.');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export const api = {
  health: () => apiRequest('/api/health', { token: null }),
  register: (payload) =>
    apiRequest('/api/auth/register', { method: 'POST', body: JSON.stringify(payload), token: null }),
  login: (payload) =>
    apiRequest('/api/auth/login', { method: 'POST', body: JSON.stringify(payload), token: null }),
  me: () => apiRequest('/api/auth/me'),
  listConversations: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.category && params.category !== 'all') qs.set('category', params.category);
    if (params.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiRequest(`/api/chat/conversations${suffix}`);
  },
  createConversation: (payload) =>
    apiRequest('/api/chat/conversations', { method: 'POST', body: JSON.stringify(payload) }),
  getConversation: (id) => apiRequest(`/api/chat/conversations/${id}`),
  updateConversation: (id, payload) =>
    apiRequest(`/api/chat/conversations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteConversation: (id) => apiRequest(`/api/chat/conversations/${id}`, { method: 'DELETE' }),
  sendMessage: (id, payload) =>
    apiRequest(`/api/chat/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  rateMessage: (messageId, payload) =>
    apiRequest(`/api/chat/messages/${messageId}/feedback`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getPreferences: () => apiRequest('/api/user/preferences'),
  updatePreferences: (payload) =>
    apiRequest('/api/user/preferences', { method: 'PATCH', body: JSON.stringify(payload) }),
  getAdminAnalytics: () => apiRequest('/api/admin/analytics'),
  clearCache: () => apiRequest('/api/admin/cache/clear', { method: 'POST' }),
};
