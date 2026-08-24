import React from 'react'
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native'
import { Play, Pause, Heart, ExternalLink } from 'lucide-react-native'
import { usePlayer } from '../context/PlayerContext'

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&h=300&fit=crop'

export default function TrackCard({ song, playlist = [], index }) {
  const { currentSong, isPlaying, searchingSongId, favorites, playSong, toggleFavorite, openSongInYouTube } = usePlayer()

  const songId = song._id || song.id || song.title
  const isCurrent = currentSong && (currentSong._id === song._id || currentSong.title === song.title)
  const isSearching = searchingSongId === songId
  const isFav = favorites.includes(song._id || song.id)

  const handlePress = () => {
    playSong(song, playlist)
  }

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={handlePress}
      style={[styles.container, isCurrent && styles.activeContainer]}
    >
      {index !== undefined && (
        <Text style={styles.indexText}>{index + 1}</Text>
      )}

      <View style={styles.coverWrapper}>
        <Image
          source={{ uri: song.cover || DEFAULT_COVER }}
          style={styles.cover}
        />
        {isSearching ? (
          <View style={styles.coverOverlay}>
            <ActivityIndicator size="small" color="#f43f5e" />
          </View>
        ) : isCurrent && isPlaying ? (
          <View style={styles.coverOverlay}>
            <View style={styles.playingWave} />
          </View>
        ) : null}
      </View>

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={[styles.title, isCurrent && styles.activeText]}>
            {song.title}
          </Text>
          {isSearching && (
            <View style={styles.searchingBadge}>
              <Text style={styles.searchingText}>Searching...</Text>
            </View>
          )}
        </View>
        <Text numberOfLines={1} style={styles.artist}>
          {song.artist} {song.mood ? `· ${song.mood}` : ''}
        </Text>
      </View>

      <TouchableOpacity
        onPress={() => openSongInYouTube(song)}
        style={styles.actionBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <ExternalLink size={16} color="#94a3b8" />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => toggleFavorite(song)}
        style={styles.actionBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Heart size={16} color={isFav ? '#f43f5e' : '#64748b'} fill={isFav ? '#f43f5e' : 'transparent'} />
      </TouchableOpacity>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    marginBottom: 8
  },
  activeContainer: {
    backgroundColor: 'rgba(236, 72, 153, 0.08)',
    borderColor: 'rgba(236, 72, 153, 0.3)'
  },
  indexText: {
    color: '#64748b',
    fontSize: 12,
    fontWeight: 'bold',
    width: 22,
    textAlign: 'center'
  },
  coverWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative'
  },
  cover: {
    width: '100%',
    height: '100%'
  },
  coverOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  playingWave: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#ec4899'
  },
  info: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  title: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    flexShrink: 1
  },
  activeText: {
    color: '#f472b6'
  },
  searchingBadge: {
    backgroundColor: 'rgba(244, 63, 94, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6
  },
  searchingText: {
    color: '#f43f5e',
    fontSize: 8,
    fontWeight: 'bold'
  },
  artist: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2
  },
  actionBtn: {
    padding: 6,
    marginLeft: 2
  }
})
