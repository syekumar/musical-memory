import { useEffect, useRef, useState } from 'react'
import { useMusicPlayer } from '../context/MusicPlayerContext'
import { AlertCircle, Music, ExternalLink, RefreshCw, Sparkles, Play, Pause } from 'lucide-react'
import { openInYouTube, getYouTubeSearchUrl, searchSongOnYouTube } from '../services/youtubeSearch'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'

// Robust Singleton loader for YouTube IFrame API with polling & timeout
let ytApiPromise = null
function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Window not defined'))
  
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT)
  }

  if (ytApiPromise) return ytApiPromise

  ytApiPromise = new Promise((resolve) => {
    // Check if already available via interval
    const checkInterval = setInterval(() => {
      if (window.YT && typeof window.YT.Player === 'function') {
        clearInterval(checkInterval)
        clearTimeout(timeoutId)
        resolve(window.YT)
      }
    }, 100)

    // Fallback timeout to prevent hanging forever
    const timeoutId = setTimeout(() => {
      clearInterval(checkInterval)
      if (window.YT && typeof window.YT.Player === 'function') {
        resolve(window.YT)
      } else {
        console.warn('[YouTube API] Load timed out, using iframe fallback.')
        resolve(null)
      }
    }, 4500)

    // Inject script if not present
    let tag = document.getElementById('youtube-iframe-api')
    if (!tag) {
      tag = document.createElement('script')
      tag.id = 'youtube-iframe-api'
      tag.src = 'https://www.youtube.com/iframe_api'
      const firstScriptTag = document.getElementsByTagName('script')[0]
      if (firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag)
      } else {
        document.head.appendChild(tag)
      }
    }

    const previousOnYouTubeIframeAPIReady = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousOnYouTubeIframeAPIReady === 'function') {
        previousOnYouTubeIframeAPIReady()
      }
      clearInterval(checkInterval)
      clearTimeout(timeoutId)
      resolve(window.YT)
    }
  })

  return ytApiPromise
}

export default function YouTubeEmbedPlayer({ videoId, title }) {
  const {
    currentSong,
    isPlaying,
    volume,
    muted,
    playbackSpeed,
    ytPlayerRef,
    setCurrentTime,
    setDuration,
    setIsPlaying,
    handleYouTubeError,
    playSong
  } = useMusicPlayer()

  const playerContainerRef = useRef(null)
  const playerInstanceRef = useRef(null)
  const timeIntervalRef = useRef(null)
  const [loadError, setLoadError] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [retrying, setRetrying] = useState(false)
  const [useIframeFallback, setUseIframeFallback] = useState(false)

  // Initialize YT Player
  useEffect(() => {
    if (!videoId) return
    let isCancelled = false
    setLoadError(false)
    setIsReady(false)
    setUseIframeFallback(false)

    loadYouTubeIframeApi().then((YT) => {
      if (isCancelled || !playerContainerRef.current) return

      if (!YT || typeof YT.Player !== 'function') {
        // Fallback to direct iframe
        setUseIframeFallback(true)
        setIsReady(true)
        return
      }

      // Destroy old instance if any
      if (playerInstanceRef.current && typeof playerInstanceRef.current.destroy === 'function') {
        try {
          playerInstanceRef.current.destroy()
        } catch {}
      }

      const playerElementId = `yt-player-${Math.random().toString(36).substring(2, 9)}`
      const playerDiv = document.createElement('div')
      playerDiv.id = playerElementId
      playerDiv.className = 'w-full h-full rounded-2xl'
      
      if (playerContainerRef.current) {
        playerContainerRef.current.innerHTML = ''
        playerContainerRef.current.appendChild(playerDiv)
      }

      try {
        const player = new YT.Player(playerElementId, {
          videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: isPlaying ? 1 : 0,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            enablejsapi: 1,
            origin: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001',
            iv_load_policy: 3
          },
          events: {
            onReady: (event) => {
              if (isCancelled) return
              playerInstanceRef.current = event.target
              ytPlayerRef.current = event.target
              setIsReady(true)

              event.target.setVolume(muted ? 0 : volume * 100)
              if (muted) event.target.mute()
              event.target.setPlaybackRate(playbackSpeed)

              const totalDur = event.target.getDuration()
              if (totalDur && totalDur > 0) setDuration(totalDur)

              if (isPlaying) {
                event.target.playVideo()
              }
            },
            onStateChange: (event) => {
              if (isCancelled) return
              if (event.data === YT.PlayerState.PLAYING) {
                setIsPlaying(true)
                const totalDur = event.target.getDuration()
                if (totalDur && totalDur > 0) setDuration(totalDur)

                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current)
                timeIntervalRef.current = setInterval(() => {
                  if (playerInstanceRef.current && typeof playerInstanceRef.current.getCurrentTime === 'function') {
                    const curr = playerInstanceRef.current.getCurrentTime()
                    if (!isNaN(curr)) setCurrentTime(curr)
                  }
                }, 500)
              } else if (event.data === YT.PlayerState.PAUSED) {
                setIsPlaying(false)
                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current)
              } else if (event.data === YT.PlayerState.ENDED) {
                setIsPlaying(false)
                if (timeIntervalRef.current) clearInterval(timeIntervalRef.current)
              }
            },
            onError: (event) => {
              console.warn(`[YouTubeEmbedPlayer] Error code: ${event.data} for video: ${videoId}`)
              setLoadError(true)
              if (timeIntervalRef.current) clearInterval(timeIntervalRef.current)
              handleYouTubeError(event.data)
            }
          }
        })

        playerInstanceRef.current = player
        ytPlayerRef.current = player
      } catch (err) {
        console.warn('[YouTubeEmbedPlayer] Player construct error, using direct iframe fallback:', err)
        setUseIframeFallback(true)
        setIsReady(true)
      }
    }).catch((err) => {
      console.error('[YouTubeEmbedPlayer] API load error:', err)
      setUseIframeFallback(true)
      setIsReady(true)
    })

    return () => {
      isCancelled = true
      if (timeIntervalRef.current) clearInterval(timeIntervalRef.current)
      if (playerInstanceRef.current && typeof playerInstanceRef.current.destroy === 'function') {
        try {
          playerInstanceRef.current.destroy()
        } catch {}
      }
      playerInstanceRef.current = null
      ytPlayerRef.current = null
    }
  }, [videoId])

  // Sync Play / Pause on prop changes
  useEffect(() => {
    if (!playerInstanceRef.current || !isReady) return
    try {
      if (isPlaying) {
        playerInstanceRef.current.playVideo()
      } else {
        playerInstanceRef.current.pauseVideo()
      }
    } catch {}
  }, [isPlaying, isReady])

  // Sync Volume
  useEffect(() => {
    if (!playerInstanceRef.current || !isReady) return
    try {
      playerInstanceRef.current.setVolume(muted ? 0 : volume * 100)
      if (muted) playerInstanceRef.current.mute()
      else playerInstanceRef.current.unMute()
    } catch {}
  }, [volume, muted, isReady])

  const handleRetryAlternative = async () => {
    if (!currentSong) return
    setRetrying(true)
    try {
      const res = await searchSongOnYouTube({
        title: currentSong.title,
        artist: currentSong.artist,
        forceSearch: true
      })
      if (res && res.videoId && res.videoId !== videoId) {
        playSong({
          ...currentSong,
          provider: 'youtube',
          provider_song_id: res.videoId,
          playback_type: 'provider_embed',
          url: res.videoUrl,
          embed_url: res.embedUrl,
          playback: {
            ...(currentSong.playback || {}),
            video_id: res.videoId,
            video_url: res.videoUrl,
            embed_url: res.embedUrl
          }
        })
      } else {
        openInYouTube(currentSong, getYouTubeSearchUrl(currentSong))
      }
    } catch (e) {
      openInYouTube(currentSong, getYouTubeSearchUrl(currentSong))
    } finally {
      setRetrying(false)
    }
  }

  const coverUrl = currentSong?.cover || DEFAULT_ALBUM_COVER
  const songTitle = title || currentSong?.title || 'MoodMusic AI Song'
  const songArtist = currentSong?.artist || 'Official Audio'

  return (
    <div className="w-full h-48 md:h-52 rounded-2xl overflow-hidden border border-white/10 shadow-2xl mt-1 bg-[#0a0518] relative group">
      
      {/* 1. Ambient Background Visualizer (Always renders - NEVER blank black) */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          src={coverUrl}
          alt=""
          onError={handleImageError}
          className="w-full h-full object-cover filter blur-2xl opacity-30 scale-125 transform transition-transform duration-1000"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0d071d] via-[#0d071d]/60 to-transparent" />
      </div>

      {/* 2. Loading / Initializing Visualizer Card (Shown while connecting or if player is buffering) */}
      {!isReady && !loadError && (
        <div className="absolute inset-0 z-10 flex items-center justify-between p-6 backdrop-blur-sm animate-fade-in">
          <div className="flex items-center gap-4">
            <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-pink-500/30 shadow-lg shadow-pink-500/10 flex-shrink-0">
              <img
                src={coverUrl}
                alt={songTitle}
                onError={handleImageError}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <RefreshCw size={20} className="text-pink-400 animate-spin" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-pink-400 bg-pink-500/15 border border-pink-500/25 px-2 py-0.5 rounded-full animate-pulse">
                  <Sparkles size={10} /> Connecting to YouTube...
                </span>
              </div>
              <h4 className="text-sm font-bold text-white mt-1 truncate max-w-[240px] md:max-w-md">{songTitle}</h4>
              <p className="text-xs text-slate-400 truncate">{songArtist}</p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 h-6">
            <div className="w-1 h-full bg-pink-500 rounded-full animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
            <div className="w-1 h-3/4 bg-purple-500 rounded-full animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
            <div className="w-1 h-full bg-pink-400 rounded-full animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
            <div className="w-1 h-1/2 bg-rose-500 rounded-full animate-[barGrow_1.1s_ease-in-out_infinite_alternate_0.1s]" />
          </div>
        </div>
      )}

      {/* 3. Direct Iframe Fallback (If API script was blocked or timed out) */}
      {useIframeFallback && !loadError ? (
        <iframe
          src={`https://www.youtube.com/embed/${videoId}?autoplay=${isPlaying ? 1 : 0}&enablejsapi=1&playsinline=1&rel=0&modestbranding=1&origin=${typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : ''}`}
          title={songTitle}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="w-full h-full border-0 relative z-10"
        />
      ) : (
        /* 4. YT.Player JS Container */
        <div
          ref={playerContainerRef}
          className={`w-full h-full relative z-10 transition-opacity duration-500 ${isReady && !loadError ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      
      {/* 5. Error Overlay (Friendly, actionable fallback with YouTube Search) */}
      {loadError && (
        <div className="absolute inset-0 bg-[#0d071d]/95 backdrop-blur-md flex flex-col items-center justify-center gap-3 p-4 text-center z-20 animate-fade-in">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
            <AlertCircle size={22} className="text-amber-400" />
          </div>
          <div className="max-w-md">
            <p className="text-xs text-white font-bold mb-1">
              External embedding restricted for "{songTitle}"
            </p>
            <p className="text-[11px] text-slate-400">
              The video owner restricted in-app embedding. You can watch the official song on YouTube or load an alternative video stream.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap justify-center mt-1">
            <button
              onClick={() => openInYouTube(currentSong, getYouTubeSearchUrl(currentSong))}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-red-600/30"
              title="Open the official song on YouTube in a new tab"
            >
              <ExternalLink size={14} />
              Open on YouTube
            </button>
            <button
              onClick={handleRetryAlternative}
              disabled={retrying}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
              title="Search and load alternative video version"
            >
              <RefreshCw size={13} className={retrying ? 'animate-spin' : ''} />
              {retrying ? 'Searching...' : 'Find Alternative Video'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

