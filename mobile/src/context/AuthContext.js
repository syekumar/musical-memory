import React, { createContext, useContext, useState, useEffect } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import api from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const loadSession = async () => {
      try {
        const storedToken = await AsyncStorage.getItem('mood_token')
        const storedUser = await AsyncStorage.getItem('mood_user')

        if (storedToken && storedUser) {
          setToken(storedToken)
          setUser(JSON.parse(storedUser))
        } else {
          // Default guest session for immediate usability
          loginAsGuest()
        }
      } catch (e) {
        console.warn('Failed to load mobile auth session:', e)
        loginAsGuest()
      } finally {
        setLoading(false)
      }
    }
    loadSession()
  }, [])

  const loginAsGuest = async () => {
    const guestUser = {
      _id: 'guest_' + Math.random().toString(36).substring(2, 9),
      name: 'Music Lover',
      email: 'guest@moodmusic.ai',
      role: 'guest'
    }
    setUser(guestUser)
    setToken('guest_token')
    await AsyncStorage.setItem('mood_user', JSON.stringify(guestUser))
    await AsyncStorage.setItem('mood_token', 'guest_token')
  }

  const logout = async () => {
    setUser(null)
    setToken(null)
    await AsyncStorage.removeItem('mood_token')
    await AsyncStorage.removeItem('mood_user')
    loginAsGuest()
  }

  const loginWithPhone = async (phone, otp) => {
    const res = await api.post('/auth/phone/verify-otp', { phone, otp })
    if (res.data && res.data.token) {
      setUser(res.data.user)
      setToken(res.data.token)
      await AsyncStorage.setItem('mood_token', res.data.token)
      await AsyncStorage.setItem('mood_user', JSON.stringify(res.data.user))
      return res.data
    }
    throw new Error(res.data?.message || 'Login failed')
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, loginAsGuest, loginWithPhone, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
