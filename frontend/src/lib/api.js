/**
 * LectureIQ — API Client
 * Centralized HTTP client for all backend API calls.
 * Automatically attaches the Supabase auth token to every request.
 */

import { supabase } from './supabase';

const API_BASE = '/api';

/**
 * Get the current session's access token for API authorization.
 */
async function getAuthHeaders() {
  if (!supabase) return {};
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.access_token) {
    return { Authorization: `Bearer ${session.access_token}` };
  }
  return {};
}

/**
 * Make an authenticated API request.
 * @param {string} endpoint - API endpoint (e.g., '/lectures')
 * @param {object} options - Fetch options (method, body, etc.)
 * @returns {Promise<any>} Parsed JSON response
 */
async function apiRequest(endpoint, options = {}) {
  const authHeaders = await getAuthHeaders();

  const config = {
    ...options,
    headers: {
      ...authHeaders,
      ...options.headers,
    },
  };

  if (!(options.body instanceof FormData)) {
    config.headers['Content-Type'] = config.headers['Content-Type'] || 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, config);

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData.detail || errorData.error || `Request failed (${response.status})`;
    throw new Error(message);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

/* ═══════════════════════════════════════
   Auth API
   ═══════════════════════════════════════ */

export const authAPI = {
  signup: (data) =>
    apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  logout: () =>
    apiRequest('/auth/logout', { method: 'POST' }),

  me: () =>
    apiRequest('/auth/me'),
};

/* ═══════════════════════════════════════
   Lectures API
   ═══════════════════════════════════════ */

export const lecturesAPI = {
  list: () =>
    apiRequest('/lectures/'),

  get: (id) =>
    apiRequest(`/lectures/${id}`),

  createFromURL: (data) =>
    apiRequest('/lectures/from-url', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  createFromFile: (formData) =>
    apiRequest('/lectures/from-file', {
      method: 'POST',
      body: formData,
    }),

  delete: (id) =>
    apiRequest(`/lectures/${id}`, { method: 'DELETE' }),

  updateTitle: (id, title) =>
    apiRequest(`/lectures/${id}/title`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),

  downloadPDF: async (id) => {
    const authHeaders = await getAuthHeaders();
    const response = await fetch(`${API_BASE}/lectures/${id}/download`, {
      headers: authHeaders,
    });
    if (!response.ok) throw new Error('Failed to download PDF');
    return response.blob();
  },
};

/* ═══════════════════════════════════════
   Chat API
   ═══════════════════════════════════════ */

export const chatAPI = {
  send: (lectureId, message) =>
    apiRequest(`/chat/${lectureId}`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  history: (lectureId) =>
    apiRequest(`/chat/${lectureId}/history`),
};

/* ═══════════════════════════════════════
   Quiz API
   ═══════════════════════════════════════ */

export const quizAPI = {
  submitAttempt: (lectureId, data) =>
    apiRequest(`/quiz/${lectureId}/attempt`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getAttempts: (lectureId) =>
    apiRequest(`/quiz/${lectureId}/attempts`),
};
