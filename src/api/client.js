const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

const ACCESS_TOKEN_KEY = 'shoparch_access_token';
const REFRESH_TOKEN_KEY = 'shoparch_refresh_token';

export const tokenStorage = {
  getAccess: () => localStorage.getItem(ACCESS_TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_TOKEN_KEY),
  setTokens: (accessToken, refreshToken) => {
    if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

export function formatVnd(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
}

/**
 * Backend returns media URLs relative to the API ("/api/media/files/x.png").
 * Prefix the API origin so images also load when the app is not served through the Vite proxy.
 */
export function mediaUrl(path) {
  return path?.startsWith('/') ? `${BASE_URL}${path}` : path;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('vi-VN');
}

async function tryRefreshToken() {
  const refreshToken = tokenStorage.getRefresh();
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${BASE_URL}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const json = await res.json();
    if (json?.data?.accessToken) {
      tokenStorage.setTokens(json.data.accessToken, json.data.refreshToken);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function apiRequest(path, options = {}, retryOn401 = true) {
  const headers = { ...(options.headers || {}) };
  const isFormData = options.body instanceof FormData;
  if (!isFormData && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const accessToken = tokenStorage.getAccess();
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${BASE_URL}${path}`, { ...options, headers });

  if (response.status === 401 && retryOn401 && !path.startsWith('/api/auth/')) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return apiRequest(path, options, false);
    }
    tokenStorage.clear();
  }

  const json = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(json?.message || `Request failed (${response.status})`);
  }
  return json?.data ?? json;
}

export const api = {
  get: (path) => apiRequest(path, { method: 'GET' }),
  post: (path, body) =>
    apiRequest(path, { method: 'POST', body: body instanceof FormData ? body : JSON.stringify(body) }),
  put: (path, body) => apiRequest(path, { method: 'PUT', body: JSON.stringify(body) }),
  patch: (path, body) =>
    apiRequest(path, { method: 'PATCH', body: body !== undefined ? JSON.stringify(body) : undefined }),
  del: (path) => apiRequest(path, { method: 'DELETE' }),
};
