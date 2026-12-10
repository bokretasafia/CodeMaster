import axios from 'axios';

export const API_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8000/api';
export const WS_URL = process.env.REACT_APP_WS_URL || API_URL.replace(/^http/, 'ws').replace(/\/api\/?$/, '');

const ACCESS = 'cm_access';
const REFRESH = 'cm_refresh';

export const tokens = {
  get access() { return localStorage.getItem(ACCESS); },
  get refresh() { return localStorage.getItem(REFRESH); },
  set(access, refresh) {
    if (access) localStorage.setItem(ACCESS, access);
    if (refresh) localStorage.setItem(REFRESH, refresh);
  },
  clear() { localStorage.removeItem(ACCESS); localStorage.removeItem(REFRESH); },
};

const client = axios.create({ baseURL: API_URL, timeout: 70000 });

client.interceptors.request.use((config) => {
  if (tokens.access) config.headers.Authorization = `Bearer ${tokens.access}`;
  return config;
});

let refreshing = null;
const AUTH_FREE = ['/auth/login/', '/auth/signup/', '/auth/refresh/', '/auth/verify-email/'];

client.interceptors.response.use(
  (r) => r,
  async (error) => {
    const { response, config } = error;
    if (response?.status === 401 && config && !config._retry && tokens.refresh && !AUTH_FREE.some((p) => config.url.includes(p))) {
      config._retry = true;
      try {
        refreshing = refreshing || axios.post(`${API_URL}/auth/refresh/`, { refresh: tokens.refresh }).finally(() => { refreshing = null; });
        const { data } = await refreshing;
        tokens.set(data.access, data.refresh);
        config.headers.Authorization = `Bearer ${data.access}`;
        return client(config);
      } catch (e) {
        tokens.clear();
        window.dispatchEvent(new Event('cm:logout'));
      }
    }
    return Promise.reject(error);
  },
);

/** Human readable message from any axios error (backend always answers {message, errors}). */
export function errorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.response?.status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (err?.code === 'ERR_NETWORK' || (!err?.response && err?.request)) return 'Cannot reach the server. Check that the backend is running.';
  if (err?.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  return fallback;
}

/** Field errors as {field: "first message"} for forms. */
export function fieldErrors(err) {
  const raw = err?.response?.data?.errors || {};
  const out = {};
  Object.entries(raw).forEach(([k, v]) => { out[k] = Array.isArray(v) ? v[0] : String(v); });
  return out;
}

export default client;
