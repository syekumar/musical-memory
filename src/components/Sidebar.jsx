import { useState } from 'react'
import AuthBlockerModal from './AuthBlockerModal'
import LanguageSelector from './LanguageSelector'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { useTranslation } from 'react-i18next'
import {
  Music, Camera, Disc, Heart, BarChart2, User, Settings, LogOut, Menu, X, Home, Shield
} from 'lucide-react'

export default function Sidebar() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [showAuthBlocker, setShowAuthBlocker] = useState(false)

  const navItems = [
    { label: t('nav.home', 'Home'), path: '/dashboard', icon: Home },
    { label: t('nav.scanMood', 'Scan Mood'), path: '/detect', icon: Camera },
    { label: t('nav.recommended', 'Recommended'), path: '/playlist', icon: Disc },
    { label: t('nav.favorites', 'Favorites'), path: '/favorites', icon: Heart },
    { label: t('nav.moodStats', 'Mood Stats'), path: '/analytics', icon: BarChart2 },
    { label: t('nav.profile', 'Profile'), path: '/profile', icon: User },
    { label: t('nav.settings', 'Settings'), path: '/settings', icon: Settings },
  ]

  const handleNavClick = (e, itemPath) => {
    const guestRestrictedPaths = ['/favorites', '/profile']
    if (user?.role === 'guest' && guestRestrictedPaths.includes(itemPath)) {
      e.preventDefault()
      setShowAuthBlocker(true)
    } else {
      setMobileOpen(false)
    }
  }

  const activeNavItems = [...navItems]
  if (user && user.role === 'admin') {
    activeNavItems.push({ label: t('nav.adminPanel', 'Admin Panel'), path: '/admin', icon: Shield })
  }

  const handleLogout = () => {
    logout()
    toast.info('Logged out')
    navigate('/')
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0a0614]/90 backdrop-blur-md border-r border-white/5">
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-white/5">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-[0_0_15px_rgba(225,0,255,0.3)]">
          <Music size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <h1 className="text-base font-bold glow-text">MoodMusic AI</h1>
            <p className="text-xs text-slate-500 font-medium">{t('nav.brandTagline', 'Soundtrack to your soul')}</p>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)}
          className="ml-auto text-slate-500 hover:text-pink-400 transition-colors hidden lg:block">
          {collapsed ? <Menu size={18} /> : <X size={18} />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-2 py-4 space-y-1.5 overflow-y-auto">
        {activeNavItems.map(({ label, path, icon: Icon }) => {
          const active = location.pathname === path
          return (
            <Link key={path} to={path} onClick={(e) => handleNavClick(e, path)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all group
                ${active
                  ? 'bg-pink-500/10 text-pink-400 border border-pink-500/20 shadow-[0_0_15px_rgba(225,0,255,0.1)]'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'}`}>
              <Icon size={18} className={`flex-shrink-0 ${active ? 'text-pink-400' : 'text-slate-500 group-hover:text-white'}`} />
              {!collapsed && <span>{label}</span>}
            </Link>
          )
        })}
      </nav>

      {/* Language Switcher Section */}
      <div className="px-2.5 py-2 border-t border-white/5">
        {!collapsed ? (
          <LanguageSelector />
        ) : (
          <div className="flex justify-center">
            <LanguageSelector compact={true} />
          </div>
        )}
      </div>

      {/* User Session */}
      <div className="p-3 border-t border-white/5">
        {user && (
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {user.name?.[0]?.toUpperCase()}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            )}
          </div>
        )}
        <button onClick={handleLogout}
          className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition-colors">
          <LogOut size={18} className="flex-shrink-0" />
          {!collapsed && <span>{t('nav.logout', 'Log Out')}</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <button onClick={() => setMobileOpen(!mobileOpen)} className="lg:hidden fixed top-4 left-4 z-50 glass p-2 rounded-xl">
        {mobileOpen ? <X size={20} /> : <Menu size={20} />}
      </button>
      {mobileOpen && <div className="lg:hidden fixed inset-0 z-40 bg-black/60" onClick={() => setMobileOpen(false)} />}
      <aside className={`lg:hidden fixed left-0 top-0 h-full z-40 w-64 transition-transform duration-300 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <SidebarContent />
      </aside>
      <aside className={`hidden lg:flex flex-col h-screen sticky top-0 transition-all duration-300 ${collapsed ? 'w-16' : 'w-60'}`}>
        <SidebarContent />
      </aside>
      <AuthBlockerModal isOpen={showAuthBlocker} onClose={() => setShowAuthBlocker(false)} />
    </>
  )
}
