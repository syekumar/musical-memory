import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Music, Lock, Eye, EyeOff, Check, X } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

export default function ResetPassword() {
  const { token } = useParams()
  const navigate = useNavigate()
  const { resetPassword } = useAuth()
  const { toast } = useToast()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [loading, setLoading] = useState(false)

  const [checks, setChecks] = useState({
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false
  })
  const [strength, setStrength] = useState({ label: 'Very Weak', color: 'bg-red-500', text: 'text-red-400', score: 0 })

  useEffect(() => {
    const length = password.length >= 8
    const upper = /[A-Z]/.test(password)
    const lower = /[a-z]/.test(password)
    const number = /\d/.test(password)
    const special = /[!@#$%^&*(),.?":{}|<>]/.test(password)

    setChecks({ length, upper, lower, number, special })

    let score = 0
    if (password.length > 0) {
      if (length) score++
      if (upper) score++
      if (lower) score++
      if (number) score++
      if (special) score++
      if (password.length >= 12) score = Math.min(score + 1, 5)
    }

    const strengthLevels = [
      { label: 'Very Weak', color: 'bg-red-500', text: 'text-red-400' },
      { label: 'Weak', color: 'bg-orange-500', text: 'text-orange-400' },
      { label: 'Medium', color: 'bg-yellow-500', text: 'text-yellow-400' },
      { label: 'Strong', color: 'bg-green-400', text: 'text-green-400' },
      { label: 'Very Strong', color: 'bg-emerald-500', text: 'text-emerald-400' }
    ]

    const levelIdx = Math.max(0, Math.min(score - 1, 4))
    setStrength({
      score,
      label: password.length === 0 ? 'None' : strengthLevels[levelIdx].label,
      color: password.length === 0 ? 'bg-slate-700' : strengthLevels[levelIdx].color,
      text: password.length === 0 ? 'text-slate-500' : strengthLevels[levelIdx].text
    })
  }, [password])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (password !== confirm) {
      toast.error('Passwords do not match')
      return
    }

    if (strength.score < 3) {
      toast.error('Password is too weak. Please satisfy more requirements.')
      return
    }

    setLoading(true)
    try {
      await resetPassword(token, password)
      toast.success('Password updated successfully! Redirecting to login...')
      setTimeout(() => {
        navigate('/login')
      }, 2000)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password reset failed. The link may have expired.')
    } finally {
      setLoading(false)
    }
  }

  const RequirementRow = ({ satisfied, label }) => (
    <div className="flex items-center gap-1.5 text-xs">
      {satisfied ? (
        <Check size={12} className="text-emerald-400 stroke-[3px]" />
      ) : (
        <X size={12} className="text-rose-500 stroke-[3px]" />
      )}
      <span className={satisfied ? 'text-emerald-400/90 font-medium' : 'text-slate-500'}>{label}</span>
    </div>
  )

  const isPasswordMatch = confirm.length > 0 && password === confirm
  const isPasswordMismatch = confirm.length > 0 && password !== confirm

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
      <div className="w-full max-w-sm animate-fadeInUp">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
            <Music size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold glow-text">Reset Password</h1>
          <p className="text-slate-500 text-xs mt-1">Choose a secure new password for your account</p>
        </div>

        <div className="glass-card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Password */}
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">New Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="input-field pr-10 text-sm"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {password.length > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                  <span className="text-[10px] font-semibold text-slate-400 block mb-1">PASSWORD REQUIREMENTS:</span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                    <RequirementRow satisfied={checks.length} label="8+ Characters" />
                    <RequirementRow satisfied={checks.upper} label="Uppercase (A-Z)" />
                    <RequirementRow satisfied={checks.lower} label="Lowercase (a-z)" />
                    <RequirementRow satisfied={checks.number} label="Number (0-9)" />
                    <RequirementRow satisfied={checks.special} label="Special Char" />
                  </div>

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
                  value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  className="input-field pr-10 text-sm"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(p => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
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

            <button
              type="submit"
              disabled={loading || isPasswordMismatch}
              className="btn-primary w-full py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
            >
              {loading ? <LoadingSpinner size="sm" /> : 'Update Password'}
            </button>
          </form>

          <p className="text-center text-xs text-slate-400 mt-6">
            <Link to="/login" className="text-pink-400 hover:text-pink-300 font-semibold">Back to Login</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
