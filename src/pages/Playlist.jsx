import { useState, useEffect } from 'react'
import { useLocation, Link } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { useMusicPlayer } from '../context/MusicPlayerContext'
import { useTranslation } from 'react-i18next'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import AuthBlockerModal from '../components/AuthBlockerModal'
import LanguageSelector from '../components/LanguageSelector'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import {
  Play, Pause, Sparkles, AlertCircle, ArrowLeft, SkipForward, SkipBack,
  Volume2, VolumeX, Heart, ListMusic, PlusCircle, Trash2, Globe, Lock, Share2, Eye, Plus,
  ExternalLink, RefreshCw
} from 'lucide-react'

export default function Playlist() {
  const { t } = useTranslation()
  const location = useLocation()
  
  // Resolve mood/weather context if redirected from scanning page
  const queryParams = new URLSearchParams(location.search)
  const sharedPlaylistId = queryParams.get('id')
  
  const { toast } = useToast()
  const { user } = useAuth()
  const [showAuthBlocker, setShowAuthBlocker] = useState(false)

  const [mood, setMood] = useState(location.state?.mood || 'Relaxed')
  const [weather, setWeather] = useState(location.state?.weather || 'Sunny')
  const [selectedLanguage, setSelectedLanguage] = useState(
    location.state?.language || user?.preferredLanguages?.[0] || localStorage.getItem('mood_language') || 'Telugu'
  )
  const [selectedGenre, setSelectedGenre] = useState('All')
  
  // Integrate Global Player context
  const {
    currentSong,
    isPlaying,
    favorites,
    searchingSongId,
    openSongInYouTube,
    playSong,
    togglePlay,
    toggleFavorite,
    addToQueue,
    removeFromQueue
  } = useMusicPlayer()
  
  // Recommendations state
  const [recommendedTracks, setRecommendedTracks] = useState([])
  const [recLoading, setRecLoading] = useState(true)

  // Custom playlists state
  const [myPlaylists, setMyPlaylists] = useState([])
  const [publicPlaylists, setPublicPlaylists] = useState([])
  const [playlistsLoading, setPlaylistsLoading] = useState(true)

  // Modals & forms
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [playlistForm, setPlaylistForm] = useState({ name: '', description: '', isPublic: false })
  const [selectedPlaylist, setSelectedPlaylist] = useState(null) // Active playlist view

  // Load recommended tracks based on mood and weather
  const fetchRecommendations = async () => {
    setRecLoading(true)
    try {
      const payload = {
        mood,
        weather,
        language: selectedLanguage === 'All' ? undefined : selectedLanguage,
        genre: selectedGenre === 'All' ? undefined : selectedGenre
      }
      const res = await api.post('/music/recommend', payload)
      setRecommendedTracks(res.data)
    } catch (err) {
      toast.error('Failed to load recommended tracks')
    } finally {
      setRecLoading(false)
    }
  }

  // Load playlists
  const fetchPlaylists = async () => {
    setPlaylistsLoading(true)
    try {
      if (user?.role !== 'guest' && user) {
        const myRes = await api.get('/music/playlists')
        setMyPlaylists(myRes.data)
      } else {
        setMyPlaylists([])
      }
      
      const pubRes = await api.get('/music/playlists/public')
      setPublicPlaylists(pubRes.data)
    } catch (err) {
      console.warn('Failed to load playlist records:', err.message)
    } finally {
      setPlaylistsLoading(false)
    }
  }

  // Effect: Fetch default recommendations & playlists
  useEffect(() => {
    fetchRecommendations()
    fetchPlaylists()
  }, [mood, weather, selectedLanguage, selectedGenre])

  // Effect: Load shared playlist if ID is in the query params
  useEffect(() => {
    if (sharedPlaylistId) {
      loadSharedPlaylist(sharedPlaylistId)
    }
  }, [sharedPlaylistId])

  const loadSharedPlaylist = async (id) => {
    try {
      const res = await api.get(`/music/playlists/${id}`)
      setSelectedPlaylist(res.data)
      toast.success(`Loaded shared playlist: ${res.data.name}`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to open shared playlist. It may be private or deleted.')
    }
  }

  // Playback handlers mapping to global player
  const handlePlayTrack = (track, list) => {
    playSong(track, list)
  }

  const handleFavoriteClick = (songId) => {
    if (user?.role === 'guest') {
      setShowAuthBlocker(true)
      return
    }
    toggleFavorite(songId)
  }

  const handleCreatePlaylistClick = () => {
    if (user?.role === 'guest') {
      setShowAuthBlocker(true)
      return
    }
    setShowCreateModal(true)
  }

  // Playlist handlers
  const handleCreatePlaylistSubmit = async (e) => {
    e.preventDefault()
    if (!playlistForm.name.trim()) return

    try {
      const res = await api.post('/music/playlists', playlistForm)
      toast.success('Playlist created!')
      setPlaylistForm({ name: '', description: '', isPublic: false })
      setShowCreateModal(false)
      fetchPlaylists()
      setSelectedPlaylist(res.data)
    } catch (err) {
      toast.error('Failed to create playlist')
    }
  }

  const handleDeletePlaylist = async (id) => {
    if (!window.confirm('Are you sure you want to delete this playlist?')) return
    try {
      await api.delete(`/music/playlists/${id}`)
      toast.success('Playlist deleted')
      if (selectedPlaylist?._id === id) {
        setSelectedPlaylist(null)
      }
      fetchPlaylists()
    } catch (err) {
      toast.error('Failed to delete playlist')
    }
  }

  const addSongToPlaylist = async (playlistId, songId) => {
    try {
      const res = await api.post(`/music/playlists/${playlistId}/songs`, { songId })
      toast.success('Song added to playlist!')
      if (selectedPlaylist?._id === playlistId) {
        setSelectedPlaylist(res.data)
      }
      fetchPlaylists()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add song to playlist')
    }
  }

  const removeSongFromPlaylist = async (playlistId, songId) => {
    try {
      const res = await api.delete(`/music/playlists/${playlistId}/songs/${songId}`)
      toast.success('Song removed from playlist')
      setSelectedPlaylist(res.data)
      fetchPlaylists()
      removeFromQueue(songId)
    } catch (err) {
      toast.error('Failed to remove song')
    }
  }

  // Share Playlist trigger
  const handleSharePlaylist = (playlist) => {
    const url = `${window.location.origin}/playlist?id=${playlist._id}`
    navigator.clipboard.writeText(url)
    toast.success('Public playlist share link copied to clipboard! 🔗')
  }

  const EMOTION_EMOJIS = { Happy: '😊', Sad: '😢', Energetic: '⚡', Relaxed: '🍃', Stressed: '🤯', Angry: '😠' }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col pb-32 overflow-y-auto">

        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-3">
            <Link to="/dashboard" className="p-2 bg-white/5 border border-white/5 rounded-xl hover:text-pink-400 transition-colors">
              <ArrowLeft size={16} />
            </Link>
            <div>
              <h1 className="text-3xl font-extrabold text-white tracking-tight glow-text">{t('playlists.title', 'Emotion Playlists & Mixes')}</h1>
              <p className="text-slate-400 text-sm mt-1">
                {t('playlists.subtitle', 'Curated emotional journeys generated by AI or crafted by you')} · {mood} {EMOTION_EMOJIS[mood] || '🍃'} · {weather}
              </p>
            </div>
          </div>
          <LanguageSelector compact={true} />
        </div>

        {/* Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left Columns (Recommended & custom playlists navigation) */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Recommendations Row */}
            <GlassCard>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-white/5">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-amber-400 animate-pulse" />
                  <div>
                    <h3 className="text-sm font-bold text-white">AI Recommendations Vibe</h3>
                    <p className="text-[10px] text-slate-500">Fine-tune recommendations dynamically</p>
                  </div>
                </div>
                
                {/* Filters Row */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Mood Selector */}
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[8px] font-bold text-slate-500 uppercase tracking-wide">Mood</label>
                    <select
                      value={mood}
                      onChange={(e) => setMood(e.target.value)}
                      className="bg-[#0c0817]/80 border border-white/10 text-[10px] font-bold text-slate-300 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                    >
                      {['Happy', 'Sad', 'Romantic', 'Calm', 'Relaxed', 'Energetic', 'Excited', 'Angry', 'Motivational', 'Focus', 'Sleep', 'Party', 'Stressed'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>

                  {/* Language Selector */}
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[8px] font-bold text-slate-500 uppercase tracking-wide">Language</label>
                    <select
                      value={selectedLanguage}
                      onChange={(e) => setSelectedLanguage(e.target.value)}
                      className="bg-[#0c0817]/80 border border-white/10 text-[10px] font-bold text-slate-300 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                    >
                      <option value="All">All Languages</option>
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Telugu">Telugu</option>
                      <option value="Tamil">Tamil</option>
                      <option value="Malayalam">Malayalam</option>
                      <option value="Kannada">Kannada</option>
                      <option value="Korean">Korean</option>
                      <option value="Punjabi">Punjabi</option>
                      <option value="none">International / Spotify Chart</option>
                    </select>
                  </div>

                  {/* Weather Selector */}
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[8px] font-bold text-slate-500 uppercase tracking-wide">Weather</label>
                    <select
                      value={weather}
                      onChange={(e) => setWeather(e.target.value)}
                      className="bg-[#0c0817]/80 border border-white/10 text-[10px] font-bold text-slate-300 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                    >
                      {['Sunny', 'Rainy', 'Cloudy', 'Snowy'].map(w => (
                        <option key={w} value={w}>{w}</option>
                      ))}
                    </select>
                  </div>

                  {/* Genre Selector */}
                  <div className="flex flex-col gap-0.5">
                    <label className="text-[8px] font-bold text-slate-500 uppercase tracking-wide">Genre</label>
                    <select
                      value={selectedGenre}
                      onChange={(e) => setSelectedGenre(e.target.value)}
                      className="bg-[#0c0817]/80 border border-white/10 text-[10px] font-bold text-slate-300 rounded-lg px-2.5 py-1.5 cursor-pointer focus:outline-none focus:border-pink-500/50"
                    >
                      <option value="All">All Genres</option>
                      {['Pop', 'Rock', 'Hip-Hop', 'Rap', 'Classical', 'Indie', 'Folk', 'Jazz', 'Blues', 'Electronic', 'EDM', 'Dance', 'Devotional', 'Melody', 'Romantic', 'Soundtrack', 'Lo-fi', 'Metal', 'Country', 'Reggae', 'R&B', 'Instrumental', 'Acoustic', 'Ambient'].map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {recLoading ? (
                <div className="py-12 flex items-center justify-center">
                  <LoadingSpinner size="md" />
                </div>
              ) : recommendedTracks.length === 0 ? (
                <p className="text-xs text-slate-500 py-6 text-center">No AI recommendations found. Seed your database!</p>
              ) : (
                <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                  {recommendedTracks.map(track => {
                    const active = currentSong?._id === track._id || (currentSong?.title === track.title && currentSong?.artist === track.artist)
                    const isFav = favorites.includes(track._id)
                    const isSearching = searchingSongId === (track._id || track.id || track.title)
                    return (
                      <div
                        key={track._id}
                        onClick={() => handlePlayTrack(track, recommendedTracks)}
                        className={`flex items-center gap-3 p-2.5 rounded-xl hover:bg-white/5 transition-all cursor-pointer group ${
                          active ? 'bg-pink-500/10 border border-pink-500/20' : 'border border-transparent'
                        }`}
                      >
                        <div className="relative w-9 h-9 flex-shrink-0">
                          <img
                            src={track.cover || DEFAULT_ALBUM_COVER}
                            alt={track.title}
                            onError={handleImageError}
                            className="w-full h-full rounded object-cover"
                          />
                          {isSearching && (
                            <div className="absolute inset-0 bg-black/70 rounded flex items-center justify-center">
                              <RefreshCw size={14} className="text-red-400 animate-spin" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className={`text-xs font-bold truncate ${active ? 'text-pink-400' : 'text-white'}`}>{track.title}</p>
                            {isSearching && (
                              <span className="text-[8px] bg-red-500/20 text-red-400 font-bold px-1.5 py-0.2 rounded-full flex items-center gap-0.5 animate-pulse">
                                Searching YouTube...
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] text-slate-500 truncate">
                            {track.artist} · <span className="text-slate-400">{track.genre}</span>
                          </p>
                        </div>

                        {active && isPlaying && !isSearching && (
                          <div className="flex items-end gap-0.5 h-3.5 mr-1 flex-shrink-0">
                            <div className="w-0.5 h-full bg-pink-500 animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
                            <div className="w-0.5 h-3/4 bg-pink-500 animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
                            <div className="w-0.5 h-1/2 bg-pink-500 animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
                          </div>
                        )}

                        {/* Open in YouTube Direct Button */}
                        <button
                          onClick={(e) => { e.stopPropagation(); openSongInYouTube ? openSongInYouTube(track) : window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${track.title} ${track.artist || ''} official audio`.trim())}`, '_blank', 'noopener,noreferrer'); }}
                          className="p-1 text-slate-500 hover:text-red-500 rounded hover:bg-white/5 transition-colors"
                          title="Open & watch on YouTube"
                        >
                          <ExternalLink size={14} />
                        </button>

                        {/* Add to Playlist selector */}
                        {myPlaylists.length > 0 && (
                          <div className="relative group/menu">
                            <button
                              onClick={(e) => { e.stopPropagation(); }}
                              className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white text-[10px] font-bold transition-all"
                            >
                              + Add To
                            </button>
                            <div className="absolute right-0 top-7 hidden group-hover/menu:block bg-[#0e081c] border border-white/10 rounded-xl p-1.5 shadow-xl z-20 min-w-[130px]">
                              {myPlaylists.map(pl => (
                                <button
                                  key={pl._id}
                                  onClick={(e) => { e.stopPropagation(); addSongToPlaylist(pl._id, track._id); }}
                                  className="w-full text-left text-[10px] text-slate-300 hover:text-white hover:bg-white/5 py-1.5 px-2 rounded-lg font-medium"
                                >
                                  {pl.name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        <button
                          onClick={(e) => { e.stopPropagation(); addToQueue(track); }}
                          className="p-1 text-slate-500 hover:text-white rounded hover:bg-white/5"
                          title="Add to play queue"
                        >
                          <Plus size={14} />
                        </button>

                        <button
                          onClick={(e) => { e.stopPropagation(); handleFavoriteClick(track._id); }}
                          className="p-1 text-slate-500 hover:text-rose-500"
                        >
                          <Heart size={14} fill={isFav ? '#f43f5e' : 'none'} className={isFav ? 'text-rose-500' : ''} />
                        </button>
                        <span className="text-[10px] text-slate-500 font-bold">{track.duration}</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </GlassCard>

            {/* Custom Playlists lists */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* My Playlists list */}
              <GlassCard>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <ListMusic size={16} className="text-pink-400" /> My Playlists
                  </h3>
                  <button
                    onClick={handleCreatePlaylistClick}
                    className="p-1 text-pink-400 hover:text-pink-300 transition-colors"
                  >
                    <PlusCircle size={18} />
                  </button>
                </div>

                {playlistsLoading ? (
                  <LoadingSpinner size="sm" />
                ) : myPlaylists.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No custom playlists yet. Create one!</p>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {myPlaylists.map(pl => (
                      <div
                        key={pl._id}
                        onClick={() => setSelectedPlaylist(pl)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border hover:bg-white/5 cursor-pointer transition-all ${
                          selectedPlaylist?._id === pl._id ? 'border-pink-500/30 bg-pink-500/[0.02]' : 'border-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{pl.name}</p>
                          <p className="text-[10px] text-slate-500">{pl.songs?.length || 0} tracks</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {pl.isPublic ? <Globe size={12} className="text-slate-500" /> : <Lock size={12} className="text-slate-500" />}
                          <button
                            onClick={(e) => { e.stopPropagation(); handleDeletePlaylist(pl._id); }}
                            className="p-1 text-slate-500 hover:text-rose-500 rounded hover:bg-white/5"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              {/* Public Playlists list */}
              <GlassCard>
                <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <Globe size={16} className="text-emerald-400" /> Public Playlists
                </h3>
                {playlistsLoading ? (
                  <LoadingSpinner size="sm" />
                ) : publicPlaylists.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">No public playlists available.</p>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {publicPlaylists.map(pl => (
                      <div
                        key={pl._id}
                        onClick={() => setSelectedPlaylist(pl)}
                        className={`flex items-center justify-between p-2.5 rounded-xl border hover:bg-white/5 cursor-pointer transition-all ${
                          selectedPlaylist?._id === pl._id ? 'border-emerald-500/30 bg-emerald-500/[0.02]' : 'border-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{pl.name}</p>
                          <p className="text-[10px] text-slate-500">By {pl.user?.name || 'User'} · {pl.songs?.length || 0} tracks</p>
                        </div>
                        <Globe size={12} className="text-emerald-500 flex-shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

            </div>

          </div>

          {/* Right Column: Selected Playlist Inspector */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Playlist Inspector */}
            <GlassCard className="border border-purple-500/10">
              {selectedPlaylist ? (
                <>
                  <div className="flex justify-between items-start mb-4">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-bold text-white truncate">{selectedPlaylist.name}</h3>
                      <p className="text-[10px] text-slate-500 mt-0.5 whitespace-pre-wrap">{selectedPlaylist.description || 'No description provided.'}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <span className="text-[10px] bg-purple-500/10 text-purple-400 border border-purple-500/15 font-bold px-2 py-0.5 rounded">
                        {selectedPlaylist.songs?.length || 0} Tracks
                      </span>
                      {selectedPlaylist.isPublic && (
                        <button
                          onClick={() => handleSharePlaylist(selectedPlaylist)}
                          className="text-[10px] text-pink-400 hover:text-pink-300 font-bold flex items-center gap-1 mt-0.5 bg-white/5 py-1 px-2 rounded-lg border border-white/5 hover:bg-white/10"
                        >
                          <Share2 size={10} /> Share
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto pr-1">
                    {selectedPlaylist.songs && selectedPlaylist.songs.length > 0 ? (
                      selectedPlaylist.songs.map((song, sIdx) => {
                        const active = currentSong?._id === song._id || (currentSong?.title === song.title && currentSong?.artist === song.artist)
                        const isSearching = searchingSongId === (song._id || song.id || song.title)
                        return (
                          <div
                            key={song._id + '-' + sIdx}
                            onClick={() => handlePlayTrack(song, selectedPlaylist.songs)}
                            className={`flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/5 cursor-pointer group ${
                              active ? 'bg-pink-500/5 text-pink-400' : 'text-slate-300'
                            }`}
                          >
                            <div className="relative w-8 h-8 flex-shrink-0">
                              <img
                                src={song.cover || DEFAULT_ALBUM_COVER}
                                alt={song.title}
                                onError={handleImageError}
                                className="w-full h-full rounded object-cover"
                              />
                              {isSearching && (
                                <div className="absolute inset-0 bg-black/70 rounded flex items-center justify-center">
                                  <RefreshCw size={12} className="text-red-400 animate-spin" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className={`text-xs font-bold truncate ${active ? 'text-pink-400' : 'text-white'}`}>{song.title}</p>
                                {isSearching && (
                                  <span className="text-[7px] bg-red-500/20 text-red-400 font-bold px-1 rounded animate-pulse">
                                    Searching...
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-500 truncate">
                                {song.artist}
                              </p>
                            </div>

                            {active && isPlaying && !isSearching && (
                              <div className="flex items-end gap-0.5 h-3 mr-1 flex-shrink-0">
                                <div className="w-0.5 h-full bg-pink-500 animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
                                <div className="w-0.5 h-3/4 bg-pink-500 animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
                                <div className="w-0.5 h-1/2 bg-pink-500 animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
                              </div>
                            )}

                            {/* Open in YouTube Direct Button */}
                            <button
                              onClick={(e) => { e.stopPropagation(); openSongInYouTube ? openSongInYouTube(song) : window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${song.title} ${song.artist || ''} official audio`.trim())}`, '_blank', 'noopener,noreferrer'); }}
                              className="p-1 text-slate-500 hover:text-red-500 rounded hover:bg-white/5 transition-colors"
                              title="Open on YouTube"
                            >
                              <ExternalLink size={12} />
                            </button>
                            
                            {/* Remove button if custom user playlist */}
                            {selectedPlaylist.user?._id === user?._id || selectedPlaylist.user === user?._id ? (
                              <button
                                onClick={(e) => { e.stopPropagation(); removeSongFromPlaylist(selectedPlaylist._id, song._id); }}
                                className="p-1 text-slate-600 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 size={12} />
                              </button>
                            ) : null}
                          </div>
                        )
                      })
                    ) : (
                      <p className="text-xs text-slate-500 text-center py-8">This playlist has no songs yet. Add songs from recommendations or search lists.</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="py-16 text-center text-slate-500">
                  <ListMusic size={36} className="mx-auto mb-2 text-slate-700" />
                  <p className="text-xs font-bold">Select a playlist to inspect tracks</p>
                </div>
              )}
            </GlassCard>

          </div>

        </div>

      </main>

      {/* Create Playlist Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="glass-card w-full max-w-sm p-6 border border-pink-500/20 relative bg-[#0e081c]">
            <h3 className="text-lg font-bold text-white mb-4">Create New Playlist</h3>

            <form onSubmit={handleCreatePlaylistSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Playlist Name</label>
                <input
                  type="text"
                  value={playlistForm.name}
                  onChange={e => setPlaylistForm(p => ({ ...p, name: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="e.g. Rainy Morning Vibes"
                  required
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Description</label>
                <textarea
                  value={playlistForm.description}
                  onChange={e => setPlaylistForm(p => ({ ...p, description: e.target.value }))}
                  className="input-field text-sm h-20 resize-none"
                  placeholder="Tell us what this vibe feels like..."
                />
              </div>

              <div className="flex items-center gap-2 py-1">
                <input
                  type="checkbox"
                  id="isPublic"
                  checked={playlistForm.isPublic}
                  onChange={e => setPlaylistForm(p => ({ ...p, isPublic: e.target.checked }))}
                  className="rounded border-white/10 bg-white/5 accent-pink-500 w-4 h-4 cursor-pointer"
                />
                <label htmlFor="isPublic" className="text-xs text-slate-400 cursor-pointer select-none font-medium">
                  Make Playlist Public (Everyone can listen)
                </label>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-secondary flex-1 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary flex-1 py-2 font-bold"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <AuthBlockerModal isOpen={showAuthBlocker} onClose={() => setShowAuthBlocker(false)} />
    </div>
  )

  // Helper to resolve pl user verification safely
  function plUserCheck(pl) {
    if (typeof pl.user === 'object') return pl.user._id
    return pl.user
  }
}
