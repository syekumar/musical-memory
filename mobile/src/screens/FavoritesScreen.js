import React, { useState, useEffect } from 'react'
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  SafeAreaView,
  Platform
} from 'react-native'
import { Heart } from 'lucide-react-native'
import { useTranslation } from 'react-i18next'
import { usePlayer } from '../context/PlayerContext'
import api from '../api/client'
import TrackCard from '../components/TrackCard'

export default function FavoritesScreen() {
  const { t } = useTranslation()
  const { favorites } = usePlayer()
  const [favoriteSongs, setFavoriteSongs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchFavoriteTracks = async () => {
      setLoading(true)
      try {
        const res = await api.get('/music/songs?limit=100')
        const allSongs = res.data?.songs || []
        const matched = allSongs.filter(s => favorites.includes(s._id || s.id))
        setFavoriteSongs(matched)
      } catch (err) {
        console.warn('Failed to load favorites:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchFavoriteTracks()
  }, [favorites])

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <Heart size={24} color="#f43f5e" fill="#f43f5e" />
          <Text style={styles.title}>{t('favorites.title', 'Favorites Vault')}</Text>
        </View>
        <Text style={styles.subtitle}>{t('favorites.subtitle', 'Your cherished tracks collection')}</Text>

        {loading ? (
          <ActivityIndicator size="large" color="#f43f5e" style={{ marginVertical: 30 }} />
        ) : favoriteSongs.length === 0 ? (
          <View style={styles.empty}>
            <Heart size={44} color="#334155" />
            <Text style={styles.emptyTitle}>No Favorites Saved Yet</Text>
            <Text style={styles.emptySubtitle}>Tap the heart icon on any song to save it here</Text>
          </View>
        ) : (
          favoriteSongs.map((song, idx) => (
            <TrackCard
              key={song._id || song.id || idx}
              song={song}
              playlist={favoriteSongs}
              index={idx}
            />
          ))
        )}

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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10
  },
  title: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold'
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
    marginBottom: 16
  },
  empty: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 8
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 8
  },
  emptySubtitle: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center'
  }
})
