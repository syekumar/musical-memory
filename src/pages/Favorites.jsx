import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { useMusicPlayer } from '../context/MusicPlayerContext'
import { useTranslation } from 'react-i18next'
import api from '../services/api'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import LanguageSelector from '../components/LanguageSelector'
import { Heart, Trash2, Play, Pause, ExternalLink, RefreshCw } from 'lucide-react'

export default function Favorites() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [songs, setSongs] = useState([])
  const [loading, setLoading] = useState(true)

  const {
    currentSong,
    isPlaying,
    searchingSongId,
    openSongInYouTube,
    playSong,
    togglePlay,
    removeFromQueue
  } = useMusicPlayer()

  // Fetch favorites on mount
  const fetchFavorites = async () => {
    setLoading(true)
    try {
      const res = await api.get('/music/favorites')
      setSongs(res.data)
    } catch (err) {
      toast.error('Failed to load favorites')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchFavorites()
  }, [])

  const removeFav = async (id) => {
    try {
      await api.post('/music/favorites/toggle', { songId: id })
      setSongs(p => p.filter(s => s._id !== id))
      toast.success(t('favorites.title', 'Removed from Favorites'))
      removeFromQueue(id)
    } catch (err) {
      toast.error('Failed to remove track')
    }
  }

  const handlePlayPause = (track) => {
    if (currentSong?._id === track._id) {
      togglePlay()
    } else {
      playSong(track, songs)
    }
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col pb-32 overflow-y-auto">
        
        {/* Header */}
        <div className="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Heart size={24} className="text-pink-400" /> {t('favorites.title', 'Favorites Collection')}
            </h1>
            <p className="text-slate-400 text-sm mt-1">{t('favorites.subtitle', 'Your curated vault of cherished tracks')}</p>
          </div>
          <LanguageSelector compact={true} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Favorites List */}
          <div className="lg:col-span-2">
            <GlassCard>
              {loading ? (
                <div className="py-12 flex justify-center"><LoadingSpinner size="md" /></div>
              ) : songs.length === 0 ? (
                <div className="text-center py-16">
                  <Heart size={44} className="text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm">No favorite tracks saved yet.</p>
                  <p className="text-slate-500 text-xs mt-1">Click the heart icon on any music card to save songs here.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {songs.map((s, index) => {
                    const active = currentSong?._id === s._id || (currentSong?.title === s.title && currentSong?.artist === s.artist)
                    const isSearching = searchingSongId === (s._id || s.id || s.title)
                    return (
                      <div
                        key={s._id}
                        onClick={() => handlePlayPause(s)}
                        className={`flex items-center gap-3 p-3 rounded-xl hover:bg-white/10 transition-colors cursor-pointer ${
                          active ? 'bg-pink-500/10 border border-pink-500/20' : 'bg-white/5'
                        }`}
                      >
                        <span className="text-xs font-bold text-slate-500 w-4">{index + 1}</span>
                        <div className="relative w-10 h-10 flex-shrink-0">
                          <img
                            src={s.cover || DEFAULT_ALBUM_COVER}
                            alt={s.title}
                            onError={handleImageError}
                            className="w-full h-full rounded-lg object-cover"
                          />
                          {isSearching && (
                            <div className="absolute inset-0 bg-black/70 rounded-lg flex items-center justify-center">
                              <RefreshCw size={14} className="text-red-400 animate-spin" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`text-xs font-bold truncate ${active ? 'text-pink-400' : 'text-white'}`}>{s.title}</p>
                            {isSearching && (
                              <span className="text-[8px] bg-red-500/20 text-red-400 font-bold px-1.5 py-0.2 rounded-full flex items-center gap-0.5 animate-pulse">
                                Searching...
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">{s.artist} · <span className="text-pink-400">{s.mood}</span></p>
                        </div>
                        {active && isPlaying && !isSearching && (
                          <div className="flex items-end gap-0.5 h-3.5 mr-2">
                            <div className="w-0.5 h-full bg-pink-500 animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
                            <div className="w-0.5 h-3/4 bg-pink-500 animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
                            <div className="w-0.5 h-1/2 bg-pink-500 animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
                          </div>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); openSongInYouTube ? openSongInYouTube(s) : window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.artist || ''} official audio`.trim())}`, '_blank', 'noopener,noreferrer'); }}
                          className="p-2 text-slate-500 hover:text-red-400 rounded-lg hover:bg-white/5 transition-colors border-none bg-transparent cursor-pointer"
                          title="Open on YouTube"
                        >
                          <ExternalLink size={14} />
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeFav(s._id); }}
                          className="p-2 text-slate-500 hover:text-red-400 rounded-lg hover:bg-white/5 transition-colors border-none bg-transparent cursor-pointer"
                          title="Remove from favorites"
                        >
                          <Trash2 size={14} />
                        </button>
                        <span className="text-[10px] text-slate-500 font-bold">{s.duration}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </GlassCard>
          </div>
        </div>

      </main>
    </div>
  )
}
