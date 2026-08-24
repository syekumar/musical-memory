import { useState } from 'react'
import { useMusicPlayer } from '../context/MusicPlayerContext'
import { useTranslation } from 'react-i18next'
import YouTubeEmbedPlayer from './YouTubeEmbedPlayer'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import {
  Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, ListMusic,
  Shuffle, Repeat, Moon, Info, Trash2, Sparkles, Music, X,
  Maximize2, Square, ChevronUp, Radio, ExternalLink
} from 'lucide-react'

export default function GlobalPlayer() {
  const { t } = useTranslation()
  const {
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
    sleepTimeRemaining,
    openSongInYouTube,
    playSong,
    togglePlay,
    nextTrack,
    prevTrack,
    minimizePlayer,
    expandPlayer,
    stopPlayback,
    seek,
    adjustVolume,
    toggleMute,
    changePlaybackSpeed,
    triggerAudioFallback,
    addToQueue,
    removeFromQueue,
    clearQueue,
    setIsShuffle,
    setIsRepeat,
    startSleepTimer
  } = useMusicPlayer()

  const [showQueue, setShowQueue] = useState(false)
  const [showExplanation, setShowExplanation] = useState(false)
  const [showTimerOptions, setShowTimerOptions] = useState(false)

  if (!currentSong) return null

  const formatTime = (time) => {
    if (isNaN(time)) return '0:00'
    const mins = Math.floor(time / 60)
    const secs = Math.floor(time % 60)
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`
  }

  const handleProgressClick = (e) => {
    if (!duration) return
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = (e.clientX - rect.left) / rect.width
    seek(ratio * duration)
  }

  const formatCountdown = (secs) => {
    if (!secs) return ''
    const m = Math.floor(secs / 60)
    const s = secs % 60
    return `${m}:${s < 10 ? '0' : ''}${s}`
  }

  const videoId = currentSong.playback?.video_id || 
                  currentSong.provider_song_id || 
                  (currentSong.url && currentSong.url.includes('v=') ? currentSong.url.split('v=')[1].split('&')[0] : '')

  const showYouTubeEmbed = playbackMode === 'youtube' && !isFallbackActive && Boolean(videoId)

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. MINI PLAYER (Visible when isMinimized === true)                        */}
      {/* ========================================================================= */}
      {isMinimized && (
        <div
          className="fixed bottom-3 left-3 right-3 lg:left-[260px] z-40 bg-[#0d071d]/95 backdrop-blur-2xl border border-pink-500/25 hover:border-pink-500/40 rounded-2xl shadow-[0_10px_35px_rgba(0,0,0,0.6)] p-2.5 px-4 flex items-center justify-between gap-3 transition-all duration-300 animate-fadeInUp group select-none"
        >
          {/* Slim top progress bar */}
          <div
            onClick={handleProgressClick}
            className="absolute top-0 left-0 right-0 h-1 bg-white/10 hover:h-1.5 rounded-t-2xl overflow-hidden cursor-pointer transition-all"
            title={`Progress: ${formatTime(currentTime)} / ${currentSong.duration || formatTime(duration)}`}
          >
            <div
              className="h-full bg-gradient-to-r from-pink-500 to-purple-500 transition-all duration-150"
              style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
            />
          </div>

          {/* Left: Track Info & Artwork (Click to Expand) */}
          <div
            onClick={expandPlayer}
            className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
            title={t('player.clickToExpand', 'Click anywhere to expand player')}
          >
            <div className="relative flex-shrink-0">
              <img
                src={currentSong.cover || DEFAULT_ALBUM_COVER}
                alt={currentSong.title}
                onError={handleImageError}
                className={`w-10 h-10 rounded-xl object-cover border border-white/10 ${isPlaying ? 'ring-2 ring-pink-500/50 animate-pulse' : ''}`}
              />
              {isPlaying && (
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-[#0d071d] flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h4 className="text-xs font-bold text-white truncate group-hover:text-pink-400 transition-colors">
                  {currentSong.title}
                </h4>
                {isFallbackActive && (
                  <span className="text-[8px] px-1.5 py-0.2 rounded-full bg-pink-500/15 border border-pink-500/25 text-pink-300 font-semibold flex items-center gap-0.5">
                    <Sparkles size={8} /> Audio Stream
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-400 truncate">
                {currentSong.artist} · <span className="text-slate-500">{currentSong.mood || currentSong.genre}</span>
              </p>
            </div>
          </div>

          {/* Center & Right: Mini Controls */}
          <div className="flex items-center gap-2 md:gap-3 flex-shrink-0">
            {/* Timestamp */}
            <span className="text-[10px] font-semibold text-slate-500 hidden sm:inline-block">
              {formatTime(currentTime)} / {currentSong.duration || formatTime(duration)}
            </span>

            {/* Prev Track */}
            <button
              onClick={(e) => { e.stopPropagation(); prevTrack(); }}
              className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/5 bg-transparent border-none cursor-pointer"
              title="Previous Track"
            >
              <SkipBack size={15} fill="currentColor" />
            </button>

            {/* Play/Pause */}
            <button
              onClick={(e) => { e.stopPropagation(); togglePlay(); }}
              className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white shadow-[0_0_12px_rgba(236,72,153,0.4)] hover:scale-105 transition-transform border-none cursor-pointer"
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={14} fill="white" /> : <Play size={14} fill="white" className="ml-0.5" />}
            </button>

            {/* Next Track */}
            <button
              onClick={(e) => { e.stopPropagation(); nextTrack(); }}
              className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/5 bg-transparent border-none cursor-pointer"
              title="Next Track"
            >
              <SkipForward size={15} fill="currentColor" />
            </button>

            {/* Quick Mute Toggle */}
            <button
              onClick={(e) => { e.stopPropagation(); toggleMute(); }}
              className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-white/5 bg-transparent border-none cursor-pointer hidden sm:inline-flex"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted || volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>

            <div className="w-[1px] h-4 bg-white/10 mx-0.5 hidden sm:block" />

            {/* Expand Button */}
            <button
              onClick={(e) => { e.stopPropagation(); expandPlayer(); }}
              className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20 text-pink-300 text-[10px] font-bold transition-all cursor-pointer"
              title="Expand Player"
            >
              <Maximize2 size={11} />
              <span className="hidden md:inline">Expand</span>
            </button>

            {/* Stop Playback Button */}
            <button
              onClick={(e) => { e.stopPropagation(); stopPlayback(); }}
              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors bg-transparent border-none cursor-pointer"
              title="Stop Playback"
            >
              <Square size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. EXPANDED PLAYER (Visible when isMinimized === false)                    */}
      {/* ========================================================================= */}
      <div
        className={`fixed bottom-4 left-4 right-4 lg:left-[260px] z-40 bg-[#0d071d]/95 backdrop-blur-2xl border border-white/10 rounded-3xl p-4 shadow-[0_15px_40px_rgba(0,0,0,0.55)] flex flex-col items-stretch gap-3 transition-all duration-300 animate-fadeInUp ${
          isMinimized ? 'opacity-0 pointer-events-none fixed -top-[9999px] -left-[9999px] w-1 h-1 overflow-hidden !p-0 !border-0' : ''
        }`}
      >
        {/* Main Controls Row */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 w-full">
          {/* Left: Song Info & AI Explanation Trigger */}
          <div className="flex items-center gap-3 w-full md:w-1/3 min-w-0">
            <img
              src={currentSong.cover || DEFAULT_ALBUM_COVER}
              alt={currentSong.title}
              onError={handleImageError}
              className={`w-12 h-12 rounded-xl object-cover border border-white/10 flex-shrink-0 ${isPlaying && currentSong.playback_type !== 'unavailable' ? 'animate-pulse' : ''}`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="text-sm font-semibold text-white truncate">{currentSong.title}</h4>
              </div>
              <p className="text-xs text-slate-400 truncate">{currentSong.artist} · {currentSong.album || 'Single'}</p>
              
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                {/* Fallback Active Badge */}
                {isFallbackActive && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pink-500/15 border border-pink-500/25 text-[9px] text-pink-300 font-semibold"
                    title={fallbackReason || 'High-fidelity audio stream active'}
                  >
                    <Sparkles size={9} /> High-Fidelity Audio Stream
                  </span>
                )}

                {/* Direct Open in YouTube button */}
                <button
                  onClick={() => openSongInYouTube ? openSongInYouTube(currentSong) : window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(`${currentSong.title} ${currentSong.artist || ''} official audio`.trim())}`, '_blank', 'noopener,noreferrer')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-[9px] text-red-400 font-semibold transition-all cursor-pointer"
                  title="Open and play this song directly on YouTube"
                >
                  <ExternalLink size={9} /> Open in YouTube
                </button>

                {/* Switch to Audio stream button if currently in YouTube mode */}
                {showYouTubeEmbed && (
                  <button
                    onClick={() => triggerAudioFallback('User manually selected high-fidelity audio')}
                    className="inline-flex items-center gap-1 text-[9px] text-slate-400 hover:text-pink-300 transition-colors bg-transparent border-none cursor-pointer"
                    title="Switch from video embed to audio stream"
                  >
                    <Music size={9} /> Switch to Audio
                  </button>
                )}

                {/* Explanation Preview */}
                {currentSong.explanation && (
                  <button
                    onClick={() => setShowExplanation(!showExplanation)}
                    className="flex items-center gap-1 text-[10px] font-bold text-pink-400 hover:text-pink-300 transition-colors uppercase tracking-wider bg-transparent border-none cursor-pointer"
                  >
                    <Info size={10} />
                    {showExplanation ? 'Hide AI info' : 'Why recommended?'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Center: Playback Controls & Progress Bar */}
          <div className="flex flex-col items-center gap-2 w-full md:w-2/5">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsShuffle(!isShuffle)}
                className={`transition-colors p-1.5 rounded-lg hover:bg-white/5 bg-transparent border-none cursor-pointer ${isShuffle ? 'text-pink-400' : 'text-slate-400'}`}
                title="Shuffle"
              >
                <Shuffle size={15} />
              </button>
              
              <button onClick={prevTrack} className="text-slate-300 hover:text-white transition-colors bg-transparent border-none cursor-pointer" title="Previous">
                <SkipBack size={18} fill="currentColor" />
              </button>

              <button
                onClick={togglePlay}
                disabled={currentSong.playback_type === 'unavailable' && !isFallbackActive}
                className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white shadow-[0_0_15px_rgba(236,72,153,0.4)] hover:scale-105 transition-transform disabled:opacity-30 disabled:cursor-not-allowed border-none cursor-pointer"
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause size={18} fill="white" /> : <Play size={18} fill="white" className="ml-0.5" />}
              </button>

              <button onClick={nextTrack} className="text-slate-300 hover:text-white transition-colors bg-transparent border-none cursor-pointer" title="Next">
                <SkipForward size={18} fill="currentColor" />
              </button>

              <button
                onClick={() => {
                  if (isRepeat === 'none') setIsRepeat('all')
                  else if (isRepeat === 'all') setIsRepeat('one')
                  else setIsRepeat('none')
                }}
                className={`transition-colors p-1.5 rounded-lg hover:bg-white/5 text-xs font-bold flex items-center gap-0.5 bg-transparent border-none cursor-pointer ${
                  isRepeat !== 'none' ? 'text-pink-400' : 'text-slate-400'
                }`}
                title="Repeat"
              >
                <Repeat size={15} />
                {isRepeat === 'one' && <span className="text-[9px]">1</span>}
              </button>
            </div>

            {/* Progress Bar & Timers */}
            <div className="flex items-center gap-2.5 w-full">
              <span className="text-[10px] font-semibold text-slate-500 w-8 text-right select-none">{formatTime(currentTime)}</span>
              <div
                onClick={handleProgressClick}
                className="flex-1 h-1.5 bg-white/10 rounded-full cursor-pointer relative overflow-hidden group"
              >
                <div
                  className="h-full bg-gradient-to-r from-pink-500 to-purple-500 rounded-full transition-all duration-100"
                  style={{ width: `${duration ? (currentTime / duration) * 100 : 0}%` }}
                />
              </div>
              <span className="text-[10px] font-semibold text-slate-500 w-8 select-none">
                {currentSong.duration || formatTime(duration)}
              </span>
            </div>
          </div>

          {/* Right: Auxiliary Actions (Queue, Speed, Volume, Stop, Minimize X) */}
          <div className="flex items-center justify-end gap-2.5 w-full md:w-1/3">
            {/* Sleep Timer */}
            <div className="relative">
              <button
                onClick={() => setShowTimerOptions(!showTimerOptions)}
                className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors text-xs font-bold flex items-center gap-1 bg-transparent border-none cursor-pointer ${
                  sleepTimeRemaining ? 'text-pink-400' : 'text-slate-400'
                }`}
                title="Sleep Timer"
              >
                <Moon size={15} />
                {sleepTimeRemaining && <span className="text-[9px]">{formatCountdown(sleepTimeRemaining)}</span>}
              </button>

              {showTimerOptions && (
                <div className="absolute bottom-10 right-0 bg-[#0d071d] border border-white/10 rounded-xl p-2 w-32 shadow-xl z-50 flex flex-col gap-1 text-[10px]">
                  <span className="text-slate-500 font-bold px-2 py-1 uppercase tracking-wider">Sleep Timer</span>
                  {[5, 15, 30, 60].map(mins => (
                    <button
                      key={mins}
                      onClick={() => { startSleepTimer(mins); setShowTimerOptions(false); }}
                      className="text-left px-2 py-1.5 rounded-lg text-slate-300 hover:bg-white/5 hover:text-white transition-colors bg-transparent border-none cursor-pointer"
                    >
                      {mins} Min
                    </button>
                  ))}
                  {sleepTimeRemaining && (
                    <button
                      onClick={() => { startSleepTimer(0); setShowTimerOptions(false); }}
                      className="text-left px-2 py-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors font-bold bg-transparent border-none cursor-pointer"
                    >
                      Cancel Timer
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Play Queue Toggle */}
            <button
              onClick={() => setShowQueue(!showQueue)}
              className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors bg-transparent border-none cursor-pointer ${showQueue ? 'text-pink-400' : 'text-slate-400'}`}
              title="Play Queue"
            >
              <ListMusic size={15} />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-1.5 group/vol">
              <button onClick={toggleMute} className="text-slate-400 hover:text-white transition-colors bg-transparent border-none cursor-pointer">
                {muted || volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={muted ? 0 : volume}
                onChange={(e) => adjustVolume(parseFloat(e.target.value))}
                className="w-16 accent-pink-500 bg-slate-800 h-1 rounded-lg cursor-pointer group-hover/vol:w-20 transition-all"
              />
            </div>

            {/* Speed Selector */}
            <select
              value={playbackSpeed}
              onChange={(e) => changePlaybackSpeed(parseFloat(e.target.value))}
              className="bg-white/5 border border-white/5 rounded-xl px-2 py-1 text-[10px] text-slate-300 font-bold outline-none cursor-pointer hover:bg-white/10"
              title="Speed"
            >
              <option value="0.75" className="bg-[#0d071d]">0.75x</option>
              <option value="1.0" className="bg-[#0d071d]">1.0x</option>
              <option value="1.25" className="bg-[#0d071d]">1.25x</option>
              <option value="1.5" className="bg-[#0d071d]">1.5x</option>
              <option value="2.0" className="bg-[#0d071d]">2.0x</option>
            </select>

            <div className="w-[1px] h-5 bg-white/10 mx-1" />

            {/* Stop Playback Button (Separate Action) */}
            <button
              onClick={stopPlayback}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors bg-transparent border-none cursor-pointer"
              title="Stop Playback"
            >
              <Square size={15} />
            </button>

            {/* Minimize Player Button (X icon with tooltip 'Minimize Player') */}
            <button
              onClick={minimizePlayer}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors bg-transparent border-none cursor-pointer"
              title="Minimize Player"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* YouTube Embed Row with Error Resilience (stays mounted when minimized for audio continuity) */}
        {showYouTubeEmbed && (
          <div className={isMinimized ? 'h-0 w-0 overflow-hidden opacity-0 pointer-events-none' : 'w-full'}>
            <YouTubeEmbedPlayer videoId={videoId} title={currentSong.title} />
          </div>
        )}
      </div>

      {/* AI Explanation Toast Alert */}
      {showExplanation && currentSong.explanation && (
        <div className="fixed bottom-24 left-4 right-4 lg:left-[260px] z-50 bg-gradient-to-r from-pink-500/20 to-purple-500/20 border border-pink-500/30 backdrop-blur-xl rounded-xl p-3.5 shadow-2xl flex items-start gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-300">
          <Info size={16} className="text-pink-400 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <h5 className="text-[11px] font-bold text-pink-400 uppercase tracking-wider mb-0.5">AI Recommendation Reason</h5>
            <p className="text-xs text-slate-200 font-medium leading-relaxed">{currentSong.explanation}</p>
          </div>
          <button
            onClick={() => setShowExplanation(false)}
            className="text-slate-400 hover:text-white font-bold text-xs px-1.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* Play Queue Drawer Overlay */}
      {showQueue && (
        <div className="fixed bottom-24 right-4 z-50 bg-[#0d071d]/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-2xl w-80 max-h-[360px] flex flex-col animate-in fade-in slide-in-from-bottom-5">
          <div className="flex items-center justify-between border-b border-white/5 pb-2.5 mb-2.5">
            <div className="flex items-center gap-1.5">
              <ListMusic size={16} className="text-pink-500" />
              <span className="text-xs font-bold text-white uppercase tracking-wider">{t('player.playQueue', 'Play Queue')}</span>
            </div>
            <button
              onClick={clearQueue}
              className="text-[10px] text-rose-400 hover:text-rose-300 flex items-center gap-1 font-bold"
              title="Clear queue"
            >
              <Trash2 size={12} /> {t('player.clearQueue', 'Clear')}
            </button>
          </div>
          
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {queue.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">{t('player.emptyQueue', 'Queue is currently empty')}</p>
            ) : (
              queue.map((song, idx) => {
                const isActive = idx === currentIndex
                return (
                  <div
                    key={song._id + '-' + idx}
                    onClick={() => playSong(song, queue)}
                    className={`flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-colors group ${
                      isActive ? 'bg-pink-500/10 border border-pink-500/20 text-pink-400 font-bold' : 'hover:bg-white/5 text-slate-300'
                    }`}
                  >
                    <span className="text-[10px] text-slate-500 w-4 text-center">{idx + 1}</span>
                    <img
                      src={song.cover || DEFAULT_ALBUM_COVER}
                      alt=""
                      onError={handleImageError}
                      className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate text-white">{song.title}</p>
                      <p className="text-[10px] truncate text-slate-500">{song.artist}</p>
                    </div>
                    {isActive && (
                      <div className="flex items-end gap-0.5 h-3">
                        <div className="w-0.5 h-full bg-pink-500 animate-[barGrow_1.2s_ease-in-out_infinite_alternate]" />
                        <div className="w-0.5 h-3/4 bg-pink-500 animate-[barGrow_0.9s_ease-in-out_infinite_alternate_0.2s]" />
                        <div className="w-0.5 h-1/2 bg-pink-500 animate-[barGrow_1.5s_ease-in-out_infinite_alternate_0.4s]" />
                      </div>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        removeFromQueue(idx)
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity rounded-md hover:bg-white/10"
                      title="Remove from queue"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}
    </>
  )
}
