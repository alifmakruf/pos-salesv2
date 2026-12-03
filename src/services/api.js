/* ========================================================
   PARAMETER KONFIGURASI API SALES PORTAL (Dapat disesuaikan)
   ======================================================== */
const normalizeApiBase = (raw) => {
  const clean = String(raw || '').trim().replace(/\/+$/, '')
  return clean.endsWith('/api') ? clean : `${clean}/api`
}

export const API_CONFIG = {
  // URL backend Laravel. Di Vercel, set environment variable VITE_API_BASE_URL
  baseUrl: normalizeApiBase(import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api'),
  // Batas waktu request (ms) agar UI tidak menggantung saat jaringan lambat
  timeoutMs: 10000,
  // Interval sinkronisasi otomatis status pesanan & stok saat tab aktif (ms)
  syncIntervalMs: 12000,
  // Mode fallback lokal jika backend belum aktif (hanya untuk network error, bukan validasi/401)
  allowOfflineFallback: import.meta.env.VITE_ALLOW_OFFLINE_FALLBACK !== 'false',
}

const TOKEN_KEY = 'quarza_sales_token'
const USER_KEY = 'quarza_sales_user'

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function setStoredSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)

    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
    else localStorage.removeItem(USER_KEY)
  } catch {
    // Abaikan error storage (mode private/penuh)
  }
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, isNetworkError = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.isNetworkError = isNetworkError
  }
}

let unauthorizedHandler = null
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn
}

async function request(path, options = {}) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), API_CONFIG.timeoutMs)

  const token = getStoredToken()
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  try {
    const response = await fetch(`${API_CONFIG.baseUrl}${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    })

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      if (response.status === 401 && !options.skipAuthReset) {
        setStoredSession('', null)
        unauthorizedHandler?.()
      }
      throw new ApiError(data?.message || `Permintaan gagal (${response.status})`, response.status, false)
    }

    return data
  } catch (err) {
    if (err instanceof ApiError) throw err
    const msg = err?.name === 'AbortError'
      ? 'Koneksi ke server habis waktu (timeout).'
      : 'Tidak dapat terhubung ke server backend.'
    throw new ApiError(msg, 0, true)
  } finally {
    window.clearTimeout(timer)
  }
}

export const salesApi = {
  login: (username, password) =>
    request('/auth/login', {
      method: 'POST',
      skipAuthReset: true,
      body: JSON.stringify({ username, email: username, password, portal: 'sales' }),
    }),

  demoLogin: () =>
    request('/auth/demo-login', {
      method: 'POST',
      skipAuthReset: true,
      body: JSON.stringify({ portal: 'sales' }),
    }),

  me: () => request('/auth/me'),

  logout: () => request('/auth/logout', { method: 'POST' }).catch(() => null),

  getProducts: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return request(`/products${query ? `?${query}` : ''}`)
  },

  findProduct: (identifier) => request(`/products/${encodeURIComponent(identifier)}`),

  adjustStock: (identifier, delta) =>
    request(`/products/${encodeURIComponent(identifier)}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ delta }),
    }),

  getOrders: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return request(`/orders${query ? `?${query}` : ''}`)
  },

  createOrder: (payload) =>
    request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getCustomers: () => request('/customers'),
}
