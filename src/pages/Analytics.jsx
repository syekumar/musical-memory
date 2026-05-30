import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import { BarChart2, Activity, PieChart, TrendingUp } from 'lucide-react'

const DUMMY_HISTORY = [
  { date: 'Mon', Happy: 40, Sad: 10, Energetic: 30, Relaxed: 20 },
  { date: 'Tue', Happy: 20, Sad: 30, Energetic: 40, Relaxed: 10 },
  { date: 'Wed', Happy: 50, Sad: 5, Energetic: 25, Relaxed: 20 },
  { date: 'Thu', Happy: 30, Sad: 15, Energetic: 10, Relaxed: 45 },
  { date: 'Fri', Happy: 60, Sad: 0, Energetic: 30, Relaxed: 10 },
  { date: 'Sat', Happy: 70, Sad: 5, Energetic: 10, Relaxed: 15 },
  { date: 'Sun', Happy: 45, Sad: 10, Energetic: 20, Relaxed: 25 },
]

export default function Analytics() {
  const categories = [
    { label: 'Relaxed', value: 35, color: 'emerald' },
    { label: 'Happy', value: 28, color: 'pink' },
    { label: 'Energetic', value: 20, color: 'purple' },
    { label: 'Sad', value: 12, color: 'blue' },
    { label: 'Stressed', value: 5, color: 'amber' },
  ]

  const colorMap = {
    emerald: 'bg-emerald-500 from-emerald-500 to-emerald-300 text-emerald-400',
    pink: 'bg-pink-500 from-pink-500 to-pink-300 text-pink-400',
    purple: 'bg-purple-500 from-purple-500 to-purple-300 text-purple-400',
    blue: 'bg-blue-500 from-blue-500 to-blue-300 text-blue-400',
    amber: 'bg-amber-500 from-amber-500 to-amber-300 text-amber-400',
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-4xl overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BarChart2 size={24} className="text-pink-400" /> Mood Analytics
          </h1>
          <p className="text-slate-400 text-sm mt-1">Analytics on your mental rhythm and song choices</p>
        </div>

        {/* Top KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Mood Tracked', val: '42 times', change: 'This month' },
            { label: 'Dominant Mood', val: 'Relaxed', change: '35% of choices' },
            { label: 'Acoustic Matches', val: '94.2%', change: '+1.5% accuracy' },
            { label: 'Songs Streamed', val: '184', change: 'Lofi & Ambient' },
          ].map(({ label, val, change }) => (
            <GlassCard key={label} className="!p-4">
              <p className="text-xs text-slate-500 font-semibold uppercase">{label}</p>
              <p className="text-xl font-extrabold text-white mt-1">{val}</p>
              <p className="text-xs text-pink-400 mt-1 font-semibold">{change}</p>
            </GlassCard>
          ))}
        </div>

        {/* Mood Distribution */}
        <GlassCard className="mb-6">
          <h3 className="text-sm font-semibold text-white mb-5 flex items-center gap-2">
            <PieChart size={16} className="text-pink-400" /> Overall Mood Distribution
          </h3>
          <div className="space-y-4">
            {categories.map(c => (
              <div key={c.label}>
                <div className="flex justify-between items-center text-xs mb-1.5 font-semibold text-slate-400">
                  <span>{c.label}</span>
                  <span className={`text-${c.color}-400`}>{c.value}%</span>
                </div>
                <div className="w-full bg-slate-800/80 rounded-full h-2">
                  <div className={`h-2 rounded-full bg-gradient-to-r ${colorMap[c.color]}`}
                    style={{ width: `${c.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Weekly Activity */}
        <GlassCard>
          <h3 className="text-sm font-semibold text-white mb-6 flex items-center gap-2">
            <Activity size={16} className="text-pink-400" /> Weekly Mood Frequency
          </h3>
          <div className="flex items-end gap-2 h-44">
            {DUMMY_HISTORY.map(h => {
              const total = h.Happy + h.Sad + h.Energetic + h.Relaxed
              return (
                <div key={h.date} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full bg-slate-800/50 rounded-t-lg overflow-hidden flex flex-col justify-end" style={{ height: 140 }}>
                    <div className="bg-pink-500 opacity-90" style={{ height: `${(h.Happy / total) * 100}%` }} title="Happy" />
                    <div className="bg-purple-500 opacity-80" style={{ height: `${(h.Energetic / total) * 100}%` }} title="Energetic" />
                    <div className="bg-emerald-500 opacity-70" style={{ height: `${(h.Relaxed / total) * 100}%` }} title="Relaxed" />
                    <div className="bg-blue-500 opacity-60" style={{ height: `${(h.Sad / total) * 100}%` }} title="Sad" />
                  </div>
                  <span className="text-xs text-slate-500 font-semibold">{h.date}</span>
                </div>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-6 pt-4 border-t border-white/5 text-xs text-slate-400">
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-pink-500 rounded-sm" /> Happy</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-purple-500 rounded-sm" /> Energetic</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-emerald-500 rounded-sm" /> Relaxed</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-3 bg-blue-500 rounded-sm" /> Sad</div>
          </div>
        </GlassCard>
      </main>
    </div>
  )
}
