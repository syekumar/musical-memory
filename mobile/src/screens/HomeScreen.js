import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  Platform,
  StatusBar
} from 'react-native'
import { Sparkles, Globe, Disc, Music, Flame } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import { usePlayer } from '../context/PlayerContext'
import api from '../api/client'
import GlassCard from '../components/GlassCard'
import TrackCard from '../components/TrackCard'
import LanguageModal from '../components/LanguageModal'

const MANUAL_MOODS = [
  { emoji: '😊', label: 'Happy', mood: 'Happy' },
  { emoji: '😢', label: 'Sad', mood: 'Sad' },
  { emoji: '😌', label: 'Relaxed', mood: 'Relaxed' },
  { emoji: '😡', label: 'Angry', mood: 'Angry' },
  { emoji: '🤩', label: 'Excited', mood: 'Energetic' },
  { emoji: '😴', label: 'Sleepy', mood: 'Relaxed' },
  { emoji: '❤️', label: 'Romantic', mood: 'Romantic' }
]

export default function HomeScreen({ navigation }) {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()
  const { playSong } = usePlayer()

  const [selectedMood, setSelectedMood] = useState('Happy')
  const [recommendedTracks, setRecommendedTracks] = useState([])
  const [moodTracks, setMoodTracks] = useState([])
  const [catalogSongs, setCatalogSongs] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [langModalVisible, setLangModalVisible] = useState(false)

  const fetchData = async () => {
    try {
      setLoading(true)
      const [recsRes, moodRes, songsRes] = await Promise.all([
        api.get('/music/recommendations').catch(() => ({ data: { recommendations: [] } })),
        api.post('/music/recommend', { mood: selectedMood, limit: 8 }).catch(() => ({ data: [] })),
        api.get('/music/songs?limit=15').catch(() => ({ data: { songs: [] } }))
      ])

      setRecommendedTracks(recsRes.data?.recommendations || [])
      setMoodTracks(moodRes.data || [])
      setCatalogSongs(songsRes.data?.songs || [])
    } catch (err) {
      console.warn('HomeScreen fetch error:', err)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [selectedMood])

  const onRefresh = () => {
    setRefreshing(true)
    fetchData()
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0614" />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#ec4899" />}
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcomeText}>{t('dashboard.welcome', 'Welcome')}, {user?.name || 'Friend'} 👋</Text>
            <Text style={styles.subtitleText}>Soundtrack to your soul</Text>
          </View>

          <TouchableOpacity
            onPress={() => setLangModalVisible(true)}
            style={styles.langBtn}
          >
            <Globe size={16} color="#ec4899" />
            <Text style={styles.langBtnText}>
              {i18n.language ? i18n.language.toUpperCase() : 'EN'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 1. Mood Pills Slider */}
        <View style={styles.sectionHeader}>
          <Sparkles size={16} color="#ec4899" />
          <Text style={styles.sectionTitle}>{t('dashboard.selectMood', 'Select Mood State')}</Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.moodsScroll}>
          {MANUAL_MOODS.map(m => {
            const active = selectedMood === m.mood
            return (
              <TouchableOpacity
                key={m.label}
                onPress={() => setSelectedMood(m.mood)}
                style={[styles.moodChip, active && styles.activeMoodChip]}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text style={[styles.moodLabel, active && styles.activeMoodLabel]}>{m.label}</Text>
              </TouchableOpacity>
            )
          })}
        </ScrollView>

        {/* 2. Based On Selected Mood */}
        <View style={styles.sectionHeader}>
          <Flame size={16} color="#f59e0b" />
          <Text style={styles.sectionTitle}>{selectedMood} Hits</Text>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#ec4899" style={{ marginVertical: 20 }} />
        ) : (
          moodTracks.slice(0, 5).map((song, idx) => (
            <TrackCard
              key={song._id || song.id || idx}
              song={song}
              playlist={moodTracks}
              index={idx}
            />
          ))
        )}

        {/* 3. Browse Catalog */}
        <View style={styles.sectionHeader}>
          <Disc size={16} color="#a855f7" />
          <Text style={styles.sectionTitle}>{t('dashboard.browseCatalog', 'Browse Popular Hits')}</Text>
        </View>

        {catalogSongs.map((song, idx) => (
          <TrackCard
            key={song._id || song.id || idx}
            song={song}
            playlist={catalogSongs}
            index={idx}
          />
        ))}

        <View style={{ height: 100 }} />
      </ScrollView>

      <LanguageModal
        visible={langModalVisible}
        onClose={() => setLangModalVisible(false)}
      />
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0614',
    paddingTop: Platform.OS === 'android' ? 30 : 0
  },
  scrollContainer: {
    padding: 16
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  welcomeText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold'
  },
  subtitleText: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2
  },
  langBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)'
  },
  langBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 10
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold'
  },
  moodsScroll: {
    marginBottom: 14
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    marginRight: 8
  },
  activeMoodChip: {
    backgroundColor: '#ec4899',
    borderColor: '#f472b6'
  },
  moodEmoji: {
    fontSize: 16
  },
  moodLabel: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600'
  },
  activeMoodLabel: {
    color: '#ffffff',
    fontWeight: 'bold'
  }
})
