import React, { createContext, useContext, useState, useEffect } from 'react'
import { Linking, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import api from '../api/client'

const PlayerContext = createContext(null)

export function PlayerProvider({ children }) {
  const [currentSong, setCurrentSong] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [queue, setQueue] = useState([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [searchingSongId, setSearchingSongId] = useState(null)
  const [isPlayerExpanded, setIsPlayerExpanded] = useState(false)
  const [favorites, setFavorites] = useState([])

  // Load favorites from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('mood_favorites').then(data => {
      if (data) {
        try { setFavorites(JSON.parse(data)) } catch {}
      }
    })
  }, [])

  const toggleFavorite = async (song) => {
    const songId = song._id || song.id
    if (!songId) return
    const isFav = favorites.includes(songId)
    const updated = isFav ? favorites.filter(id => id !== songId) : [...favorites, songId]
    setFavorites(updated)
    await AsyncStorage.setItem('mood_favorites', JSON.stringify(updated))
  }

  const openSongInYouTube = (song) => {
    const targetSong = song || currentSong
    if (!targetSong) return
    const title = targetSong.title || ''
    const artist = targetSong.artist || ''
    const query = `${title} ${artist} official audio`.trim()
    const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
    Linking.openURL(url).catch(() => {
      Alert.alert('Error', 'Unable to open YouTube')
    })
  }

  const playSong = async (song, list = []) => {
    if (!song) return

    const songId = song._id || song.id || song.title
    setSearchingSongId(songId)

    try {
      // Dynamic YouTube resolution via backend
      let resolvedSong = { ...song }

      const searchRes = await api.post('/music/youtube-search', {
        songId: song._id || song.id,
        title: song.title,
        artist: song.artist,
        album: song.album,
        language: song.language,
        forceSearch: true
      }).then(r => r.data).catch(() => null)

      if (searchRes && searchRes.videoId) {
        resolvedSong = {
          ...song,
          provider: 'youtube',
          provider_song_id: searchRes.videoId,
          video_id: searchRes.videoId,
          video_url: searchRes.videoUrl,
          embed_url: searchRes.embedUrl,
          title: searchRes.title || song.title
        }
      }

      let playList = list && list.length > 0 ? [...list] : [resolvedSong]
      let idx = playList.findIndex(s => (s._id && s._id === resolvedSong._id) || (s.title === resolvedSong.title))
      if (idx === -1) {
        playList = [resolvedSong, ...playList]
        idx = 0
      }

      setQueue(playList)
      setCurrentIndex(idx)
      setCurrentSong(resolvedSong)
      setIsPlaying(true)
    } catch (err) {
      console.warn('[Mobile Player] Play error:', err)
      setCurrentSong(song)
      setIsPlaying(true)
    } finally {
      setSearchingSongId(null)
    }
  }

  const togglePlay = () => {
    if (!currentSong && queue.length > 0) {
      playSong(queue[0], queue)
    } else {
      setIsPlaying(prev => !prev)
    }
  }

  const nextTrack = () => {
    if (queue.length === 0) return
    const nextIdx = (currentIndex + 1) % queue.length
    playSong(queue[nextIdx], queue)
  }

  const prevTrack = () => {
    if (queue.length === 0) return
    const prevIdx = (currentIndex - 1 + queue.length) % queue.length
    playSong(queue[prevIdx], queue)
  }

  return (
    <PlayerContext.Provider value={{
      currentSong,
      isPlaying,
      queue,
      currentIndex,
      searchingSongId,
      isPlayerExpanded,
      favorites,
      setIsPlayerExpanded,
      setIsPlaying,
      playSong,
      togglePlay,
      nextTrack,
      prevTrack,
      toggleFavorite,
      openSongInYouTube
    }}>
      {children}
    </PlayerContext.Provider>
  )
}

export const usePlayer = () => useContext(PlayerContext)
