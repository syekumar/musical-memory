import axios from 'axios'
import { handleMockRequest } from './mockBackend'

const getInitialBaseURL = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('mood_backend_url')
    if (saved && saved.trim()) return saved.trim()
    
    // If accessing via local network IP on browser
    if (window.location.hostname && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      return `http://${window.location.hostname}:5001/api`
    }
  }
  return import.meta.env.VITE_API_URL || 'http://localhost:5001/api'
}

let baseURL = getInitialBaseURL()

const api = axios.create({
  baseURL,
  timeout: 3500, // Fast 3.5s timeout before automatic offline fallback
  headers: { 'Content-Type': 'application/json' },
})

export const setCustomBackendUrl = (url) => {
  if (!url) return getInitialBaseURL()
  let clean = url.trim()
  if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
    clean = `http://${clean}`
  }
  if (!clean.endsWith('/api')) {
    clean = clean.replace(/\/+$/, '') + '/api'
  }
  if (typeof window !== 'undefined') {
    localStorage.setItem('mood_backend_url', clean)
  }
  api.defaults.baseURL = clean
  return clean
}

export const getActiveBackendUrl = () => api.defaults.baseURL || baseURL

api.interceptors.request.use(async (config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('mood_token') : null
  if (token) config.headers.Authorization = `Bearer ${token}`

  // If user explicitly enabled standalone mode or is in demo mode, serve from mock backend directly
  const isForceStandalone = typeof window !== 'undefined' && localStorage.getItem('mood_standalone_mode') === 'true'
  if (isForceStandalone) {
    const mockRes = await handleMockRequest(config)
    return Promise.reject({
      isMockHandled: true,
      mockResponse: mockRes,
      config
    })
  }

  return config
})

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    // 1. If intercepted by standalone flag
    if (err.isMockHandled && err.mockResponse) {
      return {
        data: err.mockResponse.data,
        status: err.mockResponse.status,
        headers: {},
        config: err.config
      }
    }

    // 2. If network failed (backend not running, connection refused, offline, timeout)
    const isNetworkError = !err.response || err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK' || err.message === 'Network Error' || err.response?.status === 404 || err.response?.status >= 500

    if (isNetworkError && err.config) {
      try {
        console.info(`[MoodMusicAI] Backend unreachable (${err.message || 'offline'}). Serving request via local standalone engine:`, err.config.url)
        const mockRes = await handleMockRequest(err.config)
        return {
          data: mockRes.data,
          status: mockRes.status,
          headers: {},
          config: err.config
        }
      } catch (fallbackErr) {
        console.error('[MoodMusicAI Standalone Engine Error]:', fallbackErr)
      }
    }

    const isAuthRoute = err.config?.url?.includes('/auth/login') || 
                        err.config?.url?.includes('/auth/register') ||
                        err.config?.url?.includes('/auth/google-login') ||
                        err.config?.url?.includes('/auth/phone-login') ||
                        err.config?.url?.includes('/auth/email/') ||
                        err.config?.url?.includes('/auth/phone/')
    if (err.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('mood_token')
      localStorage.removeItem('mood_user')
      if (typeof window !== 'undefined' && window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(err)
  }
)

export default api
