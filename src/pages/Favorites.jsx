import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import { Heart, Trash2, Play } from 'lucide-react'

const MOCK_FAVORITES = [
  { _id: '1', title: 'Summer Chillout Breeze', artist: 'Lofi Dreamer', duration: '2:45', mood: 'Relaxed', cover: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=300&h=300&fit=crop' },
  { _id: '3', title: 'Acoustic Raindrops', artist: 'Mellow Vibe', duration: '3:01', mood: 'Sad', cover: 'https://images.unsplash.com/photo-1486591978090-58e619d37fe7?w=300&h=300&fit=crop' },
]

export default function Favorites() {
  const [songs, setSongs] = useState(MOCK_FAVORITES)

  const removeFav = (id) => {
    setSongs(p => p.filter(s => s._id !== id))
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-4xl overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Heart size={24} className="text-pink-400" /> Favorites Collection
          </h1>
          <p className="text-slate-400 text-sm mt-1">Your personal collection of liked tracks</p>
        </div>

        <GlassCard>
          {songs.length === 0 ? (
            <div className="text-center py-16">
              <Heart size={44} className="text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">No favorite tracks saved yet.</p>
              <p className="text-slate-500 text-xs mt-1">Click the heart icon on any music card to save songs here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {songs.map((s, index) => (
                <div key={s._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
                  <span className="text-sm font-bold text-slate-500 w-4">{index + 1}</span>
                  <img src={s.cover} alt={s.title} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-white font-medium truncate">{s.title}</p>
                    <p className="text-xs text-slate-500 truncate">{s.artist} · <span className="text-pink-400">{s.mood}</span></p>
                  </div>
                  <button onClick={() => removeFav(s._id)} className="p-2 text-slate-500 hover:text-red-400 rounded-lg hover:bg-white/5 transition-colors">
                    <Trash2 size={16} />
                  </button>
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
