import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useTranslation } from 'react-i18next'
import { LANGUAGE_MAP } from '../i18n'
import LanguageSelector, { SUPPORTED_LANGUAGES } from '../components/LanguageSelector'
import api from '../services/api'
import { Settings as SettingsIcon, Volume2, Shield, Eye, Save, Moon, Sun, Bell, Globe, User } from 'lucide-react'

export default function Settings() {
  const { t, i18n } = useTranslation()
  const { user, setUser } = useAuth()
  const { toast } = useToast()

  // App Preferences
  const [pref, setPref] = useState({
    hifi: true,
    crossfade: false,
    autoScan: true,
    weatherSync: true,
    theme: 'dark',
    language: 'English',
    notifications: true
  })

  // User Profile Form
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    username: user?.username || '',
    phone: user?.phone || '',
    currentPassword: '',
    newPassword: ''
  })
  const [profileSaving, setProfileSaving] = useState(false)

  // Sync state from localStorage on mount
  useEffect(() => {
    const savedTheme = localStorage.getItem('mood_theme') || 'dark'
    const savedLang = localStorage.getItem('mood_language') || 'English'
    const savedNotifs = localStorage.getItem('mood_notifications') !== 'false'
    const savedHifi = localStorage.getItem('mood_hifi') !== 'false'
    const savedCrossfade = localStorage.getItem('mood_crossfade') === 'true'
    const savedAutoScan = localStorage.getItem('mood_autoscan') !== 'false'
    const savedWeather = localStorage.getItem('mood_weathersync') !== 'false'

    setPref({
      theme: savedTheme,
      language: savedLang,
      notifications: savedNotifs,
      hifi: savedHifi,
      crossfade: savedCrossfade,
      autoScan: savedAutoScan,
      weatherSync: savedWeather
    })

    // Apply theme
    if (savedTheme === 'light') {
      document.documentElement.classList.add('light')
    } else {
      document.documentElement.classList.remove('light')
    }
  }, [])

  // Toggle helpers
  const togglePref = (k) => {
    const newVal = !pref[k]
    setPref(p => ({ ...p, [k]: newVal }))
    localStorage.setItem(`mood_${k.toLowerCase()}`, newVal.toString())
  }

  // Handle Theme Switcher
  const handleThemeChange = (themeName) => {
    setPref(p => ({ ...p, theme: themeName }))
    localStorage.setItem('mood_theme', themeName)
    if (themeName === 'light') {
      document.documentElement.classList.add('light')
      toast.info('Light theme enabled ☀️')
    } else {
      document.documentElement.classList.remove('light')
      toast.info('Dark theme enabled 🌙')
    }
  }

  // Handle Language selection
  const handleLanguageChange = (e) => {
    const lang = e.target.value
    setPref(p => ({ ...p, language: lang }))
    localStorage.setItem('mood_language', lang)
    const code = LANGUAGE_MAP[lang] || 'en'
    i18n.changeLanguage(code)
    toast.success(`Language set to ${lang}`)
  }

  // Save profile changes
  const handleProfileSubmit = async (e) => {
    e.preventDefault()
    if (!profileForm.name.trim() || !profileForm.email.trim() || !profileForm.username.trim()) {
      toast.error('Name, Email, and Username are required fields')
      return
    }

    setProfileSaving(true)
    try {
      const res = await api.put('/users/profile', profileForm)
      toast.success('Profile details saved successfully!')
      // Refresh Auth Context user details
      if (res.data.user) {
        localStorage.setItem('mood_user', JSON.stringify(res.data.user))
        // Trigger page refresh to sync context or let it reload
        window.location.reload()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile information')
    } finally {
      setProfileSaving(false)
    }
  }

  const Toggle = ({ k }) => (
    <button
      onClick={() => togglePref(k)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-300 ${pref[k] ? 'bg-pink-500' : 'bg-slate-700'}`}
    >
      <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${pref[k] ? 'translate-x-5' : ''}`} />
    </button>
  )

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col md:flex-row gap-6 overflow-y-auto">
        
        {/* Left column: Preferences */}
        <div className="flex-1 max-w-xl space-y-6">
          <div className="mb-2">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <SettingsIcon size={24} className="text-pink-400" /> {t('settings.title', 'System Settings')}
            </h1>
            <p className="text-slate-400 text-sm mt-1">{t('settings.subtitle', 'Configure theme, audio preferences, and language controls')}</p>
          </div>

          {/* Theme Selector */}
          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              {pref.theme === 'dark' ? <Moon size={16} className="text-purple-400" /> : <Sun size={16} className="text-amber-400" />}
              {t('settings.appearance', 'Appearance Theme')}
            </h3>
            <div className="flex gap-4">
              <button
                onClick={() => handleThemeChange('dark')}
                className={`flex-1 py-3 border rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                  pref.theme === 'dark' ? 'border-pink-500 bg-pink-500/10 text-pink-400' : 'border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Moon size={16} /> {t('settings.darkMode', 'Dark Mode')}
              </button>
              <button
                onClick={() => handleThemeChange('light')}
                className={`flex-1 py-3 border rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-all ${
                  pref.theme === 'light' ? 'border-pink-500 bg-pink-500/10 text-pink-400' : 'border-white/5 text-slate-400 hover:text-white'
                }`}
              >
                <Sun size={16} /> {t('settings.lightMode', 'Light Mode')}
              </button>
            </div>
          </GlassCard>

          {/* Audio Settings */}
          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <Volume2 size={16} className="text-pink-400" /> {t('settings.audioSettings', 'Audio Stream Settings')}
            </h3>
            {[
              { k: 'hifi', label: t('settings.hifiStreaming', 'High Fidelity Streaming'), desc: t('settings.hifiDesc', 'Enable lossless audio loops (uses more bandwidth)') },
              { k: 'crossfade', label: t('settings.crossfade', 'Crossfade tracks'), desc: t('settings.crossfadeDesc', 'Smooth transition between songs') },
            ].map(({ k, label, desc }) => (
              <div key={k} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                <div>
                  <span className="text-sm text-white block">{label}</span>
                  <span className="text-xs text-slate-500 block mt-0.5">{desc}</span>
                </div>
                <Toggle k={k} />
              </div>
            ))}
          </GlassCard>

          {/* Biometrics & Preferences */}
          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <Shield size={16} className="text-pink-400" /> {t('settings.biometrics', 'Biometrics & Notifications')}
            </h3>
            <div className="flex justify-between items-center py-2.5 border-b border-white/5">
              <div>
                <span className="text-sm text-white block">{t('settings.autoScan', 'Auto face scan')}</span>
                <span className="text-xs text-slate-500 block mt-0.5">{t('settings.autoScanDesc', 'Scan mood automatically on startup')}</span>
              </div>
              <Toggle k="autoScan" />
            </div>
            <div className="flex justify-between items-center py-2.5 border-b border-white/5">
              <div>
                <span className="text-sm text-white block">{t('settings.weatherSync', 'Weather matching')}</span>
                <span className="text-xs text-slate-500 block mt-0.5">{t('settings.weatherDesc', 'Sync local weather dynamically')}</span>
              </div>
              <Toggle k="weatherSync" />
            </div>
            <div className="flex justify-between items-center py-2.5">
              <div>
                <span className="text-sm text-white block">{t('settings.notifications', 'Push Notifications')}</span>
                <span className="text-xs text-slate-500 block mt-0.5">{t('settings.notifsDesc', 'Get recommendations alerts')}</span>
              </div>
              <Toggle k="notifications" />
            </div>
          </GlassCard>

          {/* Language preference */}
          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
              <Globe size={16} className="text-pink-400" /> {t('settings.uiLanguage', 'Application UI Language')}
            </h3>
            <p className="text-xs text-slate-400 mb-4">{t('settings.uiLanguageDesc', 'Choose your preferred interface language')}:</p>
            <LanguageSelector />
          </GlassCard>
        </div>

        {/* Right column: Edit Profile & Password details */}
        <div className="flex-1 max-w-xl space-y-6">
          <div className="mb-2">
            <h2 className="text-2xl font-bold text-white flex items-center gap-2">
              <User size={24} className="text-purple-400" /> Profile Editor
            </h2>
            <p className="text-slate-400 text-sm mt-1">Manage user account identifiers and change security credentials</p>
          </div>

          <GlassCard>
            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={profileForm.name}
                  onChange={e => setProfileForm(p => ({ ...p, name: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="Your Name"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">Username</label>
                  <input
                    type="text"
                    value={profileForm.username}
                    onChange={e => setProfileForm(p => ({ ...p, username: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="username"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1.5">Phone Number</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={e => setProfileForm(p => ({ ...p, phone: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="9876543210"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-400 block mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={e => setProfileForm(p => ({ ...p, email: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="you@email.com"
                  required
                />
              </div>

              <div className="pt-2.5 border-t border-white/5 space-y-4">
                <span className="text-xs font-bold text-slate-400 block">CHANGE PASSWORD</span>
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-1">Current Password</label>
                  <input
                    type="password"
                    value={profileForm.currentPassword}
                    onChange={e => setProfileForm(p => ({ ...p, currentPassword: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="••••••••"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-semibold text-slate-400 block mb-1">New Password</label>
                  <input
                    type="password"
                    value={profileForm.newPassword}
                    onChange={e => setProfileForm(p => ({ ...p, newPassword: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={profileSaving}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 font-bold mt-4"
              >
                {profileSaving ? <LoadingSpinner size="sm" /> : <Save size={16} />}
                Save Account Profile
              </button>
            </form>
          </GlassCard>
        </div>

      </main>
    </div>
  )
}
