import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { Music, Lock, Mail } from 'lucide-react'
import LoadingSpinner from '../components/LoadingSpinner'

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(form.email, form.password)
      toast.success('Logged in successfully!')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-20 bg-[#040209]">
      <div className="w-full max-w-sm animate-fadeInUp">
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_20px_rgba(225,0,255,0.2)]">
            <Music size={24} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold glow-text">Welcome Back</h1>
          <p className="text-slate-500 text-xs mt-1">Sign in to your MoodMusic AI player</p>
        </div>

        <div className="glass-card p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 block">Email</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="input-field pl-10 text-sm" placeholder="you@email.com" required />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1 block">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input type="password" value={form.password} onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  className="input-field pl-10 text-sm" placeholder="••••••••" required />
              </div>
            </div>

            <div className="text-xs text-slate-500 bg-purple-950/10 rounded-xl p-3 border border-purple-500/10">
              <strong className="text-slate-300">Demo User:</strong> user@moodmusic.com / password123
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 flex items-center justify-center gap-2">
              {loading ? <LoadingSpinner size="sm" /> : 'Login'}
            </button>
          </form>
          <p className="text-center text-xs text-slate-400 mt-6">
            New user?{' '}
            <Link to="/register" className="text-pink-400 hover:text-pink-300 font-semibold">Sign Up</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
