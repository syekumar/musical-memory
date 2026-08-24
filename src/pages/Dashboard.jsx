import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import { useMusicPlayer } from '../context/MusicPlayerContext'
import { useTranslation } from 'react-i18next'
import api from '../services/api'
import AuthBlockerModal from '../components/AuthBlockerModal'
import LanguageSelector from '../components/LanguageSelector'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import {
  Play, Pause, SkipForward, SkipBack, Volume2, Search,
  Heart, Disc, ListMusic, Shuffle, Repeat, Sparkles, Sliders, AlignLeft,
  ArrowLeft, ArrowRight, Music, AlertCircle, VolumeX, Eye, BookOpen, Star, Trash2, Square
} from 'lucide-react'

const MANUAL_MOODS = [
  { emoji: '😊', label: 'Happy', mood: 'Happy' },
  { emoji: '😢', label: 'Sad', mood: 'Sad' },
  { emoji: '😌', label: 'Relaxed', mood: 'Relaxed' },
  { emoji: '😡', label: 'Angry', mood: 'Angry' },
  { emoji: '🤩', label: 'Excited', mood: 'Energetic' },
  { emoji: '😴', label: 'Sleepy', mood: 'Relaxed' },
  { emoji: '😐', label: 'Neutral', mood: 'Relaxed' },
  { emoji: '❤️', label: 'Romantic', mood: 'Relaxed' },
  { emoji: '🔥', label: 'Energetic', mood: 'Energetic' }
]

export default function Dashboard() {
  const { t } = useTranslation()
  const { user, setUser } = useAuth()
  const { toast } = useToast()

  // Connect Global Player Context
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    muted,
    playbackSpeed,
    queue,
    favorites,
    isShuffle,
    isRepeat,
    playSong,
    togglePlay,
    nextTrack,
    prevTrack,
    stopPlayback,
    seek,
    adjustVolume,
    toggleMute,
    changePlaybackSpeed,
    toggleFavorite,
    addToQueue,
    removeFromQueue,
    setIsShuffle,
    setIsRepeat,
    fetchFavorites,
    fetchHistory
  } = useMusicPlayer()

  const handlePlayClick = (track, list) => {
    if (track.playback_type === 'unavailable') {
      toast.info(`"${track.title}" is metadata-only (no authorized playback source available)`)
      return
    }
    playSong(track, list)
  }

  // State Management
  const [loading, setLoading] = useState(true)
  const [songs, setSongs] = useState([])
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalSongs, setTotalSongs] = useState(0)

  // Combined Catalog Filters
  const [filterMood, setFilterMood] = useState('')
  const [filterLanguage, setFilterLanguage] = useState('')
  const [filterIndustry, setFilterIndustry] = useState('')

  const [availableLanguages, setAvailableLanguages] = useState([])
  const [availableMoods, setAvailableMoods] = useState([])
  const [availableIndustries, setAvailableIndustries] = useState([])

  // Smart Feed Recommendation Rows
  const [selectedMood, setSelectedMood] = useState('Relaxed')
  const [personalizedRecs, setPersonalizedRecs] = useState([])
  const [moodRecs, setMoodRecs] = useState([])
  const [trendingTracks, setTrendingTracks] = useState([])
  const [recentTracks, setRecentTracks] = useState([])

  // Toggle View panels
  const [showQueuePanel, setShowQueuePanel] = useState(true)
  const [showLyricsPanel, setShowLyricsPanel] = useState(false)

  // Onboarding Wizard State
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [showAuthBlocker, setShowAuthBlocker] = useState(false)
  const [onboardForm, setOnboardForm] = useState({
    languages: [],
    genres: [],
    artists: []
  })

  // 1. Fetch initial browse catalog & recommendations
  const fetchFeedData = async () => {
    setLoading(true)
    try {
      // Fetch Browse catalog
      const catalogRes = await api.get(`/music/search?q=${search}&mood=${filterMood}&language=${filterLanguage}&industry=${filterIndustry}&page=${page}&limit=12`)
      setSongs(catalogRes.data.songs)
      setTotalPages(catalogRes.data.pagination.pages)
      setTotalSongs(catalogRes.data.pagination.total)

      const activeLang = filterLanguage || user?.preferredLanguages?.[0] || localStorage.getItem('mood_language') || 'Telugu'

      // Fetch Scored Personalized recommendations
      const recRes = await api.post('/music/recommend', { mood: selectedMood, language: activeLang })
      setPersonalizedRecs(recRes.data)

      // Fetch Mood specific tracks
      const moodRes = await api.get(`/music/songs?mood=${selectedMood}&language=${activeLang}&limit=8`)
      setMoodRecs(moodRes.data.songs || [])

      // Fetch Trending songs from the dedicated popularity-sorted endpoint
      const trendingRes = await api.get(`/music/trending?limit=12${activeLang ? `&language=${activeLang}` : ''}`)
      setTrendingTracks(trendingRes.data.songs || [])

      // Fetch History
      if (user && user.role !== 'guest') {
        const historyRes = await api.get('/music/history')
        setRecentTracks(historyRes.data.slice(0, 8) || [])
        fetchFavorites()
      } else {
        setRecentTracks([])
      }
    } catch (err) {
      toast.error('Failed to update dashboard feeds')
    } finally {
      setLoading(false)
    }
  }

  // Effect: Load dynamic lookup filters
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const langRes = await api.get('/languages')
        setAvailableLanguages(langRes.data)

        const moodRes = await api.get('/moods')
        setAvailableMoods(moodRes.data)

        const indRes = await api.get('/industries')
        setAvailableIndustries(indRes.data)
      } catch (err) {
        console.error('Failed to load filter metadata:', err)
      }
    }
    fetchMetadata()
  }, [])

  // Effect: Onboarding Trigger check
  useEffect(() => {
    if (user && user.role !== 'guest' && !user.isOnboarded) {
      setShowOnboarding(true)
    }
    fetchFeedData()
  }, [user, page, selectedMood, filterMood, filterLanguage, filterIndustry])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    fetchFeedData()
  }

  // Handle Manual Mood selection
  const handleMoodSelect = async (moodItem) => {
    setSelectedMood(moodItem.mood)
    toast.info(`Vibe set to ${moodItem.emoji} ${moodItem.label}`)
    if (user && user.role !== 'guest') {
      try {
        await api.post('/music/moods/log', { mood: moodItem.mood })
      } catch { }
    }
  }

  const handleFavoriteClick = (songId) => {
    if (user?.role === 'guest') {
      setShowAuthBlocker(true)
      return
    }
    toggleFavorite(songId)
  }

  // Onboarding Form Submit
  const handleOnboardingSubmit = async (e) => {
    e.preventDefault()
    if (onboardForm.languages.length === 0 || onboardForm.genres.length === 0 || onboardForm.artists.length === 0) {
      toast.error('Please select at least one language, genre, and artist!')
      return
    }

    try {
      const res = await api.put('/users/profile', {
        preferredLanguages: onboardForm.languages,
        favoriteGenres: onboardForm.genres,
        favoriteArtists: onboardForm.artists,
        isOnboarded: true
      })
      setUser(res.data.user)
      localStorage.setItem('mood_user', JSON.stringify(res.data.user))
      setShowOnboarding(false)
      toast.success('Onboarding complete! Generating personalized feed... 🚀')
      fetchFeedData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save onboarding preferences')
    }
  }

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00'
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  // Helper toggle items
  const toggleOnboardArray = (field, item) => {
    setOnboardForm(prev => {
      const arr = prev[field]
      const exists = arr.includes(item)
      return {
        ...prev,
        [field]: exists ? arr.filter(x => x !== item) : [...arr, item]
      }
    })
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col pb-32 overflow-y-auto">

        {/* Header Section */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight glow-text">{t('dashboard.welcome', 'Welcome back')}, {user?.name}</h1>
            <p className="text-slate-400 text-sm mt-1">{t('nav.brandTagline', 'Soundtrack to your soul')}</p>
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <LanguageSelector compact={true} />
            <form onSubmit={handleSearchSubmit} className="relative w-full md:w-64">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input-field pl-10 text-sm"
                placeholder={t('dashboard.searchPlaceholder', 'Search tracks, artists, or genres...')}
              />
            </form>
          </div>
        </div>

        {/* 1. Manual Mood Selector Row */}
        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5 flex items-center gap-2">
            <Sparkles size={14} className="text-pink-400" /> {t('dashboard.selectMood', 'Select Mood State')}
          </h3>
          <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-thin">
            {MANUAL_MOODS.map(m => {
              const active = selectedMood === m.mood
              return (
                <button
                  key={m.label}
                  onClick={() => handleMoodSelect(m)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold border transition-all flex-shrink-0
                    ${active
                      ? 'bg-gradient-to-r from-pink-500 to-purple-600 border-pink-400 text-white shadow-[0_0_15px_rgba(236,72,153,0.35)] hover:scale-105'
                      : 'bg-white/[0.03] border-white/5 text-slate-300 hover:bg-white/5 hover:text-white'
                    }`}
                >
                  <span className="text-base">{m.emoji}</span>
                  <span>{m.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Core Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">

          {/* Main Left Side Player Card */}
          <GlassCard className="lg:col-span-1 flex flex-col items-center text-center !p-6 bg-gradient-to-b from-[#150d24]/50 to-black/30 border border-white/10">
            {currentSong ? (
              <>
                <div className="relative w-48 h-48 rounded-2xl overflow-hidden mb-6 shadow-2xl group border border-white/10">
                  <img
                    src={currentSong.cover || DEFAULT_ALBUM_COVER}
                    alt={currentSong.title}
                    onError={handleImageError}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Disc size={44} className={`text-white ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
                  </div>
                </div>

                <div className="w-full min-w-0 px-2">
                  <h2 className="text-lg font-extrabold text-white truncate">{currentSong.title}</h2>
                  <p className="text-sm text-pink-400 font-semibold mt-1 truncate">{currentSong.artist}</p>

                  <div className="flex gap-2 justify-center mt-3 flex-wrap">
                    <span className="text-[10px] text-slate-400 px-2.5 py-0.5 bg-white/5 rounded-full border border-white/5">{currentSong.mood}</span>
                    <span className="text-[10px] text-slate-400 px-2.5 py-0.5 bg-white/5 rounded-full border border-white/5">{currentSong.genre}</span>
                    <span className="text-[10px] text-slate-400 px-2.5 py-0.5 bg-white/5 rounded-full border border-white/5">{currentSong.language}</span>
                  </div>
                </div>

                {/* Seek Bar */}
                <div className="w-full mt-6">
                  <input
                    type="range"
                    min="0"
                    max={duration || 100}
                    value={currentTime}
                    onChange={(e) => seek(parseFloat(e.target.value))}
                    className="w-full accent-pink-500 bg-slate-800 h-1.5 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 mt-1.5 font-bold">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                </div>

                {/* Player Controls */}
                <div className="flex items-center gap-5 mt-6">
                  <button
                    onClick={() => setIsShuffle(!isShuffle)}
                    className={`p-1.5 rounded transition-colors ${isShuffle ? 'text-pink-500' : 'text-slate-500 hover:text-white'}`}
                    title="Shuffle"
                  >
                    <Shuffle size={16} />
                  </button>

                  <button onClick={prevTrack} className="text-slate-400 hover:text-white transition-colors">
                    <SkipBack size={20} />
                  </button>

                  <button
                    onClick={togglePlay}
                    disabled={currentSong.playback_type === 'unavailable'}
                    className="w-12 h-12 bg-pink-500 hover:bg-pink-400 rounded-full flex items-center justify-center text-white transition-all shadow-lg hover:scale-105 disabled:opacity-30 disabled:cursor-not-allowed border-none cursor-pointer"
                  >
                    {isPlaying && currentSong.playback_type !== 'unavailable' ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" className="ml-1" />}
                  </button>

                  <button onClick={nextTrack} className="text-slate-400 hover:text-white transition-colors">
                    <SkipForward size={20} />
                  </button>

                  <button
                    onClick={() => {
                      const nextMode = isRepeat === 'none' ? 'all' : isRepeat === 'all' ? 'one' : 'none'
                      setIsRepeat(nextMode)
                    }}
                    className={`p-1.5 rounded transition-colors ${isRepeat !== 'none' ? 'text-pink-500' : 'text-slate-500 hover:text-white'
                      }`}
                    title="Repeat"
                  >
                    <div className="relative">
                      <Repeat size={16} />
                      {isRepeat === 'one' && <span className="absolute -top-1 -right-1 text-[8px] bg-pink-500 text-white font-bold rounded-full w-2.5 h-2.5 flex items-center justify-center">1</span>}
                    </div>
                  </button>

                  <button
                    onClick={stopPlayback}
                    className="p-1.5 rounded transition-colors text-slate-500 hover:text-rose-400 hover:bg-rose-500/10"
                    title="Stop Playback"
                  >
                    <Square size={15} />
                  </button>
                </div>

                {/* Additional Player Options */}
                <div className="w-full mt-6 pt-4 border-t border-white/5 space-y-4">
                  {/* Volume Slider */}
                  <div className="flex items-center gap-3">
                    <button onClick={toggleMute} className="text-slate-400 hover:text-white">
                      {muted || volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.05"
                      value={muted ? 0 : volume}
                      onChange={(e) => adjustVolume(parseFloat(e.target.value))}
                      className="flex-1 accent-pink-400 bg-slate-800 h-1 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Playback Speed */}
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-semibold flex items-center gap-1.5"><Sliders size={14} className="text-pink-400" /> Speed:</span>
                    <select
                      value={playbackSpeed}
                      onChange={e => changePlaybackSpeed(parseFloat(e.target.value))}
                      className="bg-black/60 border border-white/10 rounded px-2 py-1 text-xs text-slate-300 font-semibold cursor-pointer outline-none"
                    >
                      {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(s => (
                        <option key={s} value={s}>{s}x</option>
                      ))}
                    </select>
                  </div>

                  {/* Show/Hide Panel Controls */}
                  <div className="flex justify-between items-center gap-2 pt-2">
                    <button
                      onClick={() => { setShowQueuePanel(!showQueuePanel); if (showLyricsPanel) setShowLyricsPanel(false); }}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${showQueuePanel ? 'bg-pink-500/10 border-pink-500/20 text-pink-400' : 'bg-transparent border-white/5 text-slate-400 hover:text-white'
                        }`}
                    >
                      <ListMusic size={14} /> Queue
                    </button>
                    <button
                      onClick={() => { setShowLyricsPanel(!showLyricsPanel); if (showQueuePanel) setShowQueuePanel(false); }}
                      className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${showLyricsPanel ? 'bg-pink-500/10 border-pink-500/20 text-pink-400' : 'bg-transparent border-white/5 text-slate-400 hover:text-white'
                        }`}
                    >
                      <AlignLeft size={14} /> Lyrics
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="py-16 text-center text-slate-500">
                <Music size={40} className="mx-auto mb-3 text-slate-700 animate-pulse" />
                <p className="text-sm font-semibold">No track selected</p>
              </div>
            )}
          </GlassCard>

          {/* Right Columns: Dynamic recommendation rows & Browse panel */}
          <div className="lg:col-span-2 space-y-6">

            {/* Playback Queue Row */}
            {showQueuePanel && queue.length > 0 && (
              <GlassCard>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ListMusic size={16} className="text-pink-400" /> {t('dashboard.activeQueue', 'Active Play Queue')}
                  </h3>
                  <span className="text-[10px] bg-pink-500/10 text-pink-400 border border-pink-500/15 font-bold px-2 py-0.5 rounded">
                    {queue.length} {t('dashboard.songsLoaded', 'Songs Loaded')}
                  </span>
                </div>
                <div className="space-y-1 max-h-[180px] overflow-y-auto pr-1">
                  {queue.slice(0, 5).map((s, idx) => {
                    const active = s._id === currentSong?._id
                    return (
                      <div
                        key={s._id + '-' + idx}
                        onClick={() => handlePlayClick(s, queue)}
                        className={`flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 transition-all cursor-pointer group ${active ? 'bg-pink-500/10 border border-pink-500/20' : 'border border-transparent'
                          } ${s.playback_type === 'unavailable' ? 'opacity-50' : ''}`}
                      >
                        <span className="text-xs font-bold text-slate-500 w-4 text-center">{idx + 1}</span>
                        <img
                          src={s.cover || DEFAULT_ALBUM_COVER}
                          alt=""
                          onError={handleImageError}
                          className="w-8 h-8 rounded object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate text-white">{s.title}</p>
                          <p className="text-[10px] text-slate-500 truncate">{s.artist}</p>
                        </div>
                        <span className="text-[10px] text-slate-500">{s.duration}</span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            removeFromQueue(idx)
                          }}
                          className="p-1 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity rounded-md hover:bg-white/10"
                          title="Remove from queue"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </GlassCard>
            )}

            {/* Song Lyrics row */}
            {showLyricsPanel && currentSong && (
              <GlassCard>
                <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <AlignLeft size={16} className="text-pink-400" /> {t('dashboard.lyrics', 'Lyrics')} ({currentSong.title})
                </h3>
                <div className="max-h-[200px] overflow-y-auto text-sm text-slate-300 font-medium whitespace-pre-line leading-relaxed scrollbar-thin">
                  {currentSong.lyrics || t('dashboard.noLyrics', 'No lyrics available for this song.')}
                </div>
              </GlassCard>
            )}

            {/* A. Recommended For You Row (Scored Recommendation Engine) */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles size={16} className="text-pink-400" /> {t('dashboard.recommendedForYou', 'Recommended For You (AI Scored)')}
              </h3>
              <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-thin">
                {personalizedRecs.map(s => {
                  const isFav = favorites.includes(s._id)
                  return (
                    <div
                      key={s._id}
                      onClick={() => handlePlayClick(s, personalizedRecs)}
                      className={`w-36 flex-shrink-0 group cursor-pointer ${s.playback_type === 'unavailable' ? 'opacity-50' : ''}`}
                    >
                      <div className="relative aspect-square rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md">
                        <img
                          src={s.cover || DEFAULT_ALBUM_COVER}
                          alt={s.title}
                          onError={handleImageError}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          {s.playback_type === 'unavailable' ? (
                            <VolumeX size={24} className="text-rose-500" />
                          ) : (
                            <Play size={24} fill="white" className="text-white" />
                          )}
                        </div>

                        {/* Recommendation Score badge */}
                        {s.recommendationScore !== undefined && (
                          <div className="absolute top-2 left-2 bg-pink-600/90 text-white font-bold text-[9px] px-1.5 py-0.5 rounded-md flex items-center gap-0.5">
                            <Star size={8} fill="white" /> {s.recommendationScore}
                          </div>
                        )}
                      </div>
                      <p className="text-xs font-bold text-white truncate">{s.title}</p>
                      <p className="text-[10px] text-slate-500 truncate">{s.artist}</p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* B. Based On Your Mood Row */}
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Disc size={16} className="text-purple-400" /> Based On Your {selectedMood} Mood
              </h3>
              <div className="flex gap-4 overflow-x-auto pb-3 scrollbar-thin">
                {moodRecs.map(s => (
                  <div
                    key={s._id}
                    onClick={() => handlePlayClick(s, moodRecs)}
                    className={`w-36 flex-shrink-0 group cursor-pointer ${s.playback_type === 'unavailable' ? 'opacity-50' : ''}`}
                  >
                    <div className="relative aspect-square rounded-2xl overflow-hidden mb-2 border border-white/5 shadow-md">
                      <img
                        src={s.cover || DEFAULT_ALBUM_COVER}
                        alt={s.title}
                        onError={handleImageError}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        {s.playback_type === 'unavailable' ? (
                          <VolumeX size={24} className="text-rose-500" />
                        ) : (
                          <Play size={24} fill="white" className="text-white" />
                        )}
                      </div>
                    </div>
                    <p className="text-xs font-bold text-white truncate">{s.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{s.artist}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* C. Browse Catalog (Paginated Grid) */}
            <GlassCard>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Disc size={16} className="text-pink-400" /> Browse Catalog ({totalSongs} songs)
                </h3>

                {/* Combined Filter Controls */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Mood Filter */}
                  <select
                    value={filterMood}
                    onChange={(e) => { setFilterMood(e.target.value); setPage(1); }}
                    className="bg-[#0c0817] border border-white/5 text-[10px] font-bold text-slate-400 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                  >
                    <option value="">All Moods</option>
                    {availableMoods.map(x => (
                      <option key={x.mood_id} value={x.mood_name}>{x.mood_name}</option>
                    ))}
                  </select>

                  {/* Language Filter */}
                  <select
                    value={filterLanguage}
                    onChange={(e) => { setFilterLanguage(e.target.value); setPage(1); }}
                    className="bg-[#0c0817] border border-white/5 text-[10px] font-bold text-slate-400 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                  >
                    <option value="">All Languages</option>
                    {availableLanguages.map(x => (
                      <option key={x.language_id} value={x.language_name}>{x.language_name}</option>
                    ))}
                  </select>

                  {/* Industry Filter */}
                  <select
                    value={filterIndustry}
                    onChange={(e) => { setFilterIndustry(e.target.value); setPage(1); }}
                    className="bg-[#0c0817] border border-white/5 text-[10px] font-bold text-slate-400 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                  >
                    <option value="">All Industries</option>
                    {availableIndustries.map(x => (
                      <option key={x.id} value={x.name}>{x.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="py-12 flex items-center justify-center">
                  <LoadingSpinner size="md" />
                </div>
              ) : songs.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <AlertCircle size={32} className="mx-auto mb-2 text-slate-700" />
                  <p className="text-xs font-bold">No tracks match your query.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
                  {songs.map(s => {
                    const active = s._id === currentSong?._id
                    const isFav = favorites.includes(s._id)
                    return (
                      <div
                        key={s._id}
                        onClick={() => handlePlayClick(s, songs)}
                        className={`flex items-center gap-3 p-2.5 bg-white/[0.02] border rounded-xl hover:bg-white/5 transition-all cursor-pointer group ${active ? 'border-pink-500/30 bg-pink-500/[0.03]' : 'border-white/5'
                          } ${s.playback_type === 'unavailable' ? 'opacity-50' : ''}`}
                      >
                        <img
                          src={s.cover || DEFAULT_ALBUM_COVER}
                          alt={s.title}
                          onError={handleImageError}
                          className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold truncate ${active ? 'text-pink-400' : 'text-white'}`}>{s.title}</p>
                          <p className="text-[10px] text-slate-500 truncate">
                            {s.artist} · <span className="text-pink-500">{s.mood}</span>
                            {s.playback_type === 'unavailable' && (
                              <span className="text-[9px] bg-rose-500/10 border border-rose-500/20 text-rose-400 px-1 py-0.5 rounded font-bold uppercase tracking-wider ml-1.5 inline-block">
                                Info Only
                              </span>
                            )}
                          </p>
                        </div>
                        {active && isPlaying && (
                          <div className="flex items-end gap-0.5 h-3.5 mr-1 flex-shrink-0">
                            <div className="w-0.5 h-full bg-pink-500 animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
                            <div className="w-0.5 h-3/4 bg-pink-500 animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
                            <div className="w-0.5 h-1/2 bg-pink-500 animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
                          </div>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleFavoriteClick(s._id); }}
                          className="p-1.5 rounded transition-all text-slate-500 hover:text-rose-500"
                        >
                          <Heart size={14} fill={isFav ? '#f43f5e' : 'none'} className={isFav ? 'text-rose-500' : ''} />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Pagination controls */}
              {totalPages > 1 && (
                <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/5 text-[10px] text-slate-400 font-bold">
                  <span>Page {page} of {totalPages}</span>
                  <div className="flex gap-2">
                    <button
                      disabled={page <= 1}
                      onClick={() => setPage(page - 1)}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all"
                    >
                      <ArrowLeft size={14} />
                    </button>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => setPage(page + 1)}
                      className="p-1.5 rounded bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all"
                    >
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </div>
              )}
            </GlassCard>

          </div>
        </div>

      </main>

      {/* Onboarding Wizard Modal Overlay */}
      {showOnboarding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="bg-[#120a21] border border-pink-500/30 rounded-3xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-[0_20px_50px_rgba(236,72,153,0.3)]">
            <div className="text-center mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center mx-auto mb-3 shadow-lg">
                <Sparkles size={24} className="text-white" />
              </div>
              <h2 className="text-2xl font-black text-white glow-text">Welcome to MoodMusic AI!</h2>
              <p className="text-slate-400 text-xs mt-1">Let's customize your soundtrack preferences to fit your taste</p>
            </div>

            <form onSubmit={handleOnboardingSubmit} className="space-y-6">

              {/* Preferred Languages */}
              <div>
                <label className="text-[10px] font-bold text-pink-400 uppercase tracking-wider block mb-2">Preferred Languages</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {['English', 'Tamil', 'Hindi', 'Telugu', 'Kannada', 'Malayalam', 'Punjabi'].map(lang => {
                    const isChecked = onboardForm.languages.includes(lang)
                    return (
                      <button
                        type="button"
                        key={lang}
                        onClick={() => toggleOnboardArray('languages', lang)}
                        className={`py-2 px-3 rounded-xl text-[11px] font-bold border text-center transition-all ${isChecked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                          }`}
                      >
                        {lang}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Preferred Genres */}
              <div>
                <label className="text-[10px] font-bold text-pink-400 uppercase tracking-wider block mb-2">Favorite Genres</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {['Pop', 'Hip Hop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'Melody', 'Folk'].map(genre => {
                    const isChecked = onboardForm.genres.includes(genre)
                    return (
                      <button
                        type="button"
                        key={genre}
                        onClick={() => toggleOnboardArray('genres', genre)}
                        className={`py-2 px-3 rounded-xl text-[11px] font-bold border text-center transition-all ${isChecked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                          }`}
                      >
                        {genre}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Favorite Artists */}
              <div>
                <label className="text-[10px] font-bold text-pink-400 uppercase tracking-wider block mb-2">Favorite Artists</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {['A.R. Rahman', 'Sid Sriram', 'Arijit Singh', 'Taylor Swift', 'BTS', 'Weeknd'].map(artist => {
                    const isChecked = onboardForm.artists.includes(artist)
                    return (
                      <button
                        type="button"
                        key={artist}
                        onClick={() => toggleOnboardArray('artists', artist)}
                        className={`py-2 px-3 rounded-xl text-[11px] font-bold border text-center transition-all ${isChecked ? 'border-pink-500 bg-pink-500/10 text-white' : 'border-white/5 bg-white/5 text-slate-400'
                          }`}
                      >
                        {artist}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Action Button */}
              <button
                type="submit"
                className="btn-primary w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest shadow-xl"
              >
                Launch Experience
              </button>

            </form>
          </div>
        </div>
      )}

      <AuthBlockerModal isOpen={showAuthBlocker} onClose={() => setShowAuthBlocker(false)} />
    </div>
  )
}
