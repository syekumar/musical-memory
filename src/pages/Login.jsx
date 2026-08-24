import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { setCustomBackendUrl, getActiveBackendUrl } from '../services/api'
import { Music, Eye, EyeOff, Smartphone, Mail, ArrowLeft, User, ShieldAlert, Sparkles, Server, Wifi, Cable, Zap, Settings as SettingsIcon } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  
  const { 
    login, 
    loginWithGoogle, 
    sendEmailOTP, 
    verifyEmailOTP, 
    sendPhoneOTP, 
    verifyPhoneOTP,
    sendGoogleOTP,
    verifyGoogleOTP,
    forgotPassword,
    loginAsGuest
  } = useAuth()

  // State management
  const [authMethod, setAuthMethod] = useState('main') // 'main', 'password', 'phone_otp', 'email_otp', 'google_select_contact', 'google_otp'
  const [identifier, setIdentifier] = useState('') // Standard username/email
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  // Phone input states
  const [phoneCountryCode, setPhoneCountryCode] = useState('+91')
  const [phoneInput, setPhoneInput] = useState('')

  // Standard Email OTP input state
  const [emailInput, setEmailInput] = useState('')

  // OTP state machine
  const [showOtpVerification, setShowOtpVerification] = useState(false)
  const [otpTarget, setOtpTarget] = useState('')
  const [otpValues, setOtpValues] = useState(['', '', '', '', '', ''])
  const [otpTimer, setOtpTimer] = useState(300)
  const [resendCount, setResendCount] = useState(0)
  const [devOtpCode, setDevOtpCode] = useState('')

  // Google secondary verification states
  const [googleVerificationData, setGoogleVerificationData] = useState(null) // { userId, email, phone }
  const [googleVerifyMethod, setGoogleVerifyMethod] = useState('email') // 'email', 'phone', 'custom'
  const [googleCustomTarget, setGoogleCustomTarget] = useState('') // custom phone/email input
  const [googleOtpValues, setGoogleOtpValues] = useState(['', '', '', '', '', ''])
  const [googleOtpTimer, setGoogleOtpTimer] = useState(300)
  const [googleDevOtpCode, setGoogleDevOtpCode] = useState('')

  // Forgot password modal
  const [showForgot, setShowForgot] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)

  // Server URL configuration modal state
  const [showServerModal, setShowServerModal] = useState(false)
  const [currentBackendUrl, setCurrentBackendUrl] = useState(getActiveBackendUrl())
  const [customServerInput, setCustomServerInput] = useState(getActiveBackendUrl())

  // Simulation Google states
  const [showMockGoogle, setShowMockGoogle] = useState(false)
  const [mockGoogleEmail, setMockGoogleEmail] = useState('demo_google@moodmusic.com')
  const [mockGoogleName, setMockGoogleName] = useState('Demo Google User')

  const isGoogleConfigured = import.meta.env.VITE_GOOGLE_CLIENT_ID && 
    import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com' &&
    import.meta.env.VITE_GOOGLE_CLIENT_ID.trim() !== ''

  const getFriendlyErrorMessage = (err, defaultMsg) => {
    if (!err.response) {
      return `Cannot connect to server at ${getActiveBackendUrl()}. Check USB or switch to Wi-Fi server below.`
    }
    return err.response?.data?.message || defaultMsg
  }

  const otpRefs = useRef([])
  const googleOtpRefs = useRef([])

  // Remember me loading on mount
  useEffect(() => {
    const saved = localStorage.getItem('mood_remember_identifier')
    if (saved) {
      setIdentifier(saved)
      setRememberMe(true)
    }
  }, [])

  // Handle redirect methods if navigated from guest blocker modal or Register page
  useEffect(() => {
    if (location.state?.googleVerify) {
      processGoogleLoginResponse(location.state.googleVerify)
    } else if (location.state?.method) {
      const method = location.state.method
      if (method === 'phone_otp') {
        setAuthMethod('phone_otp')
      } else if (method === 'google') {
        setTimeout(() => handleGoogleLogin(), 200)
      }
    }
  }, [location.state])

  // Timer countdown hook for OTP verification
  useEffect(() => {
    let interval = null
    if (showOtpVerification && otpTimer > 0) {
      interval = setInterval(() => {
        setOtpTimer(prev => prev - 1)
      }, 1000)
    } else if (otpTimer === 0) {
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [showOtpVerification, otpTimer])

  // Timer countdown hook for Google verification
  useEffect(() => {
    let interval = null
    if (authMethod === 'google_otp' && googleOtpTimer > 0) {
      interval = setInterval(() => {
        setGoogleOtpTimer(prev => prev - 1)
      }, 1000)
    } else if (googleOtpTimer === 0) {
      clearInterval(interval)
    }
    return () => clearInterval(interval)
  }, [authMethod, googleOtpTimer])

  // Format timer
  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0')
    const s = (seconds % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  // Masking helpers for security
  const maskPhone = (phone) => {
    if (!phone) return ''
    if (phone.length <= 7) return phone
    return phone.slice(0, 3) + ' ****** ' + phone.slice(-4)
  }

  const maskEmail = (email) => {
    if (!email) return ''
    const [local, domain] = email.split('@')
    if (!domain) return email
    if (local.length <= 3) return `${local[0]}***@${domain}`
    return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`
  }

  const isEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)

  // Auth success redirect routing
  const handleRedirect = (user) => {
    if (user.role === 'admin') {
      navigate('/admin')
    } else {
      navigate('/dashboard')
    }
  }

  // Standard Username/Password sign in
  const handleStandardSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    if (!identifier.trim()) {
      setErrors(prev => ({ ...prev, identifier: 'Username or email required' }))
      return
    }
    if (!password) {
      setErrors(prev => ({ ...prev, password: 'Password is required' }))
      return
    }

    setLoading(true)
    try {
      const u = await login(identifier.trim(), password)
      if (rememberMe) {
        localStorage.setItem('mood_remember_identifier', identifier.trim())
      } else {
        localStorage.removeItem('mood_remember_identifier')
      }
      toast.success('Logged in successfully!')
      handleRedirect(u)
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Login failed')
      toast.error(msg)
      setErrors({ form: msg })
    } finally {
      setLoading(false)
    }
  }

  // Phone number request sending
  const handleSendPhoneOTP = async (e) => {
    e.preventDefault()
    setErrors({})

    const digitsOnly = phoneInput.replace(/\D/g, '')
    if (!digitsOnly) {
      setErrors({ phone: 'Phone number is required' })
      return
    }

    let cleanPhone = digitsOnly
    const countryCodeDigits = phoneCountryCode.replace(/\D/g, '')
    if (cleanPhone.startsWith(countryCodeDigits)) {
      cleanPhone = cleanPhone.slice(countryCodeDigits.length)
    }

    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setErrors({ phone: 'Enter a valid phone number (10-15 digits)' })
      return
    }

    const fullPhone = `${phoneCountryCode}${cleanPhone}`
    setLoading(true)
    try {
      const res = await sendPhoneOTP(fullPhone)
      if (res.mock && res.otp) {
        toast.info(`[Dev Mode] Verification code: ${res.otp}`, { duration: 10000 })
        setDevOtpCode(res.otp)
      } else {
        toast.success('Verification code sent successfully!')
        setDevOtpCode('')
      }
      setOtpTarget(fullPhone)
      setOtpTimer(300)
      setOtpValues(['', '', '', '', '', ''])
      setShowOtpVerification(true)
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Unable to send code')
      toast.error(msg)
      setErrors({ phone: msg })
    } finally {
      setLoading(false)
    }
  }

  // Email OTP request sending
  const handleSendEmailOTP = async (e) => {
    e.preventDefault()
    setErrors({})

    if (!emailInput.trim()) {
      setErrors({ email: 'Email address is required' })
      return
    }
    if (!isEmail(emailInput.trim())) {
      setErrors({ email: 'Please enter a valid email address' })
      return
    }

    setLoading(true)
    try {
      const res = await sendEmailOTP(emailInput.trim())
      if (res.mock && res.otp) {
        toast.info(`[Dev Mode] Verification code: ${res.otp}`, { duration: 10000 })
        setDevOtpCode(res.otp)
      } else {
        toast.success('Verification code sent successfully!')
        setDevOtpCode('')
      }
      setOtpTarget(emailInput.trim())
      setOtpTimer(300)
      setOtpValues(['', '', '', '', '', ''])
      setShowOtpVerification(true)
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Unable to send code')
      toast.error(msg)
      setErrors({ email: msg })
    } finally {
      setLoading(false)
    }
  }

  // OTP Verification unified method
  const handleVerifyOTP = async (e) => {
    e.preventDefault()
    setErrors({})

    const code = otpValues.join('')
    if (code.length !== 6 || !/^\d+$/.test(code)) {
      toast.error('Please enter the 6-digit verification code')
      return
    }

    setLoading(true)
    try {
      let u
      if (authMethod === 'email_otp') {
        u = await verifyEmailOTP(otpTarget, code)
      } else {
        u = await verifyPhoneOTP(otpTarget, code)
      }
      toast.success('Verification successful!')
      handleRedirect(u)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code')
      setErrors({ otp: err.response?.data?.message || 'Verification failed' })
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP code cooldown handler
  const handleResendOTP = async () => {
    if (otpTimer > 0) return
    if (resendCount >= 3) {
      toast.error('Too many resend attempts. Please request again later.')
      return
    }

    setLoading(true)
    try {
      let res
      if (authMethod === 'email_otp') {
        res = await sendEmailOTP(otpTarget)
      } else {
        res = await sendPhoneOTP(otpTarget)
      }
      if (res.mock && res.otp) {
        toast.info(`[Dev Mode] Verification code: ${res.otp}`, { duration: 10000 })
        setDevOtpCode(res.otp)
      } else {
        toast.success('OTP code sent successfully!')
        setDevOtpCode('')
      }
      setOtpTimer(300)
      setOtpValues(['', '', '', '', '', ''])
      setResendCount(prev => prev + 1)
      setTimeout(() => otpRefs.current[0]?.focus(), 100)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend code')
    } finally {
      setLoading(false)
    }
  }

  // Guest login execution
  const handleGuestLogin = () => {
    setLoading(true)
    try {
      const u = loginAsGuest()
      toast.success('Logged in as Guest!')
      handleRedirect(u)
    } catch (err) {
      toast.error('Failed to start guest session')
    } finally {
      setLoading(false)
    }
  }

  // Google authentication callback pipeline
  const processGoogleLoginResponse = (resData) => {
    if (resData.requiresVerification) {
      setGoogleVerificationData(resData)
      if (resData.email) setGoogleVerifyMethod('email')
      else if (resData.phone) setGoogleVerifyMethod('phone')
      else setGoogleVerifyMethod('custom')
      setAuthMethod('google_select_contact')
    } else {
      toast.success('Google Login Successful!')
      handleRedirect(resData)
    }
  }

  // Google OAuth main trigger
  const handleGoogleLogin = () => {
    const isConfigured = import.meta.env.VITE_GOOGLE_CLIENT_ID && 
      import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com' &&
      import.meta.env.VITE_GOOGLE_CLIENT_ID.trim() !== ''

    if (!isConfigured || !window.google) {
      setShowMockGoogle(true)
      return
    }

    setLoading(true)
    try {
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
        callback: async (tokenResponse) => {
          if (tokenResponse && tokenResponse.access_token) {
            try {
              const resData = await loginWithGoogle(tokenResponse.access_token)
              processGoogleLoginResponse(resData)
            } catch (err) {
              toast.error(err.response?.data?.message || 'Google verification failed')
            } finally {
              setLoading(false)
            }
          } else {
            setLoading(false)
            toast.error('Google login cancelled')
          }
        },
        error_callback: (err) => {
          setLoading(false)
          console.error("Google Client Error:", err)
          toast.error("Google authentication error")
        }
      })
      client.requestAccessToken({ prompt: 'select_account' })
    } catch (err) {
      setLoading(false)
      toast.error("Google authentication unavailable")
    }
  }

  // Simulated Mock Google authentication
  const handleMockGoogleSubmit = async (e) => {
    e.preventDefault()
    if (!mockGoogleEmail.trim()) {
      toast.error('Email required')
      return
    }
    
    setShowMockGoogle(false)
    setLoading(true)
    try {
      const mockPayload = {
        email: mockGoogleEmail.trim().toLowerCase(),
        name: mockGoogleName.trim() || 'Demo Google User',
        googleId: `mock_google_id_${Date.now()}`
      }
      const resData = await loginWithGoogle(mockPayload)
      processGoogleLoginResponse(resData)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulated Google Login failed')
    } finally {
      setLoading(false)
    }
  }

  // Send Google secondary verification OTP
  const handleSendGoogleSecondaryOTP = async (e) => {
    e.preventDefault()
    setErrors({})

    let targetValue = ''
    if (googleVerifyMethod === 'email') {
      targetValue = googleVerificationData.email
    } else if (googleVerifyMethod === 'phone') {
      targetValue = googleVerificationData.phone
    } else {
      if (!googleCustomTarget.trim()) {
        setErrors({ customTarget: 'Contact field cannot be empty' })
        return
      }
      targetValue = googleCustomTarget.trim()
    }

    const isTargetEmail = isEmail(targetValue)
    const isTargetPhone = /^\+?\d{10,15}$/.test(targetValue.replace(/\D/g, ''))
    
    if (googleVerifyMethod === 'custom' && !isTargetEmail && !isTargetPhone) {
      setErrors({ customTarget: 'Enter a valid email address or phone number' })
      return
    }

    const type = isTargetEmail ? 'email' : 'phone'
    setLoading(true)
    try {
      const res = await sendGoogleOTP(googleVerificationData.userId, type, targetValue)
      if (res.mock && res.otp) {
        toast.info(`[Dev Mode] Verification code: ${res.otp}`, { duration: 10000 })
        setGoogleDevOtpCode(res.otp)
      } else {
        toast.success('Verification code sent successfully!')
        setGoogleDevOtpCode('')
      }
      setOtpTarget(targetValue)
      setGoogleOtpTimer(300)
      setGoogleOtpValues(['', '', '', '', '', ''])
      setAuthMethod('google_otp')
      setTimeout(() => googleOtpRefs.current[0]?.focus(), 100)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send secondary verification code')
    } finally {
      setLoading(false)
    }
  }

  // Verify Google secondary OTP
  const handleVerifyGoogleSecondaryOTP = async (e) => {
    e.preventDefault()
    setErrors({})

    const code = googleOtpValues.join('')
    if (code.length !== 6 || !/^\d+$/.test(code)) {
      toast.error('Please enter the 6-digit verification code')
      return
    }

    const isTargetEmail = isEmail(otpTarget)
    const type = isTargetEmail ? 'email' : 'phone'

    setLoading(true)
    try {
      const u = await verifyGoogleOTP(googleVerificationData.userId, type, otpTarget, code)
      toast.success('Verification successful!')
      handleRedirect(u)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code')
      setErrors({ googleOtp: err.response?.data?.message || 'Verification failed' })
    } finally {
      setLoading(false)
    }
  }

  // Forgot password submit handler
  const handleForgotSubmit = async (e) => {
    e.preventDefault()
    if (!forgotEmail.trim()) {
      toast.error('Please enter your email')
      return
    }
    if (!isEmail(forgotEmail.trim())) {
      toast.error('Please enter a valid email address')
      return
    }

    setForgotLoading(true)
    try {
      await forgotPassword(forgotEmail.trim())
      toast.success('Password reset link sent to your email!')
      setShowForgot(false)
      setForgotEmail('')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to request reset')
    } finally {
      setForgotLoading(false)
    }
  }

  // OTP Inputs key navigations
  const handleOtpChange = (index, value) => {
    const char = value.slice(-1)
    if (char && !/^\d$/.test(char)) return

    const newValues = [...otpValues]
    newValues[index] = char
    setOtpValues(newValues)

    if (char !== '' && index < 5) {
      otpRefs.current[index + 1]?.focus()
    }
  }

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      const newValues = [...otpValues]
      if (newValues[index] !== '') {
        newValues[index] = ''
        setOtpValues(newValues)
      } else if (index > 0) {
        newValues[index - 1] = ''
        setOtpValues(newValues)
        otpRefs.current[index - 1]?.focus()
      }
    }
  }

  const handleOtpPaste = (e) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text').trim()
    if (text.length === 6 && /^\d+$/.test(text)) {
      const chars = text.split('')
      setOtpValues(chars)
      otpRefs.current[5]?.focus()
    }
  }

  // Google OTP key navigations
  const handleGoogleOtpChange = (index, value) => {
    const char = value.slice(-1)
    if (char && !/^\d$/.test(char)) return

    const newValues = [...googleOtpValues]
    newValues[index] = char
    setGoogleOtpValues(newValues)

    if (char !== '' && index < 5) {
      googleOtpRefs.current[index + 1]?.focus()
    }
  }

  const handleGoogleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      const newValues = [...googleOtpValues]
      if (newValues[index] !== '') {
        newValues[index] = ''
        setGoogleOtpValues(newValues)
      } else if (index > 0) {
        newValues[index - 1] = ''
        setGoogleOtpValues(newValues)
        googleOtpRefs.current[index - 1]?.focus()
      }
    }
  }

  const handleGoogleOtpPaste = (e) => {
    e.preventDefault()
    const text = e.clipboardData.getData('text').trim()
    if (text.length === 6 && /^\d+$/.test(text)) {
      const chars = text.split('')
      setGoogleOtpValues(chars)
      googleOtpRefs.current[5]?.focus()
    }
  }

  // 1. Render Verification OTP screen (Phone/Email)
  if (showOtpVerification) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
        <div className="w-full max-w-sm animate-fadeInUp">
          <div className="text-center mb-8">
            <button
              onClick={() => { setShowOtpVerification(false); setErrors({}); }}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
              <Music size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Enter verification code</h1>
            <p className="text-slate-400 text-xs mt-2">
              We sent a verification code to:<br />
              <strong className="text-white text-sm block mt-1 break-all">
                {otpTarget.startsWith('+') ? maskPhone(otpTarget) : maskEmail(otpTarget)}
              </strong>
            </p>
          </div>

          <div className="glass-card p-6">
            {devOtpCode && (
              <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-xs flex items-center justify-between font-semibold">
                <div>
                  <span className="block text-[10px] text-amber-400 uppercase tracking-wider font-bold">Verification Code:</span>
                  <strong className="text-white text-base bg-black/40 px-2 py-0.5 rounded font-mono select-all">{devOtpCode}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const digits = devOtpCode.split('').slice(0, 6)
                    setOtpValues(digits)
                    setTimeout(() => otpRefs.current[5]?.focus(), 50)
                  }}
                  className="btn-primary py-1.5 px-3 text-xs font-bold rounded-lg"
                >
                  ⚡ Auto-Fill
                </button>
              </div>
            )}

            <form onSubmit={handleVerifyOTP} className="space-y-6">
              <div className="flex justify-between gap-2" onPaste={handleOtpPaste}>
                {otpValues.map((val, idx) => (
                  <input
                    key={idx}
                    ref={el => otpRefs.current[idx] = el}
                    type="text"
                    maxLength={1}
                    value={val}
                    onChange={e => handleOtpChange(idx, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(idx, e)}
                    className="w-12 h-14 bg-white/5 border border-white/10 rounded-xl text-center text-xl font-bold text-white focus:border-pink-500 focus:outline-none transition-all focus:ring-1 focus:ring-pink-500/30"
                    required
                  />
                ))}
              </div>

              {errors.otp && (
                <p className="text-xs text-rose-500 text-center font-medium">{errors.otp}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-semibold rounded-full bg-emerald-500 hover:bg-emerald-400 border-none transition-all active:scale-[0.98]"
              >
                {loading ? <LoadingSpinner size="sm" /> : 'Verify'}
              </button>
            </form>

            <div className="text-center mt-6 space-y-4">
              <div>
                {otpTimer > 0 ? (
                  <p className="text-xs text-slate-500 font-medium">
                    Resend code in <span className="text-slate-300 font-mono">{formatTimer(otpTimer)}</span>
                  </p>
                ) : (
                  <button
                    onClick={handleResendOTP}
                    disabled={loading || resendCount >= 3}
                    className="text-xs text-pink-400 hover:text-pink-300 font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors bg-transparent border-none cursor-pointer"
                  >
                    Resend OTP Code
                  </button>
                )}
              </div>

              <button
                onClick={() => {
                  setShowOtpVerification(false);
                  setErrors({});
                }}
                className="text-xs text-slate-400 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
              >
                Change Phone Number / Email
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 2. Render Google Select Contact Screen
  if (authMethod === 'google_select_contact') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
        <div className="w-full max-w-sm animate-fadeInUp">
          <div className="text-center mb-8">
            <button
              onClick={() => { setAuthMethod('main'); setGoogleVerificationData(null); }}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
              <Music size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Security Verification</h1>
            <p className="text-slate-400 text-xs mt-2">
              Select a verification contact method associated with your Google account.
            </p>
          </div>

          <div className="glass-card p-6">
            <form onSubmit={handleSendGoogleSecondaryOTP} className="space-y-6">
              <div className="space-y-3">
                {googleVerificationData?.email && (
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                    <input
                      type="radio"
                      name="googleVerifyMethod"
                      value="email"
                      checked={googleVerifyMethod === 'email'}
                      onChange={() => setGoogleVerifyMethod('email')}
                      className="accent-pink-500 w-4 h-4"
                    />
                    <div>
                      <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Send Email to:</span>
                      <span className="text-sm font-semibold text-white">{maskEmail(googleVerificationData.email)}</span>
                    </div>
                  </label>
                )}

                {googleVerificationData?.phone && (
                  <label className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                    <input
                      type="radio"
                      name="googleVerifyMethod"
                      value="phone"
                      checked={googleVerifyMethod === 'phone'}
                      onChange={() => setGoogleVerifyMethod('phone')}
                      className="accent-pink-500 w-4 h-4"
                    />
                    <div>
                      <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Send SMS to:</span>
                      <span className="text-sm font-semibold text-white">{maskPhone(googleVerificationData.phone)}</span>
                    </div>
                  </label>
                )}

                <label className="flex items-center gap-3 p-3 rounded-xl border border-white/5 bg-white/5 cursor-pointer hover:bg-white/10 transition-colors">
                  <input
                    type="radio"
                    name="googleVerifyMethod"
                    value="custom"
                    checked={googleVerifyMethod === 'custom'}
                    onChange={() => setGoogleVerifyMethod('custom')}
                    className="accent-pink-500 w-4 h-4"
                  />
                  <div className="flex-1">
                    <span className="text-xs text-slate-400 block font-bold uppercase tracking-wider">Use custom contact method:</span>
                    {googleVerifyMethod === 'custom' && (
                      <input
                        type="text"
                        value={googleCustomTarget}
                        onChange={e => setGoogleCustomTarget(e.target.value)}
                        placeholder="you@email.com or +9198765..."
                        className="input-field text-xs py-2 px-3 mt-1.5 w-full focus:border-pink-500"
                        required
                      />
                    )}
                  </div>
                </label>
              </div>

              {errors.customTarget && (
                <p className="text-xs text-rose-500 text-center font-medium">{errors.customTarget}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-semibold rounded-full bg-emerald-500 hover:bg-emerald-400 border-none transition-all active:scale-[0.98]"
              >
                {loading ? <LoadingSpinner size="sm" /> : 'Send Verification Code'}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // 3. Render Google Verification OTP Input screen
  if (authMethod === 'google_otp') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
        <div className="w-full max-w-sm animate-fadeInUp">
          <div className="text-center mb-8">
            <button
              onClick={() => { setAuthMethod('google_select_contact'); setGoogleDevOtpCode(''); }}
              className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
              <Music size={24} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Enter Google verify code</h1>
            <p className="text-slate-400 text-xs mt-2">
              We sent a verification code to:<br />
              <strong className="text-white text-sm block mt-1 break-all">
                {otpTarget.includes('@') ? maskEmail(otpTarget) : maskPhone(otpTarget)}
              </strong>
            </p>
          </div>

          <div className="glass-card p-6">
            {googleDevOtpCode && (
              <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-xs flex items-center justify-between font-semibold">
                <div>
                  <span className="block text-[10px] text-amber-400 uppercase tracking-wider font-bold">Verification Code:</span>
                  <strong className="text-white text-base bg-black/40 px-2 py-0.5 rounded font-mono select-all">{googleDevOtpCode}</strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const digits = googleDevOtpCode.split('').slice(0, 6)
                    setGoogleOtpValues(digits)
                    setTimeout(() => googleOtpRefs.current[5]?.focus(), 50)
                  }}
                  className="btn-primary py-1.5 px-3 text-xs font-bold rounded-lg"
                >
                  ⚡ Auto-Fill
                </button>
              </div>
            )}

            <form onSubmit={handleVerifyGoogleSecondaryOTP} className="space-y-6">
              <div className="flex justify-between gap-2" onPaste={handleGoogleOtpPaste}>
                {googleOtpValues.map((val, idx) => (
                  <input
                    key={idx}
                    ref={el => googleOtpRefs.current[idx] = el}
                    type="text"
                    maxLength={1}
                    value={val}
                    onChange={e => handleGoogleOtpChange(idx, e.target.value)}
                    onKeyDown={e => handleGoogleOtpKeyDown(idx, e)}
                    className="w-12 h-14 bg-white/5 border border-white/10 rounded-xl text-center text-xl font-bold text-white focus:border-pink-500 focus:outline-none transition-all focus:ring-1 focus:ring-pink-500/30"
                    required
                  />
                ))}
              </div>

              {errors.googleOtp && (
                <p className="text-xs text-rose-500 text-center font-medium">{errors.googleOtp}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm font-semibold rounded-full bg-emerald-500 hover:bg-emerald-400 border-none transition-all active:scale-[0.98]"
              >
                {loading ? <LoadingSpinner size="sm" /> : 'Verify'}
              </button>
            </form>
          </div>
        </div>
      </div>
    )
  }

  // 4. Render Main Login Redesign Layout (Spotify-inspired)
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
      <div className="w-full max-w-sm animate-fadeInUp">
        {/* Header Branding */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.25)]">
            <Music size={24} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight glow-text">MoodMusic AI</h1>
          <p className="text-slate-500 text-xs mt-2">Personalized soundtrack mapped to your mood.</p>
        </div>

        {/* Card Wrapper */}
        <div className="glass-card p-8">
          {!isGoogleConfigured && (
            <div className="mb-6 p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-[10px] leading-normal flex items-start gap-2.5">
              <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-white text-[11px] mb-0.5">Development Simulation Mode Active</span>
                Google Login will run via simulated modal. OTP verification codes will display directly inside the interface.
              </div>
            </div>
          )}
          {authMethod === 'main' && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-center text-white mb-6">Welcome to MoodMusic AI</h2>

              {/* Login option: Phone */}
              <button
                onClick={() => setAuthMethod('phone_otp')}
                disabled={loading}
                className="w-full py-3.5 px-6 flex items-center justify-center gap-3 text-sm font-bold rounded-full bg-emerald-500 hover:bg-emerald-400 text-black border-none select-none transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Smartphone size={18} className="stroke-[2.5px]" />
                Continue with Phone Number
              </button>

              {/* Login option: Google */}
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-3.5 px-6 flex items-center justify-center gap-3 text-sm font-bold rounded-full border border-white/20 hover:border-white/50 text-white bg-transparent hover:bg-white/5 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continue with Google
              </button>

              {/* Login option: Guest */}
              <button
                onClick={handleGuestLogin}
                disabled={loading}
                className="w-full py-3.5 px-6 flex items-center justify-center gap-3 text-sm font-bold rounded-full border border-white/20 hover:border-white/50 text-white bg-transparent hover:bg-white/5 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Sparkles size={18} className="stroke-[2.5px] text-pink-400 animate-pulse" />
                Continue as Guest
              </button>

              {/* Spacer divider */}
              <div className="relative my-8 text-center">
                <hr className="border-white/5" />
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#040209] px-3 text-[10px] text-slate-500 font-bold uppercase tracking-widest">OR</span>
              </div>

              {/* Login with username password trigger */}
              <button
                onClick={() => setAuthMethod('password')}
                className="w-full text-xs text-center text-slate-400 hover:text-white underline font-semibold transition-colors bg-transparent border-none cursor-pointer"
              >
                Continue with Username / Password
              </button>
            </div>
          )}

          {/* Phone Number Entry Card details */}
          {authMethod === 'phone_otp' && (
            <form onSubmit={handleSendPhoneOTP} className="space-y-4">
              <div>
                <button
                  type="button"
                  onClick={() => setAuthMethod('main')}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <h2 className="text-lg font-bold text-white mb-2">Enter phone number</h2>
                <p className="text-xs text-slate-400 mb-4">Verification code will be sent to confirm details.</p>
                
                <div className="flex gap-2">
                  <select
                    value={phoneCountryCode}
                    onChange={e => setPhoneCountryCode(e.target.value)}
                    className="bg-white/5 border border-white/10 rounded-xl text-sm text-slate-300 px-3 py-3 focus:border-pink-500 focus:outline-none cursor-pointer"
                  >
                    <option value="+91" className="bg-[#0c0817] text-white">+91 (IN)</option>
                    <option value="+1" className="bg-[#0c0817] text-white">+1 (US)</option>
                    <option value="+44" className="bg-[#0c0817] text-white">+44 (UK)</option>
                    <option value="+61" className="bg-[#0c0817] text-white">+61 (AU)</option>
                    <option value="+971" className="bg-[#0c0817] text-white">+971 (AE)</option>
                  </select>
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={e => setPhoneInput(e.target.value)}
                    className="input-field text-sm px-4 py-3 flex-1 rounded-xl"
                    placeholder="98765 43210"
                    required
                  />
                </div>
                {errors.phone && (
                  <p className="text-xs text-rose-500 mt-1.5 font-medium">{errors.phone}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 rounded-full mt-4 font-bold"
              >
                {loading ? <LoadingSpinner size="sm" /> : 'Continue'}
              </button>
            </form>
          )}

          {/* Email OTP Entry Card details */}
          {authMethod === 'email_otp' && (
            <form onSubmit={handleSendEmailOTP} className="space-y-4">
              <div>
                <button
                  type="button"
                  onClick={() => setAuthMethod('main')}
                  className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
                >
                  <ArrowLeft size={14} /> Back
                </button>
                <h2 className="text-lg font-bold text-white mb-2">Enter email address</h2>
                <p className="text-xs text-slate-400 mb-4">Verification code will be sent to confirm details.</p>

                <input
                  type="email"
                  value={emailInput}
                  onChange={e => setEmailInput(e.target.value)}
                  className="input-field text-sm px-4 py-3 w-full rounded-xl"
                  placeholder="you@email.com"
                  required
                />
                {errors.email && (
                  <p className="text-xs text-rose-500 mt-1.5 font-medium">{errors.email}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 rounded-full mt-4 font-bold"
              >
                {loading ? <LoadingSpinner size="sm" /> : 'Continue'}
              </button>
            </form>
          )}

          {/* Password Log in section details */}
          {authMethod === 'password' && (
            <form onSubmit={handleStandardSubmit} className="space-y-4">
              <button
                type="button"
                onClick={() => setAuthMethod('main')}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-white transition-colors mb-4 bg-transparent border-none cursor-pointer"
              >
                <ArrowLeft size={14} /> Back
              </button>
              <h2 className="text-lg font-bold text-white mb-2">Continue with password</h2>

              {/* Identifier */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Email or username</label>
                <input
                  type="text"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  className="input-field text-sm px-4 py-3 rounded-xl w-full"
                  placeholder="you@email.com or username"
                />
                {errors.identifier && (
                  <p className="text-xs text-rose-500 mt-1 font-medium">{errors.identifier}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="text-[10px] text-pink-400 hover:text-pink-300 font-semibold transition-colors bg-transparent border-none cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="input-field text-sm pl-4 pr-10 py-3 rounded-xl w-full"
                    placeholder="Password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(p => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-rose-500 mt-1 font-medium">{errors.password}</p>
                )}
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="remember"
                  checked={rememberMe}
                  onChange={e => setRememberMe(e.target.checked)}
                  className="rounded border-white/10 bg-white/5 accent-pink-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="remember" className="text-xs text-slate-400 cursor-pointer select-none font-medium">
                  Remember Me
                </label>
              </div>

              {errors.form && (
                <p className="text-xs text-rose-500 text-center font-medium">{errors.form}</p>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] rounded-full font-bold">
                {loading ? <LoadingSpinner size="sm" /> : 'Log In'}
              </button>
            </form>
          )}

          {/* Footer Signup Option */}
          {authMethod === 'main' && (
            <p className="text-center text-xs text-slate-400 mt-6">
              New to MoodMusic AI?{' '}
              <Link to="/register" className="text-pink-400 hover:text-pink-300 font-semibold transition-colors">Sign Up</Link>
            </p>
          )}

          {authMethod !== 'main' && (
            <p className="text-center text-xs text-slate-400 mt-6">
              Want to use other methods?{' '}
              <button onClick={() => setAuthMethod('main')} className="text-pink-400 hover:text-pink-300 font-semibold transition-colors underline bg-transparent border-none p-0 cursor-pointer">Menu options</button>
            </p>
          )}

          {/* Server Connection Bar */}
          <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-between text-[10px] text-slate-500">
            <div className="flex items-center gap-1.5 truncate max-w-[200px]" title={currentBackendUrl}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
              <span className="truncate text-slate-400">{currentBackendUrl.replace('http://', '')}</span>
            </div>
            <button
              type="button"
              onClick={() => { setCustomServerInput(currentBackendUrl); setShowServerModal(true); }}
              className="text-pink-400 hover:text-pink-300 font-semibold flex items-center gap-1 bg-transparent border-none cursor-pointer p-0 shrink-0 ml-2"
            >
              <SettingsIcon size={11} /> Server
            </button>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-sm p-6 border border-pink-500/20 relative">
            <h3 className="text-lg font-bold text-white mb-2">Reset Password</h3>
            <p className="text-xs text-slate-400 mb-4">Enter your registered email below to receive a secure password reset link.</p>

            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Email Address</label>
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  className="input-field text-sm px-4 py-3"
                  placeholder="you@email.com"
                  required
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => { setShowForgot(false); setForgotEmail(''); }}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="btn-primary flex-1 py-2 text-xs flex items-center justify-center"
                >
                  {forgotLoading ? <LoadingSpinner size="sm" /> : 'Send Link'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mock Google Login Modal */}
      {showMockGoogle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-sm p-6 border border-pink-500/20 relative">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-pulse"></span>
              Google Login Simulation (Dev Mode)
            </h3>
            <p className="text-xs text-slate-400 mb-4">VITE_GOOGLE_CLIENT_ID is not configured. Enter details to simulate OAuth authentication:</p>

            <form onSubmit={handleMockGoogleSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Full Name</label>
                <input
                  type="text"
                  value={mockGoogleName}
                  onChange={e => setMockGoogleName(e.target.value)}
                  className="input-field text-sm px-4 py-3"
                  placeholder="John Doe"
                  required
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 block">Email Address</label>
                <input
                  type="email"
                  value={mockGoogleEmail}
                  onChange={e => setMockGoogleEmail(e.target.value)}
                  className="input-field text-sm px-4 py-3"
                  placeholder="john@example.com"
                  required
                />
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => { setShowMockGoogle(false); }}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex-1 py-2 text-xs flex items-center justify-center"
                >
                  {loading ? <LoadingSpinner size="sm" /> : 'Simulate Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Server Settings Modal */}
      {showServerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-sm p-6 border border-pink-500/20 relative">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Server size={18} className="text-pink-400" />
              Server Connection
            </h3>
            <p className="text-xs text-slate-400 mb-4">Choose how your phone connects to the backend server:</p>

            <div className="space-y-2.5 mb-4">
              <button
                type="button"
                onClick={() => {
                  const url = 'http://localhost:5001/api';
                  setCustomServerInput(url);
                  const updated = setCustomBackendUrl(url);
                  setCurrentBackendUrl(updated);
                  toast.success('Switched to USB Cable Mode (localhost:5001)');
                  setShowServerModal(false);
                }}
                className="w-full p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <Cable size={18} className="text-emerald-400 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-emerald-300 block">🔌 USB Cable Mode (Recommended)</span>
                  <span className="text-[10px] text-slate-400 font-mono">http://localhost:5001/api</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const url = 'http://172.23.24.6:5001/api';
                  setCustomServerInput(url);
                  const updated = setCustomBackendUrl(url);
                  setCurrentBackendUrl(updated);
                  toast.success('Switched to Wi-Fi Mode (172.23.24.6:5001)');
                  setShowServerModal(false);
                }}
                className="w-full p-3 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 flex items-center gap-3 text-left transition-colors cursor-pointer"
              >
                <Wifi size={18} className="text-pink-400 shrink-0" />
                <div>
                  <span className="text-xs font-bold text-white block">📶 Wi-Fi LAN Mode</span>
                  <span className="text-[10px] text-slate-400 font-mono">http://172.23.24.6:5001/api</span>
                </div>
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (customServerInput.trim()) {
                const updated = setCustomBackendUrl(customServerInput);
                setCurrentBackendUrl(updated);
                toast.success(`Server URL updated to: ${updated}`);
                setShowServerModal(false);
              }
            }} className="space-y-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Custom Server URL</label>
                <input
                  type="text"
                  value={customServerInput}
                  onChange={e => setCustomServerInput(e.target.value)}
                  className="input-field text-xs px-3 py-2.5 font-mono w-full"
                  placeholder="http://192.168.1.50:5001/api"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowServerModal(false)}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1 py-2 text-xs font-bold"
                >
                  Save URL
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
