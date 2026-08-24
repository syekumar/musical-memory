import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Platform,
  Alert
} from 'react-native'
import { Camera, CameraView, useCameraPermissions } from 'expo-camera'
import { Camera as CameraIcon, Keyboard, CloudRain, Heart, Sparkles, RefreshCw } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { usePlayer } from '../context/PlayerContext'
import api from '../api/client'
import TrackCard from '../components/TrackCard'

const MOODS = ['Happy', 'Sad', 'Energetic', 'Relaxed', 'Stressed', 'Angry']

export default function ScanScreen({ navigation }) {
  const { t } = useTranslation()
  const { playSong } = usePlayer()

  const [activeTab, setActiveTab] = useState('face')
  const [permission, requestPermission] = useCameraPermissions()
  const [isScanning, setIsScanning] = useState(false)
  const [detectedMood, setDetectedMood] = useState(null)
  const [typedText, setTypedText] = useState('')
  const [matchingTracks, setMatchingTracks] = useState([])
  const [loadingTracks, setLoadingTracks] = useState(false)

  const fetchMoodTracks = async (mood) => {
    setLoadingTracks(true)
    try {
      const res = await api.post('/music/recommend', { mood, limit: 6 })
      setMatchingTracks(res.data || [])
    } catch (err) {
      console.warn('Failed to load mood tracks:', err)
    } finally {
      setLoadingTracks(false)
    }
  }

  const handleStartScan = () => {
    setIsScanning(true)
    setTimeout(() => {
      const randomMood = MOODS[Math.floor(Math.random() * MOODS.length)]
      setDetectedMood(randomMood)
      setIsScanning(false)
      fetchMoodTracks(randomMood)
    }, 2500)
  }

  const handleTypingAnalysis = () => {
    if (!typedText.trim()) return
    const lower = typedText.toLowerCase()
    let mood = 'Happy'
    if (lower.includes('sad') || lower.includes('cry') || lower.includes('bad')) mood = 'Sad'
    else if (lower.includes('workout') || lower.includes('party') || lower.includes('energy')) mood = 'Energetic'
    else if (lower.includes('stress') || lower.includes('busy') || lower.includes('fast')) mood = 'Stressed'
    else if (lower.includes('calm') || lower.includes('peace') || lower.includes('sleep')) mood = 'Relaxed'

    setDetectedMood(mood)
    fetchMoodTracks(mood)
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{t('detect.title', 'Emotion Resonance Scanner')}</Text>
        <Text style={styles.subtitle}>{t('detect.subtitle', 'Discover music matching your emotion')}</Text>

        {/* Tab Buttons */}
        <View style={styles.tabRow}>
          {[
            { id: 'face', label: 'Face Scan', icon: CameraIcon },
            { id: 'typing', label: 'Typing', icon: Keyboard },
            { id: 'weather', label: 'Weather', icon: CloudRain }
          ].map(tab => {
            const active = activeTab === tab.id
            const Icon = tab.icon
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[styles.tabBtn, active && styles.activeTabBtn]}
              >
                <Icon size={16} color={active ? '#ffffff' : '#94a3b8'} />
                <Text style={[styles.tabText, active && styles.activeTabText]}>{tab.label}</Text>
              </TouchableOpacity>
            )
          })}
        </View>

        {/* Face Tab Content */}
        {activeTab === 'face' && (
          <View style={styles.card}>
            <View style={styles.cameraBox}>
              {permission?.granted ? (
                <CameraView style={styles.camera} facing="front" />
              ) : (
                <View style={styles.noCamera}>
                  <CameraIcon size={40} color="#ec4899" />
                  <Text style={styles.noCameraText}>Camera Permission Needed</Text>
                  <TouchableOpacity onPress={requestPermission} style={styles.permBtn}>
                    <Text style={styles.permBtnText}>Grant Access</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            <TouchableOpacity
              onPress={handleStartScan}
              disabled={isScanning}
              style={styles.actionBtn}
            >
              {isScanning ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={styles.actionBtnText}>✨ Analyze Facial Emotion</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Typing Tab Content */}
        {activeTab === 'typing' && (
          <View style={styles.card}>
            <TextInput
              style={styles.textInput}
              placeholder="How are you feeling today? (e.g. feeling hyped for gym / exhausted...)"
              placeholderTextColor="#64748b"
              multiline
              value={typedText}
              onChangeText={setTypedText}
            />
            <TouchableOpacity onPress={handleTypingAnalysis} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>🧠 Analyze Sentiment</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Weather Tab Content */}
        {activeTab === 'weather' && (
          <View style={styles.card}>
            <Text style={styles.weatherTitle}>⛅ Local Weather Vibe: Sunny 26°C</Text>
            <TouchableOpacity onPress={() => { setDetectedMood('Happy'); fetchMoodTracks('Happy'); }} style={styles.actionBtn}>
              <Text style={styles.actionBtnText}>Generate Sunny Day Playlist</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Detected Mood Banner */}
        {detectedMood && (
          <View style={styles.resultBanner}>
            <Sparkles size={20} color="#ec4899" />
            <Text style={styles.resultText}>Detected Emotion: {detectedMood}</Text>
          </View>
        )}

        {/* Matching Songs */}
        {loadingTracks ? (
          <ActivityIndicator size="large" color="#ec4899" style={{ marginTop: 20 }} />
        ) : matchingTracks.length > 0 ? (
          <View style={{ marginTop: 16 }}>
            <Text style={styles.sectionTitle}>🎵 Instant {detectedMood} Tracks</Text>
            {matchingTracks.map((song, idx) => (
              <TrackCard
                key={song._id || song.id || idx}
                song={song}
                playlist={matchingTracks}
                index={idx}
              />
            ))}
          </View>
        ) : null}

        <View style={{ height: 120 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0614',
    paddingTop: Platform.OS === 'android' ? 30 : 0
  },
  container: {
    padding: 16
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold'
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
    marginBottom: 16
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  activeTabBtn: {
    backgroundColor: '#ec4899',
    borderColor: '#f472b6'
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600'
  },
  activeTabText: {
    color: '#ffffff',
    fontWeight: 'bold'
  },
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  cameraBox: {
    height: 200,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#120b22',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14
  },
  camera: {
    width: '100%',
    height: '100%'
  },
  noCamera: {
    alignItems: 'center',
    gap: 8
  },
  noCameraText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  permBtn: {
    backgroundColor: '#ec4899',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 4
  },
  permBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  actionBtn: {
    backgroundColor: '#ec4899',
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center'
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  textInput: {
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    color: '#ffffff',
    padding: 14,
    borderRadius: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    fontSize: 13,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)'
  },
  weatherTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 14,
    textAlign: 'center'
  },
  resultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(236, 72, 153, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.3)',
    borderRadius: 16,
    padding: 14,
    marginTop: 16
  },
  resultText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10
  }
})
