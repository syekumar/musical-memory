import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import GlassCard from '../components/GlassCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { handleImageError, DEFAULT_ALBUM_COVER } from '../utils/imageFallback'
import {
  Shield, BarChart2, Music, Users, PlusCircle, Trash2, Edit3, CheckCircle,
  XCircle, Ban, ArrowRightLeft, Sparkles, LogOut, Check, X, Database, RefreshCw
} from 'lucide-react'

export default function AdminDashboard() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('stats')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ songs: 0, users: 0, activeUsers: 0, moodLogs: 0 })

  // Lists
  const [songs, setSongs] = useState([])
  const [users, setUsers] = useState([])
  const [songsPage, setSongsPage] = useState(1)
  const [songsTotalPages, setSongsTotalPages] = useState(1)

  // Modals & Forms
  const [showAddSong, setShowAddSong] = useState(false)
  const [songForm, setSongForm] = useState({
    title: '', artist: '', singer: '', album: '', duration: '3:00',
    mood: 'Relaxed', genre: 'Pop', language: 'English',
    cover: '', url: '', lyrics: '',
    industry: 'Hollywood', release_year: 2024, explicit_content: false, tags: ''
  })
  
  const [editingSong, setEditingSong] = useState(null) // holds song object if editing
  const [actionLoading, setActionLoading] = useState(false)
  const [uploadingField, setUploadingField] = useState(null) // 'cover' or 'url'

  const [availableLanguages, setAvailableLanguages] = useState([])
  const [availableMoods, setAvailableMoods] = useState([])
  const [availableIndustries, setAvailableIndustries] = useState([])
  const [availableGenres, setAvailableGenres] = useState([])

  // Dataset management state
  const [datasetStats, setDatasetStats] = useState(null)
  const [datasetStatsLoading, setDatasetStatsLoading] = useState(false)
  const [importStatus, setImportStatus] = useState(null)  // null | 'running' | 'done' | 'error'
  const [importMessage, setImportMessage] = useState('')

  // Submit Bulk Ingestion request to Backend
  const submitImport = async (songsList) => {
    setActionLoading(true)
    try {
      const res = await api.post('/music/import', { songs: songsList })
      if (res.data.success) {
        const { totalProcessed, imported, updated, failed } = res.data.summary
        toast.success(`Import complete! Created: ${imported}, Updated: ${updated}, Failed: ${failed}`)
        if (res.data.errors && res.data.errors.length > 0) {
          console.warn('🔥 Ingestion Errors:', res.data.errors)
        }
        await loadDashboardData()
      } else {
        toast.error(res.data.message || 'Bulk import failed')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Bulk import network/server error')
    } finally {
      setActionLoading(false)
    }
  }

  // Handle JSON Import
  const handleJsonFileImport = (e) => {
    const file = e.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = async (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result)
        const songsArray = Array.isArray(parsed) ? parsed : (parsed.songs || [])
        if (songsArray.length === 0) {
          toast.error('No songs array found in JSON file')
          return
        }
        await submitImport(songsArray)
      } catch (err) {
        toast.error('Failed to parse JSON file: ' + err.message)
      }
    }
    reader.readAsText(file)
  }

  // Helper to parse a CSV line, respecting double quotes
  const parseCsvLine = (line) => {
    const result = []
    let current = ''
    let inQuotes = false
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"' || char === "'") {
        inQuotes = !inQuotes
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    result.push(current.trim())
    return result
  }

  // Handle CSV Import
  const handleCsvPasteImport = async () => {
    const textarea = document.getElementById('csv-text-input')
    const rawText = textarea?.value?.trim()
    if (!rawText) {
      toast.error('Please paste CSV data first')
      return
    }

    try {
      const lines = rawText.split('\n').map(line => line.trim()).filter(Boolean)
      if (lines.length < 2) {
        toast.error('CSV data must contain a header row and at least one data row')
        return
      }

      const headers = parseCsvLine(lines[0])
      const parsedSongs = []

      for (let i = 1; i < lines.length; i++) {
        const values = parseCsvLine(lines[i])
        const songObj = {}
        headers.forEach((header, idx) => {
          const key = header.toLowerCase().replace(/['"]/g, '').trim()
          let val = values[idx] || ''
          val = typeof val === 'string' ? val.replace(/^["']|["']$/g, '').trim() : val
          songObj[key] = val
        })
        parsedSongs.push(songObj)
      }

      if (parsedSongs.length === 0) {
        toast.error('No songs parsed from CSV')
        return
      }

      await submitImport(parsedSongs)
      if (textarea) textarea.value = ''
    } catch (err) {
      toast.error('CSV Parsing failed: ' + err.message)
    }
  }

  // Redirect if not admin
  useEffect(() => {
    if (user && user.role !== 'admin') {
      toast.error('Access Denied. Admins Only.')
      navigate('/dashboard')
    }
  }, [user, navigate])

  // Fetch initial dashboard stats
  const fetchStats = async () => {
    try {
      const res = await api.get('/music/stats')
      setStats(res.data)
    } catch (err) {
      toast.error('Failed to load statistics')
    }
  }

  // Fetch songs
  const fetchSongs = async (page = 1) => {
    try {
      const res = await api.get(`/music/songs?page=${page}&limit=10`)
      setSongs(res.data.songs)
      setSongsPage(res.data.pagination.page)
      setSongsTotalPages(res.data.pagination.pages)
    } catch (err) {
      toast.error('Failed to fetch songs list')
    }
  }

  // Fetch users
  const fetchUsers = async () => {
    try {
      const res = await api.get('/users')
      setUsers(res.data)
    } catch (err) {
      toast.error('Failed to fetch user list')
    }
  }

  const loadDashboardData = async () => {
    setLoading(true)
    const fetchMetadata = async () => {
      try {
        const [langRes, moodRes, indRes, genreRes] = await Promise.all([
          api.get('/languages'),
          api.get('/moods'),
          api.get('/industries'),
          api.get('/genres')
        ])
        setAvailableLanguages(langRes.data)
        setAvailableMoods(moodRes.data)
        setAvailableIndustries(indRes.data)
        setAvailableGenres(genreRes.data)
      } catch (err) {
        console.error('Failed to load metadata in admin:', err)
      }
    }
    await Promise.all([fetchStats(), fetchSongs(1), fetchUsers(), fetchMetadata()])
    setLoading(false)
  }

  useEffect(() => {
    if (user && user.role === 'admin') {
      loadDashboardData()
    }
  }, [user])

  const handleFileUpload = async (e, field) => {
    const file = e.target.files[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)

    setUploadingField(field)
    try {
      const res = await api.post('/music/admin/upload-media', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      if (res.data.success) {
        setSongForm(p => ({ ...p, [field]: res.data.url }))
        toast.success(`${field === 'cover' ? 'Cover artwork' : 'Audio track'} uploaded successfully!`)
      } else {
        toast.error(res.data.message || 'Upload failed')
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'File upload failed')
    } finally {
      setUploadingField(null)
    }
  }

  // Songs Operations
  const handleAddSongSubmit = async (e) => {
    e.preventDefault()
    if (!songForm.title || !songForm.artist || !songForm.url) {
      toast.error('Title, Artist, and Audio URL are required')
      return
    }

    setActionLoading(true)
    try {
      const payload = {
        ...songForm,
        tags: typeof songForm.tags === 'string' 
          ? songForm.tags.split(',').map(t => t.trim()).filter(Boolean) 
          : songForm.tags
      }

      if (editingSong) {
        await api.put(`/music/songs/${editingSong._id}`, payload)
        toast.success('Song updated successfully!')
      } else {
        await api.post('/music/songs', payload)
        toast.success('Song added successfully!')
      }
      setSongForm({
        title: '', artist: '', singer: '', album: '', duration: '3:00',
        mood: 'Relaxed', genre: 'Pop', language: 'English',
        cover: '', url: '', lyrics: '',
        industry: 'Hollywood', release_year: 2024, explicit_content: false, tags: ''
      })
      setEditingSong(null)
      setShowAddSong(false)
      loadDashboardData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Song operation failed')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEditClick = (song) => {
    setEditingSong(song)
    setSongForm({
      title: song.title || '',
      artist: song.artist || '',
      singer: song.singer || '',
      album: song.album || '',
      duration: song.duration || '3:00',
      mood: song.mood || 'Relaxed',
      genre: song.genre || 'Pop',
      language: song.language || 'English',
      cover: song.cover || '',
      url: song.url || '',
      lyrics: song.lyrics || '',
      industry: song.industry || 'Hollywood',
      release_year: song.release_year || 2024,
      explicit_content: !!song.explicit_content,
      tags: Array.isArray(song.tags) ? song.tags.join(', ') : ''
    })
    setShowAddSong(true)
  }

  const handleDeleteSong = async (id) => {
    if (!window.confirm('Are you sure you want to delete this song?')) return
    try {
      await api.delete(`/music/songs/${id}`)
      toast.success('Song deleted')
      loadDashboardData()
    } catch (err) {
      toast.error('Failed to delete song')
    }
  }

  const handleToggleApprove = async (song) => {
    try {
      const nextApproved = !song.approved
      await api.patch(`/music/songs/${song._id}/approve`, { approved: nextApproved })
      toast.success(nextApproved ? 'Song approved!' : 'Song rejected')
      loadDashboardData()
    } catch (err) {
      toast.error('Approval toggle failed')
    }
  }

  // Users Operations
  const handleToggleUserBan = async (u) => {
    const nextStatus = u.status === 'active' ? 'banned' : 'active'
    if (!window.confirm(`Are you sure you want to set status of ${u.name} to ${nextStatus}?`)) return
    try {
      await api.patch(`/users/${u._id}/status`, { status: nextStatus })
      toast.success(`User status updated to ${nextStatus}`)
      loadDashboardData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user status')
    }
  }

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return
    try {
      await api.delete(`/users/${id}`)
      toast.success('User deleted')
      loadDashboardData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user')
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center bg-[#040209]">
          <LoadingSpinner size="lg" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 p-6 lg:p-8 flex flex-col overflow-y-auto">
        
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Shield size={24} className="text-purple-400" /> Admin Control Room
            </h1>
            <p className="text-slate-400 text-sm mt-1">Manage database songs, user policies, and track statistics</p>
          </div>
          <button
            onClick={() => { setEditingSong(null); setSongForm({
              title: '', artist: '', singer: '', album: '', duration: '3:00',
              mood: 'Relaxed', genre: 'Pop', language: 'English',
              cover: '', url: '', lyrics: ''
            }); setShowAddSong(true); }}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <PlusCircle size={16} /> Add New Song
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-white/5 gap-6 mb-6">
          {[
            { id: 'stats', label: 'Stats Overview', icon: BarChart2 },
            { id: 'songs', label: 'Songs Manager', icon: Music },
            { id: 'users', label: 'Users Manager', icon: Users },
            { id: 'dataset', label: 'Dataset Manager', icon: Database }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === tab.id
                  ? 'border-pink-500 text-pink-400'
                  : 'border-transparent text-slate-500 hover:text-white'
              }`}
            >
              <tab.icon size={16} /> {tab.label}
            </button>
          ))}
        </div>

        {/* ── STATS TAB ── */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Database Tracks', val: stats.songs, color: 'text-pink-400', icon: Music },
                { label: 'Registered Accounts', val: stats.users, color: 'text-purple-400', icon: Users },
                { label: 'Active User Pool', val: stats.activeUsers, color: 'text-emerald-400', icon: Users },
                { label: 'Logged Mood Logs', val: stats.moodLogs, color: 'text-amber-400', icon: Sparkles }
              ].map(card => (
                <GlassCard key={card.label} className="!p-4 relative overflow-hidden group">
                  <card.icon className="absolute right-4 bottom-4 w-12 h-12 text-white/5 group-hover:scale-110 transition-transform duration-300" />
                  <p className="text-xs text-slate-500 font-semibold uppercase">{card.label}</p>
                  <p className={`text-2xl font-extrabold mt-2 ${card.color}`}>{card.val}</p>
                </GlassCard>
              ))}
            </div>

            <GlassCard>
              <h3 className="text-sm font-semibold text-white mb-4">Mood Logs Distribution Metrics</h3>
              {stats.moodDistribution && stats.moodDistribution.length > 0 ? (
                <div className="space-y-3">
                  {stats.moodDistribution.map(item => {
                    const percentage = Math.round((item.count / (stats.moodLogs || 1)) * 100)
                    return (
                      <div key={item._id}>
                        <div className="flex justify-between items-center text-xs text-slate-400 font-semibold mb-1">
                          <span>{item._id || 'Unknown'}</span>
                          <span>{item.count} logs ({percentage}%)</span>
                        </div>
                        <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                          <div className="h-full bg-pink-500 rounded-full" style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">No mood log statistics available yet.</p>
              )}
            </GlassCard>
          </div>
        )}

        {/* ── SONGS TAB ── */}
        {activeTab === 'songs' && (
          <div className="space-y-6">
            {/* Batch Ingestion UI */}
            <GlassCard>
              <h3 className="text-sm font-semibold text-white mb-2 flex items-center gap-2">
                <ArrowRightLeft size={16} className="text-pink-400" /> Batch Ingest Songs (JSON/CSV)
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Drag & drop or upload a JSON file containing a list of songs, or paste comma-separated CSV rows. Columns: <code className="bg-black/30 px-1 py-0.5 rounded text-pink-300">title, artist, url, audio_url, mood, moods, industry, genre, language, cover_image, tags, explicit_content</code>
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* File Dropzone */}
                <div 
                  className="border border-dashed border-white/10 hover:border-pink-500/50 rounded-xl p-6 text-center cursor-pointer transition-all bg-white/[0.01] hover:bg-white/[0.02] flex flex-col items-center justify-center min-h-[140px]"
                  onClick={() => document.getElementById('batch-file-input').click()}
                >
                  <PlusCircle className="w-8 h-8 text-slate-400 mb-2 group-hover:text-pink-400" />
                  <span className="text-xs font-semibold text-white">Choose JSON File</span>
                  <span className="text-[10px] text-slate-500 mt-1">Upload song dataset (.json)</span>
                  <input 
                    type="file" 
                    id="batch-file-input" 
                    accept=".json"
                    className="hidden" 
                    onChange={handleJsonFileImport}
                  />
                </div>
                
                {/* CSV Raw Paste */}
                <div className="flex flex-col gap-2">
                  <textarea 
                    placeholder='Paste CSV here... e.g.
title, artist, url, mood, language, industry
"My Song", "My Artist", "https://audio.mp3", "Happy", "Telugu", "Tollywood"'
                    className="input-field font-mono text-[10px] h-[100px] p-3 resize-none bg-black/40 border border-white/5 rounded-xl text-slate-300"
                    id="csv-text-input"
                  />
                  <button 
                    onClick={handleCsvPasteImport}
                    className="btn-secondary py-2 text-xs font-semibold w-full"
                  >
                    Ingest CSV Data
                  </button>
                </div>
              </div>
            </GlassCard>

            <GlassCard>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold">
                    <th className="py-3 px-4">Title / Artist</th>
                    <th className="py-3 px-4">Album</th>
                    <th className="py-3 px-4">Mood / Genre</th>
                    <th className="py-3 px-4">Language</th>
                    <th className="py-3 px-4">Approval Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {songs.map(song => (
                    <tr key={song._id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <img
                          src={song.cover || DEFAULT_ALBUM_COVER}
                          alt={song.title}
                          onError={handleImageError}
                          className="w-9 h-9 rounded object-cover flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate max-w-[150px]">{song.title}</p>
                          <p className="text-slate-500 truncate max-w-[150px]">{song.artist}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-medium truncate max-w-[120px]">{song.album || 'N/A'}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-pink-500/10 text-pink-400 border border-pink-500/10 mr-1.5">{song.mood}</span>
                        <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/10">{song.genre}</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-medium">{song.language}</td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() => handleToggleApprove(song)}
                          className={`flex items-center gap-1 font-semibold ${
                            song.approved ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {song.approved ? <CheckCircle size={14} /> : <XCircle size={14} />}
                          {song.approved ? 'Approved' : 'Rejected'}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEditClick(song)}
                            className="p-1.5 text-slate-400 hover:text-pink-400 rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteSong(song._id)}
                            className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-white/5 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex justify-between items-center mt-4 pt-4 border-t border-white/5 text-xs text-slate-400">
              <span>Page {songsPage} of {songsTotalPages}</span>
              <div className="flex gap-2">
                <button
                  disabled={songsPage <= 1}
                  onClick={() => fetchSongs(songsPage - 1)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all font-semibold"
                >
                  Previous
                </button>
                <button
                  disabled={songsPage >= songsTotalPages}
                  onClick={() => fetchSongs(songsPage + 1)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-30 transition-all font-semibold"
                >
                  Next
                </button>
              </div>
            </div>
          </GlassCard>
          </div>
        )}

        {/* ── USERS TAB ── */}
        {activeTab === 'users' && (
          <GlassCard>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-white/5 text-slate-400 font-semibold">
                    <th className="py-3 px-4">Name / Username</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {users.map(u => (
                    <tr key={u._id} className="hover:bg-white/5 transition-colors">
                      <td className="py-3.5 px-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-500 flex items-center justify-center font-bold text-white text-[10px]">
                          {u.name?.[0]?.toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-white">{u.name}</p>
                          <p className="text-slate-500">@{u.username || 'n/a'}</p>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-400 font-medium">{u.email}</td>
                      <td className="py-3.5 px-4 text-slate-400 font-medium">{u.phone || 'N/A'}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider ${
                          u.role === 'admin' ? 'bg-red-500/10 text-red-400 border border-red-500/15' : 'bg-slate-700/20 text-slate-400'
                        }`}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded font-semibold ${
                          u.status === 'active' ? 'text-emerald-400 bg-emerald-500/5' : 'text-rose-400 bg-rose-500/5'
                        }`}>
                          {u.status === 'active' ? 'Active' : 'Banned'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {u._id !== user._id ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => handleToggleUserBan(u)}
                              className={`p-1.5 rounded-lg hover:bg-white/5 transition-colors ${
                                u.status === 'active' ? 'text-slate-400 hover:text-amber-400' : 'text-amber-400 hover:text-emerald-400'
                              }`}
                              title={u.status === 'active' ? 'Ban User' : 'Unban User'}
                            >
                              <Ban size={14} />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(u._id)}
                              className="p-1.5 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-white/5 transition-colors"
                              title="Delete User"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-600 font-bold pr-2">YOU</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )}

      </main>

      {/* Add / Edit Song Modal Overlay */}
      {showAddSong && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="glass-card w-full max-w-xl p-6 border border-pink-500/20 relative my-8">
            <h3 className="text-lg font-bold text-white mb-4">
              {editingSong ? `Edit Track: ${editingSong.title}` : 'Add New Track Entry'}
            </h3>

            <form onSubmit={handleAddSongSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Song Title</label>
                  <input
                    type="text"
                    value={songForm.title}
                    onChange={e => setSongForm(p => ({ ...p, title: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="e.g. Moonlight Sonata"
                    required
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Artist / Band</label>
                  <input
                    type="text"
                    value={songForm.artist}
                    onChange={e => setSongForm(p => ({ ...p, artist: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="e.g. Beethoven"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Singer (Optional)</label>
                  <input
                    type="text"
                    value={songForm.singer}
                    onChange={e => setSongForm(p => ({ ...p, singer: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="Soloist"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Album</label>
                  <input
                    type="text"
                    value={songForm.album}
                    onChange={e => setSongForm(p => ({ ...p, album: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="Classical Hits"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Duration</label>
                  <input
                    type="text"
                    value={songForm.duration}
                    onChange={e => setSongForm(p => ({ ...p, duration: e.target.value }))}
                    className="input-field text-sm"
                    placeholder="3:20"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Mood Vibe</label>
                  <select
                    value={songForm.mood}
                    onChange={e => setSongForm(p => ({ ...p, mood: e.target.value }))}
                    className="input-field text-sm bg-[#0c0817] cursor-pointer"
                  >
                    {availableMoods.map(x => (
                      <option key={x.mood_id} value={x.mood_name}>{x.mood_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Genre</label>
                  <select
                    value={songForm.genre}
                    onChange={e => setSongForm(p => ({ ...p, genre: e.target.value }))}
                    className="input-field text-sm bg-[#0c0817] cursor-pointer"
                  >
                    {availableGenres.map(x => (
                      <option key={x.genre_id} value={x.genre_name}>{x.genre_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Language</label>
                  <select
                    value={songForm.language}
                    onChange={e => setSongForm(p => ({ ...p, language: e.target.value }))}
                    className="input-field text-sm bg-[#0c0817] cursor-pointer"
                  >
                    {availableLanguages.map(x => (
                      <option key={x.language_id} value={x.language_name}>{x.language_name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Music Industry</label>
                  <select
                    value={songForm.industry || 'Hollywood'}
                    onChange={e => setSongForm(p => ({ ...p, industry: e.target.value }))}
                    className="input-field text-sm bg-[#0c0817] cursor-pointer"
                  >
                    {availableIndustries.map(x => (
                      <option key={x.id} value={x.name}>{x.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Release Year</label>
                  <input
                    type="number"
                    value={songForm.release_year || 2024}
                    onChange={e => setSongForm(p => ({ ...p, release_year: parseInt(e.target.value) || 2024 }))}
                    className="input-field text-sm"
                    placeholder="2024"
                  />
                </div>
                <div className="flex items-center gap-2 mt-5">
                  <input
                    type="checkbox"
                    id="explicit_content_checkbox"
                    checked={!!songForm.explicit_content}
                    onChange={e => setSongForm(p => ({ ...p, explicit_content: e.target.checked }))}
                    className="w-4 h-4 rounded border-white/10 bg-[#0c0817] text-pink-500 focus:ring-0 cursor-pointer"
                  />
                  <label htmlFor="explicit_content_checkbox" className="text-[10px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer">Explicit Content</label>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Tags (Comma-separated)</label>
                <input
                  type="text"
                  value={songForm.tags || ''}
                  onChange={e => setSongForm(p => ({ ...p, tags: e.target.value }))}
                  className="input-field text-sm"
                  placeholder="melody, romantic, hit"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Cover Artwork Image</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={songForm.cover}
                    onChange={e => setSongForm(p => ({ ...p, cover: e.target.value }))}
                    className="input-field text-sm flex-1"
                    placeholder="https://images.unsplash.com/... or blank for default"
                  />
                  <label className="btn-secondary px-3 flex items-center justify-center cursor-pointer text-xs font-semibold select-none flex-shrink-0">
                    {uploadingField === 'cover' ? <LoadingSpinner size="sm" /> : <PlusCircle size={14} />}
                    <span className="ml-1.5">{uploadingField === 'cover' ? 'Uploading...' : 'Upload File'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={e => handleFileUpload(e, 'cover')}
                      disabled={!!uploadingField}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Audio Source Stream URL</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={songForm.url}
                    onChange={e => setSongForm(p => ({ ...p, url: e.target.value }))}
                    className="input-field text-sm flex-1"
                    placeholder="https://example.com/stream.mp3"
                    required
                  />
                  <label className="btn-secondary px-3 flex items-center justify-center cursor-pointer text-xs font-semibold select-none flex-shrink-0">
                    {uploadingField === 'url' ? <LoadingSpinner size="sm" /> : <PlusCircle size={14} />}
                    <span className="ml-1.5">{uploadingField === 'url' ? 'Uploading...' : 'Upload File'}</span>
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={e => handleFileUpload(e, 'url')}
                      disabled={!!uploadingField}
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Lyrics Content</label>
                <textarea
                  value={songForm.lyrics}
                  onChange={e => setSongForm(p => ({ ...p, lyrics: e.target.value }))}
                  className="input-field text-sm h-20 resize-none"
                  placeholder="Paste lyrics here..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAddSong(false); setEditingSong(null); }}
                  className="btn-secondary flex-1 py-2 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="btn-primary flex-1 py-2 font-bold flex items-center justify-center"
                >
                  {actionLoading ? <LoadingSpinner size="sm" /> : editingSong ? 'Update Track' : 'Create Track'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        {/* ── DATASET TAB ── */}
        {activeTab === 'dataset' && (
          <div className="space-y-6">
            {/* Header row */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Database size={20} className="text-emerald-400" /> Spotify CSV Dataset Management
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Import & manage the <code className="bg-black/30 px-1 rounded text-emerald-300">universal_top_spotify_songs.csv</code> dataset (24,983 unique songs).
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    setDatasetStatsLoading(true)
                    try {
                      const res = await api.get('/music/stats')
                      setDatasetStats(res.data.stats)
                    } catch (e) {
                      toast.error('Failed to load dataset stats')
                    } finally {
                      setDatasetStatsLoading(false)
                    }
                  }}
                  className="btn-secondary flex items-center gap-2 text-xs py-2 px-4"
                  disabled={datasetStatsLoading}
                >
                  <RefreshCw size={14} className={datasetStatsLoading ? 'animate-spin' : ''} />
                  {datasetStatsLoading ? 'Loading...' : 'Refresh Stats'}
                </button>
                <button
                  onClick={async () => {
                    if (importStatus === 'running') return
                    setImportStatus('running')
                    setImportMessage('Import started in background — check server logs for progress...')
                    try {
                      const res = await api.post('/music/admin/dataset-import')
                      setImportMessage(res.data.message || 'Import triggered successfully.')
                      setImportStatus('done')
                    } catch (e) {
                      setImportMessage(e.response?.data?.message || 'Failed to trigger import.')
                      setImportStatus('error')
                    }
                  }}
                  disabled={importStatus === 'running'}
                  className="btn-primary flex items-center gap-2 text-xs py-2 px-4"
                >
                  {importStatus === 'running'
                    ? <><LoadingSpinner size="sm" /> Running...</>
                    : <><Database size={14} /> Run Import</>}
                </button>
              </div>
            </div>

            {/* Import Status Message */}
            {importMessage && (
              <div className={`rounded-xl px-4 py-3 text-sm flex items-center gap-3 ${
                importStatus === 'error'
                  ? 'bg-red-500/10 border border-red-500/20 text-red-300'
                  : importStatus === 'done'
                  ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-300'
                  : 'bg-blue-500/10 border border-blue-500/20 text-blue-300'
              }`}>
                {importStatus === 'error' ? <XCircle size={16} /> : importStatus === 'done' ? <CheckCircle size={16} /> : <RefreshCw size={16} className="animate-spin" />}
                <span>{importMessage}</span>
              </div>
            )}

            {/* Dataset Stats Cards */}
            {datasetStats ? (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: 'Total Songs', val: datasetStats.totalSongs?.toLocaleString(), color: 'text-pink-400', icon: Music },
                    { label: 'Unique Artists', val: datasetStats.totalArtists?.toLocaleString(), color: 'text-purple-400', icon: Users },
                    { label: 'Unique Albums', val: datasetStats.totalAlbums?.toLocaleString(), color: 'text-amber-400', icon: Music },
                    { label: 'Spotify CSV Songs', val: datasetStats.bySource?.spotify_csv?.toLocaleString(), color: 'text-emerald-400', icon: Database }
                  ].map(card => (
                    <GlassCard key={card.label} className="!p-4">
                      <p className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">{card.label}</p>
                      <p className={`text-2xl font-extrabold mt-2 ${card.color}`}>{card.val ?? '—'}</p>
                    </GlassCard>
                  ))}
                </div>

                {/* Source Breakdown */}
                <GlassCard>
                  <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Database size={16} className="text-emerald-400" /> Source Breakdown</h3>
                  <div className="space-y-3">
                    {[['Spotify CSV', datasetStats.bySource?.spotify_csv, 'bg-emerald-500'],
                      ['Manual Entry', datasetStats.bySource?.manual, 'bg-pink-500'],
                      ['Bulk Import', datasetStats.bySource?.bulk_import, 'bg-purple-500']
                    ].map(([label, count, color]) => {
                      const pct = datasetStats.totalSongs > 0 ? Math.round((count / datasetStats.totalSongs) * 100) : 0
                      return (
                        <div key={label}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-300">{label}</span>
                            <span className="text-slate-400">{count?.toLocaleString() ?? 0} ({pct}%)</span>
                          </div>
                          <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                            <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </GlassCard>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Mood Distribution */}
                  {datasetStats.moodDistribution?.length > 0 && (
                    <GlassCard>
                      <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Sparkles size={16} className="text-pink-400" /> Mood Distribution</h3>
                      <div className="space-y-2">
                        {datasetStats.moodDistribution.map(item => {
                          const pct = datasetStats.totalSongs > 0 ? Math.round((item.count / datasetStats.totalSongs) * 100) : 0
                          return (
                            <div key={item._id}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-300">{item._id || 'Unknown'}</span>
                                <span className="text-slate-400">{item.count?.toLocaleString()} ({pct}%)</span>
                              </div>
                              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-pink-500 rounded-full" style={{ width: `${Math.min(pct * 5, 100)}%` }} />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </GlassCard>
                  )}

                  {/* Genre Distribution */}
                  {datasetStats.genreDistribution?.length > 0 && (
                    <GlassCard>
                      <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2"><Music size={16} className="text-purple-400" /> Genre Distribution</h3>
                      <div className="space-y-2">
                        {datasetStats.genreDistribution.map(item => {
                          const pct = datasetStats.totalSongs > 0 ? Math.round((item.count / datasetStats.totalSongs) * 100) : 0
                          return (
                            <div key={item._id}>
                              <div className="flex justify-between text-xs mb-1">
                                <span className="text-slate-300">{item._id || 'Unknown'}</span>
                                <span className="text-slate-400">{item.count?.toLocaleString()} ({pct}%)</span>
                              </div>
                              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                                <div className="h-full bg-purple-500 rounded-full" style={{ width: `${Math.min(pct * 5, 100)}%` }} />
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </GlassCard>
                  )}
                </div>

                {/* Playback Notice */}
                <GlassCard className="border border-amber-500/20 bg-amber-500/5">
                  <p className="text-xs text-amber-300 leading-relaxed">
                    ⚠️ <strong>Playback Notice:</strong> All Spotify CSV songs are imported with <code className="bg-black/30 px-1 rounded">playback_type: &apos;unavailable&apos;</code>.
                    This dataset contains chart ranking metadata and audio feature data only — no licensed audio files, preview streams, or authorized playback links.
                    Songs appear in search, recommendations, playlists, and discovery but cannot be streamed through this application without an authorized audio source.
                  </p>
                </GlassCard>
              </>
            ) : (
              <GlassCard className="text-center py-12">
                <Database size={40} className="text-slate-600 mx-auto mb-3" />
                <p className="text-slate-400 text-sm">Click <strong>Refresh Stats</strong> to load dataset statistics.</p>
                <p className="text-slate-500 text-xs mt-1">Click <strong>Run Import</strong> to import the Spotify CSV dataset (24,983 songs).</p>
              </GlassCard>
            )}
          </div>
        )}

    </div>
  )
}
