import { useState, useEffect } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useTranslation } from 'react-i18next'
import api from '../services/api'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import { BarChart2, Activity, PieChart, Play, Disc, Star, Sliders } from 'lucide-react'

export default function Analytics() {
  const { t } = useTranslation()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState(null)

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/music/stats')
        setStats(res.data)
      } catch (err) {
        console.error('Failed to load stats')
      } finally {
        setLoading(false)
      }
    }
    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 flex items-center justify-center bg-[#0a0614]">
          <LoadingSpinner size="lg" />
        </main>
      </div>
    )
  }

  // Calculate percentages for mood logs
  const totalLogs = stats?.moodLogs || 0
  const moodColors = {
    Happy: '#f59e0b',
    Sad: '#3b82f6',
    Energetic: '#ef4444',
    Relaxed: '#10b981',
    Calm: '#06b6d4',
    Romantic: '#ec4899',
    Motivational: '#8b5cf6',
    Focus: '#6366f1',
    Party: '#f43f5e',
    Sleep: '#64748b',
    Stressed: '#a855f7',
    Angry: '#dc2626'
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-5xl pb-32 overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold text-white tracking-tight glow-text flex items-center gap-2">
            <BarChart2 size={28} className="text-pink-400" /> {t('analytics.title', 'Mood & Listening Analytics')}
          </h1>
          <p className="text-slate-400 text-sm mt-1">{t('analytics.subtitle', 'AI-powered breakdown of your emotional listening patterns and vibe history')}</p>
        </div>

        {/* KPI Scorecard Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Songs catalog', val: stats?.songs || 0, desc: 'Tracks Available' },
            { label: 'Total Plays', val: stats?.totalPlays || 0, desc: 'Listening History count' },
            { label: 'Mood Logs', val: stats?.moodLogs || 0, desc: 'Detections recorded' },
            { label: 'Active Playlists', val: stats?.playlists || 0, desc: 'User created loops' },
          ].map(({ label, val, desc }) => (
            <GlassCard key={label} className="!p-4 bg-[#110a22]/40 border border-white/5">
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{label}</p>
              <p className="text-2xl font-black text-white mt-1.5">{val}</p>
              <p className="text-xs text-pink-400 mt-1 font-semibold">{desc}</p>
            </GlassCard>
          ))}
        </div>

        {/* Two-Column Analytics Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Left Side: Mood Detections & Genre Frequency */}
          <div className="space-y-6">
            
            {/* Mood Distribution */}
            <GlassCard>
              <h3 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
                <PieChart size={16} className="text-pink-400" /> Mood Detection Distribution
              </h3>
              
              {(!stats?.moodDistribution || stats.moodDistribution.length === 0) ? (
                <p className="text-xs text-slate-500 py-6 text-center">No mood detections logged yet.</p>
              ) : (
                <div className="space-y-4">
                  {stats.moodDistribution.map(m => {
                    const moodKey = m._id?.toLowerCase() || 'relaxed'
                    const percentage = totalLogs > 0 ? Math.round((m.count / totalLogs) * 100) : 0
                    const colorClass = moodColors[moodKey] || 'from-slate-500 to-slate-400 bg-slate-500 text-slate-400'
                    return (
                      <div key={m._id}>
                        <div className="flex justify-between items-center text-xs mb-1.5 font-bold text-slate-400">
                          <span className="capitalize">{m._id}</span>
                          <span>{percentage}% ({m.count} logs)</span>
                        </div>
                        <div className="w-full bg-slate-800/80 rounded-full h-2">
                          <div className={`h-2 rounded-full bg-gradient-to-r ${colorClass}`}
                            style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </GlassCard>

            {/* Popular Genres */}
            <GlassCard>
              <h3 className="text-sm font-bold text-white mb-5 flex items-center gap-2">
                <Sliders size={16} className="text-purple-400" /> Most Played Genres
              </h3>
              {(!stats?.mostPopularGenres || stats.mostPopularGenres.length === 0) ? (
                <p className="text-xs text-slate-500 py-6 text-center">No play history to evaluate genres.</p>
              ) : (
                <div className="space-y-4">
                  {stats.mostPopularGenres.map(g => (
                    <div key={g._id}>
                      <div className="flex justify-between items-center text-xs mb-1.5 font-bold text-slate-400">
                        <span>{g._id || 'Unknown'}</span>
                        <span className="text-purple-400">{g.count} plays</span>
                      </div>
                      <div className="w-full bg-slate-800/80 rounded-full h-2">
                        <div className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500"
                          style={{ width: `${Math.min(100, (g.count / (stats.totalPlays || 1)) * 100)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

          </div>

          {/* Right Side: Top Songs list */}
          <GlassCard className="border border-pink-500/10">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <Disc size={16} className="text-pink-400" /> Top Played Songs On Platform
            </h3>
            
            {(!stats?.mostPlayedSongs || stats.mostPlayedSongs.length === 0) ? (
              <p className="text-xs text-slate-500 py-12 text-center">No plays recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {stats.mostPlayedSongs.map((song, idx) => (
                  <div
                    key={song._id}
                    className="flex items-center gap-3.5 p-3 bg-white/[0.01] hover:bg-white/[0.04] border border-white/5 rounded-2xl transition-all"
                  >
                    <div className="w-8 h-8 rounded-xl bg-pink-500/10 text-pink-400 flex items-center justify-center font-black text-sm flex-shrink-0">
                      {idx + 1}
                    </div>
                    <img
                      src={song.cover || DEFAULT_ALBUM_COVER}
                      alt={song.title}
                      onError={handleImageError}
                      className="w-10 h-10 rounded-lg object-cover border border-white/10"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{song.title}</p>
                      <p className="text-[10px] text-slate-500 truncate">{song.artist}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-bold text-pink-400">{song.playCount || 0}</p>
                      <p className="text-[9px] text-slate-500 uppercase font-medium">Plays</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

        </div>
      </main>
    </div>
  )
}
