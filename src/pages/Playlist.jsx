import { useLocation, Link } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import { Play, Sparkles, AlertCircle, ArrowLeft } from 'lucide-react'

const MOCK_SONGS = [
  { _id: '1', title: 'Summer Chillout Breeze', artist: 'Lofi Dreamer', duration: '2:45', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop' },
  { _id: '2', title: 'Cybernetic Neon Sparks', artist: 'Synthwave Engine', duration: '3:12', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=300&h=300&fit=crop' },
  { _id: '3', title: 'Acoustic Raindrops', artist: 'Mellow Vibe', duration: '3:01', mood: 'Sad', cover: 'https://images.unsplash.com/photo-1486591978090-58e619d37fe7?w=300&h=300&fit=crop' },
  { _id: '4', title: 'Upbeat Funk Groove', artist: 'Brass Collective', duration: '2:56', mood: 'Happy', cover: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=300&h=300&fit=crop' },
  { _id: '5', title: 'Starlight Meditation', artist: 'Ambient Guru', duration: '4:20', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=300&h=300&fit=crop' },
  { _id: '6', title: 'Adrenaline Overdrive', artist: 'Retro Future', duration: '3:35', mood: 'Energetic', cover: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop' },
]

export default function Playlist() {
  const location = useLocation()
  const mood = location.state?.mood || 'Relaxed'
  const weather = location.state?.weather || 'Sunny'

  const filtered = MOCK_SONGS.filter(s => s.mood.toLowerCase() === mood.toLowerCase())

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-4xl overflow-y-auto">
        <div className="mb-6 flex items-center gap-3">
          <Link to="/detect" className="p-2 glass rounded-lg hover:text-pink-400 transition-colors">
            <ArrowLeft size={16} />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Sparkles size={24} className="text-pink-400" /> Recommended Playlist
            </h1>
            <p className="text-slate-400 text-sm mt-1">AI Curated soundtrack based on active inputs</p>
          </div>
        </div>

        {/* Input indicators */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-gradient-to-r from-purple-950/20 to-pink-950/15 border border-purple-500/10 rounded-2xl">
            <span className="text-xs text-slate-500 block uppercase tracking-wider font-semibold">Active Mood Mode</span>
            <span className="text-lg font-bold text-pink-400 mt-1 block">{mood}</span>
          </div>
          <div className="p-4 bg-gradient-to-r from-purple-950/20 to-pink-950/15 border border-purple-500/10 rounded-2xl">
            <span className="text-xs text-slate-500 block uppercase tracking-wider font-semibold">Ambient Climate</span>
            <span className="text-lg font-bold text-white mt-1 block">{weather}</span>
          </div>
        </div>

        {/* Playlist layout */}
        <GlassCard>
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/5">
            <h2 className="text-white font-semibold text-sm">Suggested Tracks ({filtered.length})</h2>
          </div>
          {filtered.length === 0 ? (
            <div className="text-center py-10">
              <AlertCircle size={32} className="text-slate-600 mx-auto mb-2" />
              <p className="text-slate-400 text-sm">No songs specifically matched this mood.</p>
              <p className="text-slate-500 text-xs mt-1">Try another emotion modality scanning.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((s, index) => (
                <div key={s._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                  <span className="text-sm font-bold text-slate-500 w-4">{index + 1}</span>
                  <img src={s.cover} alt={s.title} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{s.title}</p>
                    <p className="text-xs text-slate-500 truncate">{s.artist}</p>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">{s.duration}</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </main>
    </div>
  )
}
