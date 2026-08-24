import { useState, useRef, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Globe, Check, ChevronDown } from 'lucide-react'
import { useToast } from '../context/ToastContext'
import { CODE_TO_LANGUAGE, LANGUAGE_MAP } from '../i18n'

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳' }
]

export default function LanguageSelector({ compact = false, className = '' }) {
  const { i18n, t } = useTranslation()
  const { toast } = useToast()
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef(null)

  // Current language code
  const currentCode = i18n.language || localStorage.getItem('i18nextLng') || 'en'
  const currentLangObj = SUPPORTED_LANGUAGES.find(l => l.code === currentCode || l.name.toLowerCase() === currentCode.toLowerCase()) || SUPPORTED_LANGUAGES[0]

  const handleSelectLanguage = (lang) => {
    i18n.changeLanguage(lang.code)
    localStorage.setItem('mood_language', lang.name)
    localStorage.setItem('i18nextLng', lang.code)
    window.dispatchEvent(new CustomEvent('mood_language_changed', { detail: lang }))
    setIsOpen(false)
    toast.success(`Language set to ${lang.name} (${lang.nativeName})`)
  }

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if (compact) {
    return (
      <div className={`relative inline-block ${className}`} ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold transition-all cursor-pointer shadow-sm"
          title="Change language / భాష మార్చండి"
        >
          <Globe size={14} className="text-pink-400" />
          <span className="text-[11px] font-bold">{currentLangObj.flag} {currentLangObj.nativeName}</span>
          <ChevronDown size={12} className={`text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <div className="absolute right-0 mt-2 w-48 bg-[#0d071d]/98 backdrop-blur-2xl border border-white/15 rounded-2xl p-1.5 shadow-2xl z-50 animate-in fade-in zoom-in-95 duration-150">
            <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-white/5 mb-1">
              Select UI Language
            </div>
            <div className="space-y-0.5 max-h-60 overflow-y-auto">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = lang.code === currentLangObj.code
                return (
                  <button
                    key={lang.code}
                    onClick={() => handleSelectLanguage(lang)}
                    className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-pink-500/20 text-pink-300 font-bold border border-pink-500/30'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span>{lang.flag}</span>
                      <span>{lang.nativeName}</span>
                      <span className="text-[10px] text-slate-500">({lang.name})</span>
                    </div>
                    {isSelected && <Check size={14} className="text-pink-400" />}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Full Sidebar Version
  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-slate-300 transition-all cursor-pointer group"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Globe size={16} className="text-pink-400 flex-shrink-0 group-hover:rotate-45 transition-transform" />
          <div className="text-left truncate">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-bold leading-none">Language / భాష</p>
            <p className="text-xs font-semibold text-white mt-0.5 truncate">{currentLangObj.flag} {currentLangObj.nativeName} ({currentLangObj.name})</p>
          </div>
        </div>
        <ChevronDown size={14} className={`text-slate-400 flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute bottom-full left-0 right-0 mb-2 bg-[#0d071d]/98 backdrop-blur-2xl border border-white/15 rounded-2xl p-2 shadow-2xl z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="px-2.5 py-1 text-[10px] font-bold text-pink-400 uppercase tracking-wider border-b border-white/5 mb-1.5 flex items-center justify-between">
            <span>🌐 Choose Language</span>
            <span className="text-[9px] text-slate-500">7 Languages</span>
          </div>
          <div className="space-y-1 max-h-56 overflow-y-auto">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = lang.code === currentLangObj.code
              return (
                <button
                  key={lang.code}
                  onClick={() => handleSelectLanguage(lang)}
                  className={`flex items-center justify-between w-full px-2.5 py-2 rounded-xl text-xs font-medium transition-all text-left cursor-pointer ${
                    isSelected
                      ? 'bg-pink-500/20 text-pink-300 font-bold border border-pink-500/30 shadow-sm'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-sm">{lang.flag}</span>
                    <span className="font-semibold">{lang.nativeName}</span>
                    <span className="text-[10px] text-slate-500">· {lang.name}</span>
                  </div>
                  {isSelected && <Check size={14} className="text-pink-400" />}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
