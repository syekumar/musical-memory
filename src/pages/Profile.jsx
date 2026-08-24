import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useTranslation } from 'react-i18next'
import api from '../services/api'
import { User, Mail, Save, Trash2, Heart, Music, Globe, Eye, Image } from 'lucide-react'

const AVAILABLE_LANGUAGES = ['English', 'Tamil', 'Hindi', 'Telugu', 'Kannada', 'Malayalam', 'Punjabi']
const AVAILABLE_GENRES = ['Pop', 'Rock', 'Melody', 'Classical', 'Hip-Hop', 'Sad', 'Happy', 'Workout', 'Devotional', 'Romantic']
const AVAILABLE_ARTISTS = ['Acoustic Guru', 'Lofi Dreamer', 'Synthwave Engine', 'Brass Collective', 'Zen Master', 'Symphony Project', 'Vocal Muse', 'The Beatmakers']

export default function Profile() {
  const { t } = useTranslation()
  const { user, setUser, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    profilePicture: user?.profilePicture || '',
    preferredLanguages: user?.preferredLanguages || [],
    favoriteGenres: user?.favoriteGenres || [],
    favoriteArtists: user?.favoriteArtists || [],
    listeningPreferences: user?.listeningPreferences || []
  })

  const [saving, setSaving] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')

  const handleCheckboxToggle = (field, value) => {
    setForm(prev => {
      const arr = prev[field]
      const exists = arr.includes(value)
      return {
        ...prev,
        [field]: exists ? arr.filter(v => v !== value) : [...arr, value]
      }
    })
  }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const res = await api.put('/users/profile', form)
      setUser(res.data.user)
      localStorage.setItem('mood_user', JSON.stringify(res.data.user))
      toast.success('Profile details saved successfully!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile changes')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.toLowerCase() !== 'delete') {
      toast.error('Please type DELETE to confirm')
      return
    }

    try {
      await api.delete('/users/profile')
      toast.success('Your account was deleted successfully.')
      logout()
      navigate('/login')
    } catch (err) {
      toast.error('Failed to delete account. Try again later.')
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-4xl pb-32 overflow-y-auto">
        
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight glow-text flex items-center gap-2">
              <User size={28} className="text-pink-400" /> User Profile
            </h1>
            <p className="text-slate-400 text-sm mt-1">Manage your personalized music preferences and profile settings</p>
          </div>
        </div>

        {/* Profile Card Header */}
        <GlassCard className="mb-6 flex items-center gap-5 bg-gradient-to-r from-pink-500/10 to-purple-500/10 border-pink-500/15">
          {form.profilePicture ? (
            <img
              src={form.profilePicture}
              alt="Avatar"
              className="w-20 h-20 rounded-2xl object-cover border-2 border-pink-500 shadow-lg"
              onError={(e) => {
                e.target.src = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&h=100&fit=crop'
              }}
            />
          ) : (
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-3xl font-black text-white shadow-lg">
              {user?.name?.[0]?.toUpperCase()}
            </div>
          )}
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{user?.email}</p>
            <p className="text-[10px] bg-pink-500/10 text-pink-400 border border-pink-500/20 font-bold px-2 py-0.5 rounded-full inline-block mt-1.5 uppercase">
              {user?.role || 'standard user'}
            </p>
          </div>
        </GlassCard>

        {/* Edit Form */}
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Identity Info */}
            <GlassCard space-y-4 className="space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-2">
                <User size={16} className="text-pink-400" /> Account Identifiers
              </h3>
              
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="Your Name"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={form.email}
                  disabled
                  className="input-field text-sm opacity-50 cursor-not-allowed"
                  placeholder="your@email.com"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Profile Avatar URL</label>
                <div className="relative">
                  <Image size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="url"
                    value={form.profilePicture}
                    onChange={e => setForm(p => ({ ...p, profilePicture: e.target.value }))}
                    className="input-field pl-10 text-xs"
                    placeholder="https://images.unsplash.com/... (Image URL)"
                  />
                </div>
              </div>
            </GlassCard>

            {/* Preferred Languages */}
            <GlassCard>
              <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <Globe size={16} className="text-purple-400" /> Catalog Languages
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {AVAILABLE_LANGUAGES.map(lang => {
                  const checked = form.preferredLanguages.includes(lang)
                  return (
                    <button
                      type="button"
                      key={lang}
                      onClick={() => handleCheckboxToggle('preferredLanguages', lang)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all text-center ${
                        checked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                      }`}
                    >
                      {lang}
                    </button>
                  )
                })}
              </div>
            </GlassCard>

          </div>

          {/* Favorite Genres */}
          <GlassCard>
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <Heart size={16} className="text-rose-400" /> Favorite Music Genres
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              {AVAILABLE_GENRES.map(genre => {
                const checked = form.favoriteGenres.includes(genre)
                return (
                  <button
                    type="button"
                    key={genre}
                    onClick={() => handleCheckboxToggle('favoriteGenres', genre)}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border text-center transition-all ${
                      checked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                    }`}
                  >
                    {genre}
                  </button>
                )
              })}
            </div>
          </GlassCard>

          {/* Favorite Artists */}
          <GlassCard>
            <h3 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
              <Music size={16} className="text-pink-400" /> Favorite Seeding Artists
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {AVAILABLE_ARTISTS.map(artist => {
                const checked = form.favoriteArtists.includes(artist)
                return (
                  <button
                    type="button"
                    key={artist}
                    onClick={() => handleCheckboxToggle('favoriteArtists', artist)}
                    className={`py-2 px-3 rounded-xl text-[11px] font-bold border text-center transition-all ${
                      checked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                    }`}
                  >
                    {artist}
                  </button>
                )
              })}
            </div>
          </GlassCard>

          {/* Save & Danger Zone Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-white/5">
            <button
              type="submit"
              disabled={saving}
              className="btn-primary flex-1 py-3.5 flex items-center justify-center gap-2 font-black uppercase tracking-wider text-xs rounded-2xl"
            >
              {saving ? <LoadingSpinner size="sm" /> : <Save size={16} />}
              Save All Profile Details
            </button>

            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="px-6 py-3.5 bg-red-950/20 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 transition-all font-bold text-xs rounded-2xl flex items-center justify-center gap-1.5"
            >
              <Trash2 size={16} />
              Delete Account
            </button>
          </div>
        </form>

        {/* Delete Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div className="bg-[#120a21] border border-rose-500/30 rounded-3xl p-6 w-full max-w-sm shadow-2xl">
              <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-1.5 text-rose-500">
                <Trash2 size={20} /> Permanent Account Deletion
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed mb-4">
                This action is irreversible. All playlists, favorites, mood logs, and history records will be deleted forever.
              </p>
              
              <div className="mb-4">
                <label className="text-[10px] font-bold text-slate-400 block mb-1">Type "DELETE" to confirm:</label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={e => setDeleteConfirmText(e.target.value)}
                  className="input-field border-rose-500/35 uppercase text-center"
                  placeholder="DELETE"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteModal(false)}
                  className="btn-secondary flex-1 py-2 text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteAccount}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-xs flex-1 transition-all"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  )
}
