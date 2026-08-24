import axios from 'axios'
import AsyncStorage from '@react-native-async-storage/async-storage'
import Constants from 'expo-constants'
import { Platform } from 'react-native'

// Automatically extract the host IP from the Expo development server
const getDevServerHost = () => {
  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.debuggerHost || Constants.manifest2?.extra?.expoClient?.hostUri
  if (hostUri) {
    const ip = hostUri.split(':')[0]
    return `http://${ip}:5001/api`
  }
  // Android emulator fallback
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5001/api'
  }
  return 'http://localhost:5001/api'
}

export const BASE_API_URL = getDevServerHost()

console.log('[MoodMusic Mobile] Connecting API to:', BASE_API_URL)

const api = axios.create({
  baseURL: BASE_API_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
})

// Attach auth token from AsyncStorage
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('mood_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  } catch (err) {
    console.warn('[API Interceptor] Token read error:', err)
  }
  return config
}, (error) => Promise.reject(error))

export default api
