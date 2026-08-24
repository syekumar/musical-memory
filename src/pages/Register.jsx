import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Music, Eye, EyeOff, Check, X, Smartphone, Sparkles, ShieldAlert } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Register() {
  const navigate = useNavigate()
  const { toast } = useToast()
  
  const { register, loginWithGoogle, loginAsGuest } = useAuth()

  // State management
  const [form, setForm] = useState({
    name: '',
    email: '',
    username: '',
    phone: '',
    password: '',
    confirm: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  // Simulation Google states
  const [showMockGoogle, setShowMockGoogle] = useState(false)
  const [mockGoogleEmail, setMockGoogleEmail] = useState('demo_google@moodmusic.com')
  const [mockGoogleName, setMockGoogleName] = useState('Demo Google User')

  const isGoogleConfigured = import.meta.env.VITE_GOOGLE_CLIENT_ID && 
    import.meta.env.VITE_GOOGLE_CLIENT_ID !== 'YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com' &&
    import.meta.env.VITE_GOOGLE_CLIENT_ID.trim() !== ''

  const handleChange = (field, val) => {
    setForm(prev => ({ ...prev, [field]: val }))
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }))
    }
  }

  // Password requirements checks
  const checks = {
    length: form.password.length >= 8,
    upper: /[A-Z]/.test(form.password),
    lower: /[a-z]/.test(form.password),
    number: /[0-9]/.test(form.password),
    special: /[^A-Za-z0-9]/.test(form.password)
  }

  // Calculate password strength score
  const getStrength = () => {
    const passed = Object.values(checks).filter(Boolean).length
    if (passed === 0) return { score: 0, label: 'Very Weak', color: 'bg-rose-500/20', text: 'text-rose-500/40' }
    if (passed <= 2) return { score: passed, label: 'Weak', color: 'bg-rose-500', text: 'text-rose-500' }
    if (passed <= 4) return { score: passed, label: 'Medium', color: 'bg-amber-500', text: 'text-amber-500' }
    return { score: 5, label: 'Strong Vibe', color: 'bg-emerald-500', text: 'text-emerald-400' }
  }

  const strength = getStrength()

  const isPasswordMatch = form.confirm.length > 0 && form.password === form.confirm
  const isPasswordMismatch = form.confirm.length > 0 && form.password !== form.confirm

  // Submit sign up form
  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrors({})

    // Front-end validations
    if (!form.name.trim()) return setErrors({ name: 'Full name is required' })
    if (!form.username.trim()) return setErrors({ username: 'Username is required' })
    if (!form.email.trim()) return setErrors({ email: 'Email address is required' })
    
    const passedCheckCount = Object.values(checks).filter(Boolean).length
    if (passedCheckCount < 4) {
      toast.error('Please meet at least 4 password requirements')
      return
    }

    if (form.confirm !== form.password) {
      setErrors({ confirm: 'Passwords do not match' })
      return
    }

    setLoading(true)
    try {
      const u = await register(
        form.name.trim(),
        form.email.trim().toLowerCase(),
        form.username.trim().toLowerCase(),
        form.phone.trim() || undefined,
        form.password
      )
      toast.success('Registration successful!')
      if (u.role === 'admin') navigate('/admin')
      else navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
      setErrors({ form: err.response?.data?.message || 'Sign up failed' })
    } finally {
      setLoading(false)
    }
  }

  // Google OAuth triggered sign up
  const handleGoogleRegister = () => {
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
              toast.success('Google Registration Successful!')
              if (resData.requiresVerification) {
                // Transfer to verify secondary route
                navigate('/login', { state: { googleVerify: resData } })
              } else {
                if (resData.role === 'admin') navigate('/admin')
                else navigate('/dashboard')
              }
            } catch (err) {
              toast.error(err.response?.data?.message || 'Google registration failed')
            } finally {
              setLoading(false)
            }
          } else {
            setLoading(false)
            toast.error('Google register cancelled')
          }
        },
        error_callback: () => {
          setLoading(false)
          toast.error("Google auth error")
        }
      })
      client.requestAccessToken({ prompt: 'select_account' })
    } catch (err) {
      setLoading(false)
      toast.error("Google authentication unavailable")
    }
  }

  // Simulated Google sign up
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
      toast.success('Simulated Google Sign Up Successful! (Dev Mode)')
      if (resData.requiresVerification) {
        // Redirection with secondary verification state
        navigate('/login', { state: { googleVerify: resData } })
      } else {
        if (resData.role === 'admin') navigate('/admin')
        else navigate('/dashboard')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Simulated Google Sign Up failed')
    } finally {
      setLoading(false)
    }
  }

  // Guest sign up bypass
  const handleGuestSignUp = () => {
    setLoading(true)
    try {
      const u = loginAsGuest()
      toast.success('Logged in as Guest!')
      if (u.role === 'admin') navigate('/admin')
      else navigate('/dashboard')
    } catch (err) {
      toast.error('Failed to start guest session')
    } finally {
      setLoading(false)
    }
  }

  const RequirementRow = ({ satisfied, label }) => (
    <div className="flex items-center gap-1.5 text-[10px]">
      {satisfied ? (
        <Check size={12} className="text-emerald-400 stroke-[3px]" />
      ) : (
        <X size={12} className="text-rose-500 stroke-[3px]" />
      )}
      <span className={satisfied ? 'text-emerald-400/90 font-medium' : 'text-slate-500'}>{label}</span>
    </div>
  )

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
      <div className="w-full max-w-sm animate-fadeInUp">
        {/* Header branding */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
            <Music size={24} className="text-white" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white glow-text">Start Listening</h1>
          <p className="text-slate-500 text-xs mt-2">Create your personalized music profile</p>
        </div>

        {/* Card Wrapper */}
        <div className="glass-card p-6">
          {!isGoogleConfigured && (
            <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/20 text-amber-300 rounded-xl text-[10px] leading-normal flex items-start gap-2.5">
              <ShieldAlert size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block text-white text-[11px] mb-0.5">Development Simulation Mode Active</span>
                Google Login will run via simulated modal. OTP verification codes will display directly inside the interface.
              </div>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Full Name</label>
              <input
                type="text"
                value={form.name}
                onChange={e => handleChange('name', e.target.value)}
                className="input-field text-sm px-4 py-3 rounded-xl w-full"
                placeholder="Full Name"
                required
              />
            </div>

            {/* Username */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Username</label>
              <input
                type="text"
                value={form.username}
                onChange={e => handleChange('username', e.target.value)}
                className="input-field text-sm px-4 py-3 rounded-xl w-full"
                placeholder="username_123"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => handleChange('email', e.target.value)}
                className="input-field text-sm px-4 py-3 rounded-xl w-full"
                placeholder="you@email.com"
                required
              />
            </div>

            {/* Phone */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Phone Number (Optional)</label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => handleChange('phone', e.target.value)}
                className="input-field text-sm px-4 py-3 rounded-xl w-full"
                placeholder="+919876543210"
              />
            </div>

            {/* Password */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => handleChange('password', e.target.value)}
                  className="input-field text-sm pl-4 pr-10 py-3 rounded-xl w-full"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {/* Password Requirements indication panel */}
              {form.password.length > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-400 block mb-1">PASSWORD REQUIREMENTS:</span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    <RequirementRow satisfied={checks.length} label="8+ Characters" />
                    <RequirementRow satisfied={checks.upper} label="Uppercase (A-Z)" />
                    <RequirementRow satisfied={checks.lower} label="Lowercase (a-z)" />
                    <RequirementRow satisfied={checks.number} label="Number (0-9)" />
                    <RequirementRow satisfied={checks.special} label="Special Char" />
                  </div>

                  {/* Password Strength Meter */}
                  <div className="mt-3 pt-2.5 border-t border-white/5">
                    <div className="flex justify-between items-center text-xs mb-1">
                      <span className="text-slate-500 font-semibold">Strength:</span>
                      <span className={`${strength.text} font-bold`}>{strength.label}</span>
                    </div>
                    <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden flex gap-0.5">
                      {[1, 2, 3, 4, 5].map(step => (
                        <div
                          key={step}
                          className={`h-full flex-1 transition-all duration-300 ${
                            step <= strength.score ? strength.color : 'bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Confirm Password</label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={form.confirm}
                  onChange={e => handleChange('confirm', e.target.value)}
                  className="input-field text-sm pl-4 pr-10 py-3 rounded-xl w-full"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {isPasswordMismatch && (
                <p className="text-xs text-rose-500 font-medium mt-1.5 flex items-center gap-1">
                  <X size={12} className="stroke-[3px]" /> Passwords do not match.
                </p>
              )}
              {isPasswordMatch && (
                <p className="text-xs text-emerald-400 font-medium mt-1.5 flex items-center gap-1">
                  <Check size={12} className="stroke-[3px]" /> Passwords match!
                </p>
              )}
            </div>

            {errors.form && (
              <p className="text-xs text-rose-500 text-center font-medium">{errors.form}</p>
            )}

            <button
              type="submit"
              disabled={loading || isPasswordMismatch}
              className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-4 rounded-full font-bold"
            >
              {loading ? <LoadingSpinner size="sm" /> : 'Create Account'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6 text-center">
            <hr className="border-white/5" />
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#040209] px-3 text-[10px] text-slate-500 font-bold uppercase tracking-widest">OR</span>
          </div>

          <div className="space-y-3">
            {/* Google Signup */}
            <button
              onClick={handleGoogleRegister}
              disabled={loading}
              className="w-full py-3 px-6 flex items-center justify-center gap-3 text-xs font-bold rounded-full border border-white/20 hover:border-white/50 text-white bg-transparent hover:bg-white/5 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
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
              Sign Up with Google
            </button>

            {/* Guest Entry */}
            <button
              onClick={handleGuestSignUp}
              disabled={loading}
              className="w-full py-3 px-6 flex items-center justify-center gap-3 text-xs font-bold rounded-full border border-white/20 hover:border-white/50 text-white bg-transparent hover:bg-white/5 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
            >
              <Sparkles size={16} className="text-pink-400 animate-pulse" />
              Continue as Guest
            </button>
          </div>

          <p className="text-center text-xs text-slate-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-pink-400 hover:text-pink-300 font-semibold transition-colors">Login</Link>
          </p>
        </div>
      </div>

      {/* Mock Google Signup Modal */}
      {showMockGoogle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-sm p-6 border border-pink-500/20 relative">
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500 animate-pulse"></span>
              Google Registration Simulation (Dev Mode)
            </h3>
            <p className="text-xs text-slate-400 mb-4">VITE_GOOGLE_CLIENT_ID is not configured. Enter details to simulate Google signup:</p>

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
                  {loading ? <LoadingSpinner size="sm" /> : 'Simulate Sign Up'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
