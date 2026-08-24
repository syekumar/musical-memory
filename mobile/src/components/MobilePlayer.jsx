import React, { useState, useRef } from 'react'
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Dimensions,
  Platform
} from 'react-native'
import YoutubePlayer from 'react-native-youtube-iframe'
import { Play, Pause, SkipForward, SkipBack, Heart, ChevronDown, ExternalLink, RefreshCw, AlertCircle } from 'lucide-react-native'
import { usePlayer } from '../context/PlayerContext'
import { LinearGradient } from 'expo-linear-gradient'

const { width, height } = Dimensions.get('window')
const DEFAULT_COVER = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&h=400&fit=crop'

export default function MobilePlayer() {
  const {
    currentSong,
    isPlaying,
    isPlayerExpanded,
    favorites,
    setIsPlayerExpanded,
    setIsPlaying,
    togglePlay,
    nextTrack,
    prevTrack,
    toggleFavorite,
    openSongInYouTube
  } = usePlayer()

  const [ytError, setYtError] = useState(false)

  if (!currentSong) return null

  const videoId = currentSong.video_id || currentSong.provider_song_id || 'u_wB6byrl5k'
  const isFav = favorites.includes(currentSong._id || currentSong.id)

  return (
    <>
      {/* 1. FLOATING MINI PLAYER BAR */}
      {!isPlayerExpanded && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setIsPlayerExpanded(true)}
          style={styles.miniPlayer}
        >
          <LinearGradient
            colors={['#1c1035', '#100722']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.miniGradient}
          >
            <Image
              source={{ uri: currentSong.cover || DEFAULT_COVER }}
              style={styles.miniCover}
            />
            <View style={styles.miniInfo}>
              <Text numberOfLines={1} style={styles.miniTitle}>{currentSong.title}</Text>
              <Text numberOfLines={1} style={styles.miniArtist}>{currentSong.artist}</Text>
            </View>

            <TouchableOpacity onPress={() => openSongInYouTube(currentSong)} style={styles.miniBtn}>
              <ExternalLink size={18} color="#f43f5e" />
            </TouchableOpacity>

            <TouchableOpacity onPress={togglePlay} style={styles.miniPlayBtn}>
              {isPlaying ? <Pause size={18} color="#ffffff" /> : <Play size={18} color="#ffffff" />}
            </TouchableOpacity>

            <TouchableOpacity onPress={nextTrack} style={styles.miniBtn}>
              <SkipForward size={18} color="#94a3b8" />
            </TouchableOpacity>
          </LinearGradient>
        </TouchableOpacity>
      )}

      {/* 2. EXPANDED FULLSCREEN PLAYER MODAL */}
      <Modal
        visible={isPlayerExpanded}
        animationType="slide"
        onRequestClose={() => setIsPlayerExpanded(false)}
      >
        <View style={styles.expandedContainer}>
          <LinearGradient
            colors={['#1e0c38', '#0b0518', '#000000']}
            style={styles.expandedGradient}
          >
            {/* Header */}
            <View style={styles.expandedHeader}>
              <TouchableOpacity onPress={() => setIsPlayerExpanded(false)} style={styles.collapseBtn}>
                <ChevronDown size={28} color="#ffffff" />
              </TouchableOpacity>
              <View style={styles.expandedHeaderInfo}>
                <Text style={styles.playingFrom}>PLAYING FROM MOOD VIBE</Text>
                <Text style={styles.headerMood}>{currentSong.mood || 'AI Recommended'}</Text>
              </View>
              <TouchableOpacity onPress={() => toggleFavorite(currentSong)} style={styles.collapseBtn}>
                <Heart size={24} color={isFav ? '#f43f5e' : '#ffffff'} fill={isFav ? '#f43f5e' : 'transparent'} />
              </TouchableOpacity>
            </View>

            {/* YouTube Video Player Embed */}
            <View style={styles.videoCard}>
              <YoutubePlayer
                height={220}
                play={isPlaying}
                videoId={videoId}
                onChangeState={(state) => {
                  if (state === 'playing') setIsPlaying(true)
                  if (state === 'paused') setIsPlaying(false)
                  if (state === 'ended') nextTrack()
                }}
                onError={(e) => {
                  console.warn('[YouTube Player] Native Error:', e)
                  setYtError(true)
                }}
              />
            </View>

            {/* Song Meta */}
            <View style={styles.expandedMeta}>
              <View style={styles.metaLeft}>
                <Text numberOfLines={1} style={styles.expandedTitle}>{currentSong.title}</Text>
                <Text numberOfLines={1} style={styles.expandedArtist}>{currentSong.artist} · {currentSong.album || 'Single'}</Text>
              </View>
              <TouchableOpacity
                onPress={() => openSongInYouTube(currentSong)}
                style={styles.ytBadge}
              >
                <ExternalLink size={14} color="#f43f5e" />
                <Text style={styles.ytBadgeText}>YouTube</Text>
              </TouchableOpacity>
            </View>

            {/* Controls */}
            <View style={styles.controlsRow}>
              <TouchableOpacity onPress={prevTrack} style={styles.controlBtn}>
                <SkipBack size={28} color="#ffffff" />
              </TouchableOpacity>

              <TouchableOpacity onPress={togglePlay} style={styles.playPauseLarge}>
                <LinearGradient
                  colors={['#ec4899', '#a855f7']}
                  style={styles.playGradient}
                >
                  {isPlaying ? (
                    <Pause size={32} color="#ffffff" />
                  ) : (
                    <Play size={32} color="#ffffff" style={{ marginLeft: 3 }} />
                  )}
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity onPress={nextTrack} style={styles.controlBtn}>
                <SkipForward size={28} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Direct Open in YouTube Action Button */}
            <TouchableOpacity
              onPress={() => openSongInYouTube(currentSong)}
              style={styles.openYtLargeBtn}
            >
              <ExternalLink size={18} color="#ffffff" />
              <Text style={styles.openYtText}>Watch Full Official Video on YouTube</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>
    </>
  )
}

const styles = StyleSheet.create({
  miniPlayer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 88 : 68,
    left: 12,
    right: 12,
    zIndex: 99
  },
  miniGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(236, 72, 153, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8
  },
  miniCover: {
    width: 44,
    height: 44,
    borderRadius: 10
  },
  miniInfo: {
    flex: 1,
    marginLeft: 10,
    marginRight: 6
  },
  miniTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold'
  },
  miniArtist: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2
  },
  miniBtn: {
    padding: 8
  },
  miniPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ec4899',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4
  },
  expandedContainer: {
    flex: 1,
    backgroundColor: '#000000'
  },
  expandedGradient: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 54 : 30,
    justifyContent: 'space-between',
    paddingBottom: 40
  },
  expandedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  collapseBtn: {
    padding: 6
  },
  expandedHeaderInfo: {
    alignItems: 'center'
  },
  playingFrom: {
    color: '#94a3b8',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1
  },
  headerMood: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    marginTop: 2
  },
  videoCard: {
    width: '100%',
    height: 220,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 10
  },
  expandedMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16
  },
  metaLeft: {
    flex: 1,
    marginRight: 10
  },
  expandedTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold'
  },
  expandedArtist: {
    color: '#94a3b8',
    fontSize: 14,
    marginTop: 4
  },
  ytBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(244, 63, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.3)'
  },
  ytBadgeText: {
    color: '#f43f5e',
    fontSize: 11,
    fontWeight: 'bold'
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
    marginVertical: 20
  },
  controlBtn: {
    padding: 12
  },
  playPauseLarge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    shadowColor: '#ec4899',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 10
  },
  playGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center'
  },
  openYtLargeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#dc2626',
    paddingVertical: 14,
    borderRadius: 16,
    shadowColor: '#dc2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4
  },
  openYtText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold'
  }
})
