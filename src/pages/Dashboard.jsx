import { useState, useEffect, useRef } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { musicService } from '../services/musicService'
import {
  Play, Pause, SkipForward, SkipBack, Volume2, Search,
  Heart, Disc, ListMusic, Shuffle, Repeat, Sparkles
} from 'lucide-react'

// Royalty-free loopable instrumentals
const MOCK_SONGS = [
  { _id: '1', title: 'Summer Chillout Breeze', artist: 'Lofi Dreamer', duration: '2:45', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { _id: '2', title: 'Cybernetic Neon Sparks', artist: 'Synthwave Engine', duration: '3:12', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { _id: '3', title: 'Acoustic Raindrops', artist: 'Mellow Vibe', duration: '3:01', mood: 'Sad', cover: 'https://images.unsplash.com/photo-1486591978090-58e619d37fe7?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { _id: '4', title: 'Upbeat Funk Groove', artist: 'Brass Collective', duration: '2:56', mood: 'Happy', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
  { _id: '5', title: 'Starlight Meditation', artist: 'Ambient Guru', duration: '4:20', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3' },
  { _id: '6', title: 'Adrenaline Overdrive', artist: 'Retro Future', duration: '3:35', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3' },
]

export default function Dashboard() {
  const [songs, setSongs] = useState(MOCK_SONGS)
  const [search, setSearch] = useState('')
  const [favorites, setFavorites] = useState(['1', '3'])
  const [currentSong, setCurrentSong] = useState(MOCK_SONGS[0])
  const [isPlaying, setIsPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  
  // Audio state
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)

  const audioRef = useRef(new Audio(currentSong.url))
  const { toast } = useToast()

  // Track state changes when song changes
  useEffect(() => {
    audioRef.current.pause()
    audioRef.current = new Audio(currentSong.url)
    audioRef.current.volume = volume

    const onTimeUpdate = () => setCurrentTime(audioRef.current.currentTime)
    const onLoadedMetadata = () => setDuration(audioRef.current.duration)
    const onEnded = () => handleNext()

    audioRef.current.addEventListener('timeupdate', onTimeUpdate)
    audioRef.current.addEventListener('loadedmetadata', onLoadedMetadata)
    audioRef.current.addEventListener('ended', onEnded)

    if (isPlaying) {
      audioRef.current.play().catch(() => setIsPlaying(false))
    }

    return () => {
      audioRef.current.removeEventListener('timeupdate', onTimeUpdate)
      audioRef.current.removeEventListener('loadedmetadata', onLoadedMetadata)
      audioRef.current.removeEventListener('ended', onEnded)
      audioRef.current.pause()
    }
  }, [currentSong])

  const handlePlayPause = () => {
    if (isPlaying) {
      audioRef.current.pause()
    } else {
      audioRef.current.play().catch(() => {})
    }
    setIsPlaying(!isPlaying)
  }

  const handleNext = () => {
    const idx = songs.findIndex(s => s._id === currentSong._id)
    const nextIdx = (idx + 1) % songs.length
    setCurrentSong(songs[nextIdx])
  }

  const handlePrev = () => {
    const idx = songs.findIndex(s => s._id === currentSong._id)
    const prevIdx = (idx - 1 + songs.length) % songs.length
    setCurrentSong(songs[prevIdx])
  }

  const toggleFav = (id) => {
    if (favorites.includes(id)) {
      setFavorites(p => p.filter(x => x !== id))
      toast.success('Removed from Favorites')
    } else {
      setFavorites(p => [...p, id])
      toast.success('Added to Favorites')
    }
  }

  const handleTimeChange = (e) => {
    const val = parseFloat(e.target.value)
    audioRef.current.currentTime = val
    setCurrentTime(val)
  }

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value)
    audioRef.current.volume = val
    setVolume(val)
  }

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00'
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const filtered = songs.filter(s =>
    s.title.toLowerCase().includes(search.toLowerCase()) ||
    s.artist.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col pb-32 overflow-y-auto">
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Music Dashboard</h1>
            <p className="text-slate-400 text-sm mt-1">Discover customized mood music matching your state</p>
          </div>
          <div className="relative w-full md:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              className="input-field pl-10 text-sm" placeholder="Search songs, artists…" />
          </div>
        </div>

        {/* Music Feed Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Music Player Widget */}
          <GlassCard className="lg:col-span-1 flex flex-col items-center text-center !p-6 bg-gradient-to-b from-[#1c0e35]/35 to-black/40 border border-pink-500/20">
            <div className="relative w-48 h-48 rounded-2xl overflow-hidden mb-6 shadow-2xl group">
              <img src={currentSong.cover} alt={currentSong.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Disc size={44} className={`text-white ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s' }} />
              </div>
            </div>
            <h2 className="text-lg font-bold text-white truncate max-w-full">{currentSong.title}</h2>
            <p className="text-sm text-pink-400 font-medium mt-1">{currentSong.artist}</p>
            <span className="text-xs text-slate-500 px-3 py-1 bg-white/5 rounded-full border border-white/5 mt-3">{currentSong.mood}</span>

            {/* Progress track */}
            <div className="w-full mt-8">
              <input type="range" min="0" max={duration || 100} value={currentTime} onChange={handleTimeChange}
                className="w-full accent-pink-500 bg-slate-800 h-1 rounded-lg" />
              <div className="flex justify-between text-xs text-slate-500 mt-1">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Audio Controls */}
            <div className="flex items-center gap-6 mt-6">
              <button onClick={handlePrev} className="text-slate-400 hover:text-white transition-colors"><SkipBack size={20} /></button>
              <button onClick={handlePlayPause} className="w-12 h-12 bg-pink-500 hover:bg-pink-400 rounded-full flex items-center justify-center text-white transition-all shadow-lg hover:scale-105">
                {isPlaying ? <Pause size={20} fill="white" /> : <Play size={20} fill="white" className="ml-1" />}
              </button>
              <button onClick={handleNext} className="text-slate-400 hover:text-white transition-colors"><SkipForward size={20} /></button>
            </div>

            {/* Volume control */}
            <div className="flex items-center gap-3 w-full mt-6 px-4">
              <Volume2 size={16} className="text-slate-400" />
              <input type="range" min="0" max="1" step="0.05" value={volume} onChange={handleVolumeChange}
                className="flex-1 accent-pink-400 bg-slate-800 h-1 rounded-lg" />
            </div>
          </GlassCard>

          {/* Song list queue */}
          <GlassCard className="lg:col-span-2 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <ListMusic size={16} className="text-pink-400" /> Music Feed Queue
              </h3>
              <span className="text-xs text-slate-500 font-semibold">{filtered.length} Tracks</span>
            </div>
            <div className="space-y-1 overflow-y-auto flex-1 max-h-[360px]">
              {filtered.map(s => {
                const active = s._id === currentSong._id
                return (
                  <div key={s._id} className={`flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors cursor-pointer group
                    ${active ? 'bg-pink-500/10 border border-pink-500/20' : ''}`}
                    onClick={() => { setCurrentSong(s); setIsPlaying(true) }}>
                    <div className="relative w-10 h-10 rounded-lg overflow-hidden flex-shrink-0">
                      <img src={s.cover} alt={s.title} className="w-full h-full object-cover" />
                      {active && isPlaying && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-0.5">
                          <div className="equalizer-bar" style={{ animationDelay: '0.1s' }} />
                          <div className="equalizer-bar" style={{ animationDelay: '0.3s' }} />
                          <div className="equalizer-bar" style={{ animationDelay: '0.5s' }} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium truncate ${active ? 'text-pink-400 font-semibold' : 'text-white'}`}>{s.title}</p>
                      <p className="text-xs text-slate-500 truncate">{s.artist} · {s.mood}</p>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleFav(s._id) }}
                      className={`p-2 rounded-lg transition-colors text-slate-500 group-hover:opacity-100 opacity-80 hover:text-rose-500`}>
                      <Heart size={16} fill={favorites.includes(s._id) ? '#f43f5e' : 'none'} className={favorites.includes(s._id) ? 'text-rose-500' : ''} />
                    </button>
                    <span className="text-xs text-slate-500 flex-shrink-0 font-medium">{s.duration}</span>
                  </div>
                )
              })}
            </div>
          </GlassCard>
        </div>
      </main>
    </div>
  )
}
