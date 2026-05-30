import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { musicService } from '../services/musicService'
import { Camera, Keyboard, CloudRain, Heart, Sparkles, RefreshCw } from 'lucide-react'

const MOODS = ['Happy', 'Sad', 'Energetic', 'Relaxed', 'Stressed', 'Angry']
const EMOTION_EMOJIS = {
  Happy: '😊',
  Sad: '😢',
  Energetic: '⚡',
  Relaxed: '🍃',
  Stressed: '🤯',
  Angry: '😠'
}

export default function MoodDetection() {
  const [activeTab, setActiveTab] = useState('face')
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState(null)

  const [typedText, setTypedText] = useState('')
  const [typingStats, setTypingStats] = useState({ wpm: 0, sentiment: 'Neutral' })

  const [weather, setWeather] = useState({ temp: 22, condition: 'Sunny', city: 'London' })

  const [pulse, setPulse] = useState(72)
  const [recordingPulse, setRecordingPulse] = useState(false)

  const { toast } = useToast()
  const navigate = useNavigate()

  // Face scan simulation
  const startFaceScan = () => {
    setScanning(true)
    setScanResult(null)

    setTimeout(() => {
      const randomMood = MOODS[Math.floor(Math.random() * MOODS.length)]
      setScanResult(randomMood)
      setScanning(false)
      toast.success(`Face scanner detected: ${randomMood}!`)
    }, 2500)
  }

  // Typing sentiment
  useEffect(() => {
    if (!typedText.trim()) return

    const timer = setTimeout(() => {
      const words = typedText.split(/\s+/).filter(Boolean).length
      const wpm = Math.min(Math.round((words / 10) * 60), 120)

      let sentiment = 'Relaxed'
      const lower = typedText.toLowerCase()

      if (lower.includes('happy') || lower.includes('love') || lower.includes('great') || lower.includes('excited')) {
        sentiment = 'Happy'
      } else if (lower.includes('sad') || lower.includes('cry') || lower.includes('lonely') || lower.includes('bad')) {
        sentiment = 'Sad'
      } else if (lower.includes('hurry') || lower.includes('fast') || lower.includes('stress')) {
        sentiment = 'Stressed'
      } else if (lower.includes('angry') || lower.includes('hate') || lower.includes('mad')) {
        sentiment = 'Angry'
      } else if (words > 15) {
        sentiment = 'Energetic'
      }

      setTypingStats({ wpm, sentiment })
    }, 800)

    return () => clearTimeout(timer)
  }, [typedText])

  // Pulse simulation
  const startPulseScan = () => {
    setRecordingPulse(true)

    let count = 0
    const interval = setInterval(() => {
      setPulse(p => p + (Math.random() > 0.5 ? 1 : -1))
      count++

      if (count >= 15) {
        clearInterval(interval)
        setRecordingPulse(false)
        toast.success('Heart rate scanned!')
      }
    }, 200)
  }

  const getHeartMood = () => {
    if (pulse > 85) return 'Energetic'
    if (pulse < 65) return 'Relaxed'
    return 'Neutral'
  }

  const handleGenerate = async () => {
    let finalMood = 'Relaxed'

    if (activeTab === 'face' && scanResult) finalMood = scanResult
    if (activeTab === 'typing') finalMood = typingStats.sentiment
    if (activeTab === 'weather') {
      finalMood =
        weather.condition === 'Rainy' || weather.condition === 'Snowy'
          ? 'Sad'
          : 'Happy'
    }
    if (activeTab === 'heart') {
      const hm = getHeartMood()
      finalMood = hm === 'Neutral' ? 'Relaxed' : hm
    }

    toast.info(`Generating ${finalMood} playlist…`)

    try {
      await musicService.logMood({
        mood: finalMood,
        weather: weather.condition,
        heartRate: pulse
      })
    } catch {}

    navigate('/playlist', {
      state: { mood: finalMood, weather: weather.condition }
    })
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <main className="flex-1 p-6 lg:p-8 max-w-4xl overflow-y-auto">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Camera size={24} className="text-pink-400" />
          Mood Detection Cockpit
        </h1>

        {/* Tabs */}
        <div className="flex gap-2 mt-6">
          {[
            { id: 'face', label: 'Face', icon: Camera },
            { id: 'typing', label: 'Typing', icon: Keyboard },
            { id: 'weather', label: 'Weather', icon: CloudRain },
            { id: 'heart', label: 'Heart', icon: Heart }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                activeTab === t.id
                  ? 'bg-pink-500 text-white'
                  : 'text-slate-400'
              }`}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {/* FACE */}
        {activeTab === 'face' && (
          <GlassCard className="mt-6 text-center">
            {scanning ? (
              <LoadingSpinner text="Scanning face..." />
            ) : scanResult ? (
              <div className="text-5xl">
                {EMOTION_EMOJIS[scanResult]} {scanResult}
              </div>
            ) : (
              <p className="text-slate-400">Start scanning your face</p>
            )}

            <button onClick={startFaceScan} className="btn-primary mt-4">
              Scan Face
            </button>
          </GlassCard>
        )}

        {/* TYPING */}
        {activeTab === 'typing' && (
          <GlassCard className="mt-6">
            <textarea
              value={typedText}
              onChange={e => setTypedText(e.target.value)}
              className="input-field w-full h-24"
              placeholder="Type something..."
            />

            <p className="text-sm text-slate-400 mt-2">
              Mood: {typingStats.sentiment} {EMOTION_EMOJIS[typingStats.sentiment]}
            </p>
          </GlassCard>
        )}

        {/* WEATHER */}
        {activeTab === 'weather' && (
          <GlassCard className="mt-6">
            <p className="text-white mb-2">Simulate Weather</p>

            {/* FIXED: removed broken label/option */}
            <div className="flex gap-2">
              {['Sunny', 'Rainy', 'Cloudy', 'Snowy'].map(c => (
                <button
                  key={c}
                  onClick={() => setWeather(w => ({ ...w, condition: c }))}
                  className={`px-3 py-2 rounded ${
                    weather.condition === c
                      ? 'bg-pink-500 text-white'
                      : 'text-slate-400'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <p className="mt-4 text-slate-400">
              {weather.city} - {weather.condition}
            </p>
          </GlassCard>
        )}

        {/* HEART */}
        {activeTab === 'heart' && (
          <GlassCard className="mt-6 text-center">
            <p className="text-3xl text-white">{pulse} BPM</p>

            <button
              onClick={startPulseScan}
              className="btn-primary mt-4"
              disabled={recordingPulse}
            >
              {recordingPulse ? 'Scanning...' : 'Start Scan'}
            </button>
          </GlassCard>
        )}

        {/* GENERATE */}
        <div className="mt-8 text-right">
          <button onClick={handleGenerate} className="btn-primary">
            <Sparkles size={16} />
            Generate Playlist
          </button>
        </div>
      </main>
    </div>
  )
}