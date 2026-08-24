import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import api from '../services/api'
import { useToast } from './ToastContext'
import { searchSongOnYouTube, openInYouTube, getYouTubeSearchUrl, formatYouTubeEmbedUrl } from '../services/youtubeSearch'

const MusicPlayerContext = createContext(null)

// Client-side fallback audio dictionary by mood (authentic preview sources)
const CLIENT_MOOD_FALLBACKS = {
  happy: 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/no_curator/Tours/Enthusiast/Tours_-_01_-_Enthusiast.mp3',
  calm: 'https://files.freemusicarchive.org/storage-freemusicarchive-org/music/ccCommunity/Kai_Engel/Idea/Kai_Engel_-_01_-_Idea.mp3',
  peaceful: 'https://prod-1.storage.jamendo.com/?trackid=1860472&format=mp31&from=app',
  energetic: 'https://prod-1.storage.jamendo.com/?trackid=1561081&format=mp31&from=app',
  romantic: 'https://prod-1.storage.jamendo.com/?trackid=98453&format=mp31&from=app',
  sleep: 'https://prod-1.storage.jamendo.com/?trackid=1860472&format=mp31&from=app',
  motivational: 'https://prod-1.storage.jamendo.com/?trackid=1883392&format=mp31&from=app'
}

const SECONDARY_FALLBACK_AUDIO = []

export function MusicPlayerProvider({ children }) {
  const { toast } = useToast()
  
  // Audio references & player state
  const audioRef = useRef(null)
  const [currentSong, setCurrentSong] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  
  // Playback mode & Fallback state
  const [playbackMode, setPlaybackMode] = useState('audio') // 'audio' | 'youtube'
  const [isFallbackActive, setIsFallbackActive] = useState(false)
  const [fallbackReason, setFallbackReason] = useState('')
  const [isMinimized, setIsMinimized] = useState(false)
  const fallbackIndexRef = useRef(0)
  const consecutiveErrorsRef = useRef(0)
  const currentSongRef = useRef(null)

  // YouTube player reference & search state
  const ytPlayerRef = useRef(null)
  const [searchingSongId, setSearchingSongId] = useState(null)

  // Queue & Navigation controls
  const [queue, setQueue] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [isShuffle, setIsShuffle] = useState(false)
  const [isRepeat, setIsRepeat] = useState('none') // 'none', 'all', 'one'
  const [playbackHistory, setPlaybackHistory] = useState([])
  
  // Favorites management
  const [favorites, setFavorites] = useState([])
  
  // Sleep Timer ref
  const sleepTimerRef = useRef(null)
  const [sleepTimeRemaining, setSleepTimeRemaining] = useState(null)

  // Keep currentSongRef updated
  useEffect(() => {
    currentSongRef.current = currentSong
  }, [currentSong])

  // Get guaranteed fallback list for a song
  const getFallbackAudioList = useCallback((song) => {
    if (!song) return SECONDARY_FALLBACK_AUDIO
    const moodKey = (song.mood || '').toLowerCase()
    const moodFallback = CLIENT_MOOD_FALLBACKS[moodKey] || CLIENT_MOOD_FALLBACKS.default
    const serverFallback = song.playback?.fallback_audio_url || song.fallback_audio_url
    const serverFallbacks = song.playback?.fallback_urls || song.fallback_urls || []

    const list = [
      serverFallback,
      moodFallback,
      ...serverFallbacks,
      ...SECONDARY_FALLBACK_AUDIO
    ].filter((url, index, self) => url && typeof url === 'string' && url.startsWith('http') && self.indexOf(url) === index)

    return list.length > 0 ? list : SECONDARY_FALLBACK_AUDIO
  }, [])

  // Switch to guaranteed direct audio fallback
  const triggerAudioFallback = useCallback((reason) => {
    const song = currentSongRef.current
    if (!song) return

    const fallbackList = getFallbackAudioList(song)
    const nextIdx = fallbackIndexRef.current
    const fallbackUrl = fallbackList[nextIdx] || fallbackList[0]

    console.warn(`[AudioFallback] Triggered for "${song.title}". Reason: ${reason}. Using: ${fallbackUrl}`)

    setIsFallbackActive(true)
    setFallbackReason(reason)
    setPlaybackMode('audio')

    const audio = audioRef.current
    if (audio) {
      audio.pause()
      audio.removeAttribute('crossorigin')
      audio.src = fallbackUrl
      audio.volume = volume
      audio.muted = muted
      audio.playbackRate = playbackSpeed
      audio.load()
      audio.play().then(() => {
        setIsPlaying(true)
        consecutiveErrorsRef.current = 0
      }).catch((e) => {
        if (e.name === 'AbortError') return
        if (e.name === 'NotAllowedError') {
          setIsPlaying(false)
          return
        }
        console.error('[AudioFallback] Play error:', e)
        fallbackIndexRef.current++
        if (fallbackIndexRef.current < fallbackList.length) {
          triggerAudioFallback(`Retrying with alternative audio source (#${fallbackIndexRef.current + 1})`)
        } else {
          consecutiveErrorsRef.current++
          if (consecutiveErrorsRef.current >= 3) {
            consecutiveErrorsRef.current = 0
            setIsPlaying(false)
            toast.error('Playback paused due to network/stream issues. Please try another track.')
          } else {
            toast.error('Playback error: Audio sources unavailable. Advancing track.')
            handleNext()
          }
        }
      })
    }
  }, [getFallbackAudioList, volume, muted, playbackSpeed, toast])

  // 1. Initialize HTML5 Audio Object
  useEffect(() => {
    const audio = new Audio()
    audio.removeAttribute('crossorigin')
    audioRef.current = audio

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime)
      if (audio.currentTime > 1) {
        consecutiveErrorsRef.current = 0
      }
    }
    const onLoadedMetadata = () => setDuration(audio.duration)
    const onEnded = () => handleTrackEnded()
    const onError = (e) => {
      const currentAudio = audioRef.current
      if (!currentAudio || !currentAudio.src || currentAudio.src === window.location.href) return
      if (currentAudio.error && currentAudio.error.code === 1) return // MEDIA_ERR_ABORTED

      console.warn('[HTML5 Audio Error]', e, currentAudio.src, currentAudio.error)
      const song = currentSongRef.current
      if (song) {
        fallbackIndexRef.current++
        const fallbackList = getFallbackAudioList(song)
        if (fallbackIndexRef.current < fallbackList.length) {
          toast.info('Audio source unavailable — switched to high-quality audio fallback 🎵')
          triggerAudioFallback('Audio stream disconnected or invalid')
        } else {
          consecutiveErrorsRef.current++
          if (consecutiveErrorsRef.current >= 3) {
            consecutiveErrorsRef.current = 0
            setIsPlaying(false)
            toast.error('Playback paused due to network/stream issues. Please try another track.')
          } else {
            toast.error('Playback error: Audio link is unavailable. Skipping track.')
            handleNext()
          }
        }
      }
    }

    audio.addEventListener('timeupdate', onTimeUpdate)
    audio.addEventListener('loadedmetadata', onLoadedMetadata)
    audio.addEventListener('ended', onEnded)
    audio.addEventListener('error', onError)

    // Load initial favorites if user is already authenticated
    const token = localStorage.getItem('mood_token')
    if (token) {
      fetchFavorites()
      fetchHistory()
    }

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate)
      audio.removeEventListener('loadedmetadata', onLoadedMetadata)
      audio.removeEventListener('ended', onEnded)
      audio.removeEventListener('error', onError)
      audio.pause()
      if (sleepTimerRef.current) clearInterval(sleepTimerRef.current)
    }
  }, [])

  const isGuestSession = () => {
    const saved = localStorage.getItem('mood_user')
    if (saved) {
      try {
        const u = JSON.parse(saved)
        return u.role === 'guest'
      } catch {}
    }
    return false
  }

  // 2. Fetch User favorites and history
  const fetchFavorites = async () => {
    if (isGuestSession()) return
    try {
      const res = await api.get('/music/favorites')
      setFavorites(res.data.map(s => s._id))
    } catch {}
  }

  const fetchHistory = async () => {
    if (isGuestSession()) return
    try {
      const res = await api.get('/music/history')
      setPlaybackHistory(res.data)
    } catch {}
  }

  // 3. Sync Audio sources on currentSong change
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !currentSong) return

    fallbackIndexRef.current = 0
    setIsFallbackActive(false)
    setFallbackReason('')
    setCurrentTime(0)
    setDuration(0)

    const providerSongId = currentSong.playback?.video_id || 
                           currentSong.provider_song_id || 
                           (currentSong.url && currentSong.url.includes('v=') ? currentSong.url.split('v=')[1].split('&')[0] : '') ||
                           (currentSong.provider_url && currentSong.provider_url.includes('v=') ? currentSong.provider_url.split('v=')[1].split('&')[0] : '') ||
                           (currentSong.provider_url && currentSong.provider_url.includes('youtu.be/') ? currentSong.provider_url.split('youtu.be/')[1].split('?')[0] : '')

    const isEmbed = currentSong.playback_type === 'provider_embed' || 
                    currentSong.provider === 'youtube' || 
                    currentSong.playback?.type === 'authorized_embed' ||
                    Boolean(providerSongId && providerSongId !== 'undefined' && !providerSongId.startsWith('http'))

    if (isEmbed && providerSongId && providerSongId !== 'undefined' && !providerSongId.startsWith('http')) {
      // YouTube embed track
      setPlaybackMode('youtube')
      audio.pause()
      audio.src = ''
      setIsPlaying(true)
      logSongPlay(currentSong._id)
      return
    }

    // Direct Audio track
    setPlaybackMode('audio')
    
    // Choose most direct audio link
    let sourceUrl = currentSong.playback?.audio_url || 
                    currentSong.audio_url || 
                    currentSong.playback?.preview_url || 
                    currentSong.preview_url || 
                    currentSong.url

    // If sourceUrl is empty or is YouTube web link, use guaranteed fallback
    if (!sourceUrl || sourceUrl.includes('youtube.com') || sourceUrl.includes('youtu.be') || sourceUrl === 'unavailable') {
      const fallbacks = getFallbackAudioList(currentSong)
      sourceUrl = fallbacks[0]
      setIsFallbackActive(true)
      setFallbackReason('Defaulted to high-fidelity audio stream')
    }

    audio.pause()
    audio.removeAttribute('crossorigin')
    audio.src = sourceUrl
    audio.volume = volume
    audio.muted = muted
    audio.playbackRate = playbackSpeed
    audio.load()

    audio.play().then(() => {
      setIsPlaying(true)
      consecutiveErrorsRef.current = 0
    }).catch((err) => {
      if (err.name === 'AbortError') return
      if (err.name === 'NotAllowedError') {
        setIsPlaying(false)
        return
      }
      console.warn('[Audio Play Promise Error]:', err)
      triggerAudioFallback('Direct audio stream failed to initialize')
    })

    logSongPlay(currentSong._id)
  }, [currentSong])

  // 4. Sync Play/Pause trigger for direct audio
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || playbackMode !== 'audio' || !audio.src) return
    if (isPlaying) {
      audio.play().catch(() => {})
    } else {
      audio.pause()
    }
  }, [isPlaying, playbackMode])

  // 5. Handle YouTube Player Error (Error 101, 150, 100, 2, 5)
  const handleYouTubeError = useCallback((errorCode) => {
    console.warn(`[YouTube Error Handler] Code: ${errorCode} for song:`, currentSongRef.current?.title)
    const song = currentSongRef.current
    let msg = 'Video embedding restricted by YouTube or owner.'
    if (errorCode === 101 || errorCode === 150) {
      msg = 'Video owner disabled external embedding. Click "Open in YouTube" to watch directly 🎵'
    } else if (errorCode === 100) {
      msg = 'Video not found. You can search and play directly on YouTube.'
    }
    toast.info(msg, { duration: 6000 })
  }, [toast])

  // 6. Log song play event in the backend
  const logSongPlay = async (songId) => {
    if (isGuestSession() || !songId) return
    try {
      await api.post('/music/history', {
        songId,
        duration: 0,
        moodLogged: currentSong?.mood
      })
      fetchHistory()
    } catch {}
  }

  // 7. Navigation & Dynamic YouTube Search Playback Actions
  const playSong = async (song, list = []) => {
    if (!song) return

    const songIdentifier = song._id || song.id || song.title
    setSearchingSongId(songIdentifier)

    try {
      // Execute YouTube Search for the exact song metadata
      const searchRes = await searchSongOnYouTube(song)

      let resolvedSong = { ...song }

      if (searchRes && searchRes.videoId) {
        resolvedSong = {
          ...song,
          provider: 'youtube',
          provider_song_id: searchRes.videoId,
          playback_type: 'provider_embed',
          url: searchRes.videoUrl,
          embed_url: searchRes.embedUrl,
          playback: {
            ...(song.playback || {}),
            status: 'playable',
            type: 'authorized_embed',
            provider: 'youtube',
            video_id: searchRes.videoId,
            video_url: searchRes.videoUrl,
            embed_url: searchRes.embedUrl,
            fallback_search_url: searchRes.fallbackSearchUrl,
            validated: true,
            playable: true
          }
        }
      } else {
        resolvedSong = {
          ...song,
          playback: {
            ...(song.playback || {}),
            fallback_search_url: searchRes?.fallbackSearchUrl || getYouTubeSearchUrl(song)
          }
        }
      }

      // Build updated playlist queue
      let playList = list && list.length > 0 ? [...list] : [resolvedSong]
      let playIdx = playList.findIndex(s => (s._id && s._id === resolvedSong._id) || (s.title === resolvedSong.title && s.artist === resolvedSong.artist))
      if (playIdx === -1) {
        playList = [resolvedSong, ...playList]
        playIdx = 0
      } else {
        playList[playIdx] = resolvedSong
      }

      consecutiveErrorsRef.current = 0
      setQueue(playList)
      setCurrentIndex(playIdx)
      setCurrentSong(resolvedSong)
      setPlaybackMode('youtube')
      setIsPlaying(true)

      // If no embed video ID was found, open directly on YouTube
      if (!searchRes || !searchRes.videoId) {
        toast.info(`Opening "${song.title}" on YouTube...`, { duration: 4000 })
        openInYouTube(song, searchRes?.fallbackSearchUrl)
      }
    } catch (err) {
      console.error('[playSong error]:', err)
      toast.info(`Opening "${song.title}" on YouTube...`, { duration: 4000 })
      openInYouTube(song)
    } finally {
      setSearchingSongId(null)
    }
  }

  const togglePlay = () => {
    if (!currentSong && queue.length > 0) {
      playSong(queue[0], queue)
    } else {
      setIsPlaying(p => !p)
    }
  }

  const handleNext = () => {
    if (queue.length === 0) return

    let nextIdx = currentIndex
    if (isShuffle) {
      nextIdx = Math.floor(Math.random() * queue.length)
    } else {
      nextIdx = (nextIdx + 1) % queue.length
    }

    const nextSong = queue[nextIdx]
    if (nextSong) {
      playSong(nextSong, queue)
    }
  }

  const handlePrev = () => {
    if (queue.length === 0) return

    let prevIdx = currentIndex
    if (isShuffle) {
      prevIdx = Math.floor(Math.random() * queue.length)
    } else {
      prevIdx = (prevIdx - 1 + queue.length) % queue.length
    }

    const prevSong = queue[prevIdx]
    if (prevSong) {
      playSong(prevSong, queue)
    }
  }

  const handleTrackEnded = () => {
    if (isRepeat === 'one') {
      const audio = audioRef.current
      if (audio && playbackMode === 'audio') {
        audio.currentTime = 0
        audio.play().catch(() => {})
      }
    } else if (isRepeat === 'all' || currentIndex < queue.length - 1 || isShuffle) {
      handleNext()
    } else {
      setIsPlaying(false)
    }
  }

  // 8. Minimize / Expand & Stop Playback Controls
  const minimizePlayer = () => {
    setIsMinimized(true)
  }

  const expandPlayer = () => {
    setIsMinimized(false)
  }

  const toggleMinimize = () => {
    setIsMinimized(prev => !prev)
  }

  const stopPlayback = () => {
    // 1. Pause and clean audio
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current.src = ''
    }
    // 2. Pause and clean YouTube player
    if (ytPlayerRef.current && typeof ytPlayerRef.current.pauseVideo === 'function') {
      try {
        ytPlayerRef.current.pauseVideo()
      } catch {}
    }
    // 3. Reset player states safely without altering user playlists/favorites
    setCurrentSong(null)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)
    setIsMinimized(false)
    setIsFallbackActive(false)
    setPlaybackMode('audio')
  }

  const closePlayer = () => {
    stopPlayback()
  }

  // 9. Utility Controls
  const seek = (time) => {
    if (playbackMode === 'audio') {
      const audio = audioRef.current
      if (audio) {
        audio.currentTime = time
        setCurrentTime(time)
      }
    } else if (playbackMode === 'youtube' && ytPlayerRef.current?.seekTo) {
      ytPlayerRef.current.seekTo(time, true)
      setCurrentTime(time)
    }
  }

  const adjustVolume = (vol) => {
    const audio = audioRef.current
    if (audio) {
      audio.volume = vol
    }
    if (ytPlayerRef.current?.setVolume) {
      ytPlayerRef.current.setVolume(vol * 100)
    }
    setVolume(vol)
  }

  const toggleMute = () => {
    const nextMuted = !muted
    const audio = audioRef.current
    if (audio) {
      audio.muted = nextMuted
    }
    if (ytPlayerRef.current) {
      if (nextMuted && ytPlayerRef.current.mute) ytPlayerRef.current.mute()
      else if (!nextMuted && ytPlayerRef.current.unMute) ytPlayerRef.current.unMute()
    }
    setMuted(nextMuted)
  }

  const changePlaybackSpeed = (rate) => {
    const audio = audioRef.current
    if (audio) {
      audio.playbackRate = rate
    }
    if (ytPlayerRef.current?.setPlaybackRate) {
      ytPlayerRef.current.setPlaybackRate(rate)
    }
    setPlaybackSpeed(rate)
  }

  const toggleFavorite = async (songId) => {
    try {
      const res = await api.post('/music/favorites/toggle', { songId })
      if (res.data.liked) {
        setFavorites(p => [...p, songId])
        toast.success('Added to Favorites')
      } else {
        setFavorites(p => p.filter(id => id !== songId))
        toast.success('Removed from Favorites')
      }
    } catch {
      toast.error('Failed to update favorite status')
    }
  }

  const addToQueue = (song) => {
    if (queue.some(s => s._id === song._id)) {
      toast.info('Song already in play queue')
      return
    }
    setQueue(q => [...q, song])
    toast.success('Added to queue')
  }

  const removeFromQueue = (identifier) => {
    setQueue(prevQueue => {
      let targetIdx = -1
      if (typeof identifier === 'number') {
        targetIdx = identifier
      } else if (typeof identifier === 'string') {
        targetIdx = prevQueue.findIndex(s => s._id === identifier || s.id === identifier)
      } else if (identifier && typeof identifier === 'object') {
        targetIdx = prevQueue.findIndex(s => s._id === identifier._id || s.id === identifier.id || s === identifier)
      }

      if (targetIdx === -1 || targetIdx >= prevQueue.length) {
        return prevQueue
      }

      const songToRemove = prevQueue[targetIdx]
      const newQueue = prevQueue.filter((_, idx) => idx !== targetIdx)

      const isCurrentSongRemoved = (currentSong && (currentSong._id === songToRemove._id || currentSong.id === songToRemove.id)) || (currentIndex === targetIdx)

      if (isCurrentSongRemoved) {
        if (newQueue.length === 0) {
          const audio = audioRef.current
          if (audio) {
            audio.pause()
            audio.src = ''
          }
          setCurrentSong(null)
          setCurrentIndex(-1)
          setIsPlaying(false)
        } else {
          let nextIdx = targetIdx < newQueue.length ? targetIdx : 0
          
          let foundPlayable = false
          let checkedCount = 0
          while (checkedCount < newQueue.length) {
            const checkIdx = (nextIdx + checkedCount) % newQueue.length
            const candidate = newQueue[checkIdx]
            const pStatus = candidate?.playback?.status
            const pType = candidate?.playback?.type || candidate?.playback_type || ''
            if (pStatus === 'playable' || pStatus === 'info_only' || (candidate?.playback?.playable !== false && pType !== 'unavailable')) {
              nextIdx = checkIdx
              foundPlayable = true
              break
            }
            checkedCount++
          }

          if (foundPlayable) {
            setCurrentIndex(nextIdx)
            setCurrentSong(newQueue[nextIdx])
            setIsPlaying(true)
          } else {
            const audio = audioRef.current
            if (audio) {
              audio.pause()
              audio.src = ''
            }
            setCurrentSong(null)
            setCurrentIndex(-1)
            setIsPlaying(false)
          }
        }
      } else {
        if (targetIdx < currentIndex) {
          setCurrentIndex(prev => Math.max(0, prev - 1))
        }
      }

      toast.info(`Removed "${songToRemove.title || 'Track'}" from queue`)
      return newQueue
    })
  }

  const clearQueue = () => {
    setQueue([])
    setCurrentIndex(-1)
    toast.info('Play queue cleared')
  }

  const startSleepTimer = (minutes) => {
    if (sleepTimerRef.current) clearInterval(sleepTimerRef.current)
    
    if (minutes === 0) {
      setSleepTimeRemaining(null)
      toast.info('Sleep timer cancelled')
      return
    }

    let seconds = minutes * 60
    setSleepTimeRemaining(seconds)
    toast.success(`Sleep timer set for ${minutes} minutes`)

    sleepTimerRef.current = setInterval(() => {
      seconds--
      setSleepTimeRemaining(seconds)
      if (seconds <= 0) {
        clearInterval(sleepTimerRef.current)
        sleepTimerRef.current = null
        setSleepTimeRemaining(null)
        setIsPlaying(false)
        toast.info('Playback paused by Sleep Timer 😴')
      }
    }, 1000)
  }

  return (
    <MusicPlayerContext.Provider
      value={{
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        muted,
        playbackSpeed,
        playbackMode,
        isFallbackActive,
        fallbackReason,
        isMinimized,
        queue,
        currentIndex,
        isShuffle,
        isRepeat,
        playbackHistory,
        favorites,
        sleepTimeRemaining,
        ytPlayerRef,
        searchingSongId,
        openSongInYouTube: (song) => openInYouTube(song),
        getSongYouTubeUrl: (song) => getYouTubeSearchUrl(song),
        setCurrentTime,
        setDuration,
        setIsPlaying,
        handleYouTubeError,
        triggerAudioFallback,
        playSong,
        togglePlay,
        nextTrack: handleNext,
        prevTrack: handlePrev,
        minimizePlayer,
        expandPlayer,
        toggleMinimize,
        stopPlayback,
        closePlayer,
        seek,
        adjustVolume,
        toggleMute,
        changePlaybackSpeed,
        toggleFavorite,
        addToQueue,
        removeFromQueue,
        clearQueue,
        setIsShuffle,
        setIsRepeat,
        startSleepTimer,
        fetchFavorites,
        fetchHistory
      }}
    >
      {children}
    </MusicPlayerContext.Provider>
  )
}

export const useMusicPlayer = () => useContext(MusicPlayerContext)
