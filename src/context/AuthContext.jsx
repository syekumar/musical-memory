import { createContext, useContext, useState, useEffect } from 'react'
import api from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('mood_token')
    const saved = localStorage.getItem('mood_user')
    if (saved) {
      const u = JSON.parse(saved)
      if (u.role === 'guest') {
        setUser(u)
      } else if (token) {
        setUser(u)
        api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      }
    }
    setLoading(false)
  }, [])

  // Centralized success handler to update token, state, and API headers
  const handleAuthSuccess = (token, u) => {
    localStorage.setItem('mood_token', token)
    localStorage.setItem('mood_user', JSON.stringify(u))
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`
    setUser(u)
    return u
  }

  const login = async (identifier, password) => {
    const res = await api.post('/auth/login', { identifier, password })
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const register = async (name, email, username, phone, password) => {
    const res = await api.post('/auth/register', { name, email, username, phone, password })
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const loginWithGoogle = async (payload) => {
    const body = typeof payload === 'string' ? { accessToken: payload } : payload
    const res = await api.post('/auth/google-login', body)
    if (res.data && res.data.requiresVerification) {
      return res.data
    }
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const sendEmailOTP = async (email) => {
    const res = await api.post('/auth/email/send-otp', { email })
    return res.data
  }

  const verifyEmailOTP = async (email, otp) => {
    const res = await api.post('/auth/email/verify-otp', { email, otp })
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const sendPhoneOTP = async (phone) => {
    const res = await api.post('/auth/phone/send-otp', { phone })
    return res.data
  }

  const verifyPhoneOTP = async (phone, otp) => {
    const res = await api.post('/auth/phone/verify-otp', { phone, otp })
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const sendGoogleOTP = async (userId, method, value) => {
    const res = await api.post('/auth/google-login/send-otp', { userId, method, value })
    return res.data
  }

  const verifyGoogleOTP = async (userId, method, value, otp) => {
    const res = await api.post('/auth/google-login/verify-otp', { userId, method, value, otp })
    const { token, user: u } = res.data
    return handleAuthSuccess(token, u)
  }

  const forgotPassword = async (email) => {
    const res = await api.post('/auth/forgot-password', { email })
    return res.data
  }

  const resetPassword = async (token, password) => {
    const res = await api.post(`/auth/reset-password/${token}`, { password })
    return res.data
  }

  const loginAsGuest = () => {
    localStorage.removeItem('mood_token')
    const guestUser = { role: 'guest', name: 'Guest User', _id: 'guest' }
    localStorage.setItem('mood_user', JSON.stringify(guestUser))
    delete api.defaults.headers.common['Authorization']
    setUser(guestUser)
    return guestUser
  }

  const logout = () => {
    localStorage.removeItem('mood_token')
    localStorage.removeItem('mood_user')
    delete api.defaults.headers.common['Authorization']
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{
      user,
      setUser,
      loading,
      login,
      register,
      loginWithGoogle,
      sendEmailOTP,
      verifyEmailOTP,
      sendPhoneOTP,
      verifyPhoneOTP,
      sendGoogleOTP,
      verifyGoogleOTP,
      forgotPassword,
      resetPassword,
      logout,
      loginAsGuest
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
