import { Link } from 'react-router-dom'
import { Music, Play, Camera, Cpu, CloudRain, Heart } from 'lucide-react'

export default function Landing() {
  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Header */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/5 bg-[#040209]/80">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center">
              <Music size={16} className="text-white" />
            </div>
            <span className="text-lg font-bold glow-text">MoodMusic AI</span>
          </div>
          <div className="flex gap-4">
            <Link to="/login" className="btn-secondary text-sm py-2 px-4">Login</Link>
            <Link to="/register" className="btn-primary text-sm py-2 px-4">Sign Up</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center pt-32 pb-16 px-4 text-center">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 glass border border-pink-500/20 rounded-full text-xs text-pink-400 font-medium mb-6">
            <span className="w-2 h-2 bg-pink-500 rounded-full animate-ping" />
            Adaptive Music Intelligence
          </div>
          <h1 className="text-4xl md:text-7xl font-extrabold mb-6 leading-tight">
            <span className="text-white">Your Mood, Your</span>
            <br />
            <span className="glow-text">Perfect Soundtrack</span>
          </h1>
          <p className="text-base md:text-lg text-slate-400 max-w-xl mx-auto mb-8 leading-relaxed">
            MoodMusic AI detects your face expressions, typing dynamics, weather, and simulated heart rate to curate personalized playlists.
          </p>
          <div className="flex justify-center gap-4">
            <Link to="/register" className="btn-primary flex items-center gap-2 text-base py-3 px-8">
              Get Started <Play size={16} fill="white" />
            </Link>
          </div>
        </div>

        {/* Features list */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 max-w-6xl mx-auto mt-20">
          {[
            { icon: Camera, title: 'Face Expression', desc: 'Analyzes emotion using real-time webcam facial scans.' },
            { icon: Cpu, title: 'Typing Mood', desc: 'Measures typing speed and sentiment dynamically.' },
            { icon: CloudRain, title: 'Weather Feed', desc: 'Matches acoustic atmosphere with local weather conditions.' },
            { icon: Heart, title: 'Heart Rate Scan', desc: 'Simulates biometric heart rate logs for deep relaxation.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="glass-card p-6 text-left group">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-center mb-4 text-pink-400 group-hover:border-pink-500/50">
                <Icon size={20} />
              </div>
              <h3 className="text-white font-semibold text-sm mb-2">{title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/5 py-6 text-center text-xs text-slate-600">
        © 2024 MoodMusic AI · Reactive Music Player
      </footer>
    </div>
  )
}
