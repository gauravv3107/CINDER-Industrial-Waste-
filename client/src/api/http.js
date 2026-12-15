/**
 * @module HttpClient
 * @author Developer 1 (Front-End & UX Integration Lead)
 * @description Fetch wrapper attaching JWT Bearer tokens, normalizing API errors, and triggering login on 401.
 */

function resolveApiBaseUrl() {
  const configured = (
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:5000'
  ).trim().replace(/\/+$/, '');

  return configured.endsWith('/api') ? configured : `${configured}/api`;
}

const API_BASE_URL = resolveApiBaseUrl();
export const MOCK_FALLBACK_ENABLED = String(import.meta.env.VITE_ENABLE_MOCK_FALLBACK ?? 'true') === 'true';

let onUnauthorizedHandler = null;
let onOfflineFallbackHandler = null;
let fallbackNotified = false;

export function registerUnauthorizedHandler(fn) {
  onUnauthorizedHandler = fn;
}

export function registerOfflineFallbackHandler(fn) {
  onOfflineFallbackHandler = fn;
}

export function notifyOfflineFallback() {
  if (!fallbackNotified && onOfflineFallbackHandler) {
    fallbackNotified = true;
    onOfflineFallbackHandler();
  }
}

export function getStoredToken() {
  try {
    return window.localStorage.getItem('cinder_token') || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.localStorage.setItem('cinder_token', token);
    } else {
      window.localStorage.removeItem('cinder_token');
    }
  } catch {
    // ignore storage failures
  }
}

export class ApiError extends Error {
  constructor(message, status = 500, errors = [], isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
  }
}

export async function httpRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuthRedirect = false,
  } = options;

  const token = getStoredToken();
  const reqHeaders = {
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new ApiError(
      'Unable to reach CINDER API server.',
      0,
      [],
      true
    );
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else {
    const text = await response.text().catch(() => '');
    data = text ? { message: text } : null;
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    throw new ApiError(
      data?.message || `Request failed with status ${response.status}`,
      response.status,
      data?.errors || [],
      false
    );
  }

  return data;
}

export const http = {
  get: (path, opts) => httpRequest(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => httpRequest(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => httpRequest(path, { ...opts, method: 'PUT', body }),
  patch: (path, body, opts) => httpRequest(path, { ...opts, method: 'PATCH', body }),
  delete: (path, opts) => httpRequest(path, { ...opts, method: 'DELETE' }),
};
