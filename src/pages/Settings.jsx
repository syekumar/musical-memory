import { useState } from 'react'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import { useToast } from '../context/ToastContext'
import { Settings as SettingsIcon, Volume2, Shield, Eye, Save } from 'lucide-react'

export default function Settings() {
  const { toast } = useToast()
  const [pref, setPref] = useState({
    hifi: true, crossfade: false, autoScan: true, weatherSync: true
  })

  const toggle = (k) => setPref(p => ({ ...p, [k]: !p[k] }))

  const Toggle = ({ k }) => (
    <button onClick={() => toggle(k)}
      className={`relative w-11 h-6 rounded-full transition-colors duration-300 ${pref[k] ? 'bg-pink-500' : 'bg-slate-700'}`}>
      <span className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-300 ${pref[k] ? 'translate-x-5' : ''}`} />
    </button>
  )

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 max-w-xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <SettingsIcon size={24} className="text-pink-400" /> Settings
          </h1>
          <p className="text-slate-400 text-sm mt-1">Configure audio preferences and AI settings</p>
        </div>

        <div className="space-y-4">
          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <Volume2 size={16} className="text-pink-400" /> Audio Stream Settings
            </h3>
            {[
              { k: 'hifi', label: 'High Fidelity Streaming', desc: 'Enable lossless audio loops (uses more bandwidth)' },
              { k: 'crossfade', label: 'Crossfade tracks', desc: 'Smooth transition between songs' },
            ].map(({ k, label, desc }) => (
              <div key={k} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                <div>
                  <span className="text-sm text-white block">{label}</span>
                  <span className="text-xs text-slate-500 block mt-0.5">{desc}</span>
                </div>
                <Toggle k={k} />
              </div>
            ))}
          </GlassCard>

          <GlassCard>
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <Shield size={16} className="text-pink-400" /> Biometrics & Location
            </h3>
            {[
              { k: 'autoScan', label: 'Auto face scan', desc: 'Scan mood automatically on startup' },
              { k: 'weatherSync', label: 'Weather matching', desc: 'Sync local weather dynamically using browser location API' },
            ].map(({ k, label, desc }) => (
              <div key={k} className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
                <div>
                  <span className="text-sm text-white block">{label}</span>
                  <span className="text-xs text-slate-500 block mt-0.5">{desc}</span>
                </div>
                <Toggle k={k} />
              </div>
            ))}
          </GlassCard>

          <button onClick={() => toast.success('Settings saved!')} className="btn-primary flex items-center gap-2">
            <Save size={16} /> Save Preference
          </button>
        </div>
      </main>
    </div>
  )
}
