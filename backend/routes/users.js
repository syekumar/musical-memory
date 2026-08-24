const express = require('express')
const router = express.Router()
const User = require('../models/User')
const Favorite = require('../models/Favorite')
const Playlist = require('../models/Playlist')
const MoodLog = require('../models/MoodLog')
const History = require('../models/History')
const { protect, admin } = require('../middleware/auth')

// =======================
// USER PROFILE ENDPOINTS
// =======================

// GET /api/users/profile
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password')
    res.json(user)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PUT /api/users/profile
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, email, username, phone, currentPassword, newPassword, profilePicture, preferredLanguages, favoriteGenres, favoriteArtists, listeningPreferences, isOnboarded } = req.body
    const user = await User.findById(req.user._id)

    if (!user) return res.status(404).json({ message: 'User not found' })

    if (email && email.toLowerCase() !== user.email) {
      const emailExists = await User.findOne({ email: email.toLowerCase() })
      if (emailExists) return res.status(400).json({ message: 'Email already in use' })
      user.email = email.toLowerCase()
    }

    if (username && username.toLowerCase() !== user.username) {
      const usernameExists = await User.findOne({ username: username.toLowerCase() })
      if (usernameExists) return res.status(400).json({ message: 'Username already in use' })
      user.username = username.toLowerCase()
    }

    if (phone && phone !== user.phone) {
      const phoneExists = await User.findOne({ phone })
      if (phoneExists) return res.status(400).json({ message: 'Phone number already in use' })
      user.phone = phone
    }

    if (name) user.name = name

    if (profilePicture !== undefined) user.profilePicture = profilePicture
    if (preferredLanguages !== undefined) user.preferredLanguages = preferredLanguages
    if (favoriteGenres !== undefined) user.favoriteGenres = favoriteGenres
    if (favoriteArtists !== undefined) user.favoriteArtists = favoriteArtists
    if (listeningPreferences !== undefined) user.listeningPreferences = listeningPreferences
    if (isOnboarded !== undefined) user.isOnboarded = isOnboarded

    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ message: 'Current password required to change password' })
      const match = await user.comparePassword(currentPassword)
      if (!match) return res.status(401).json({ message: 'Current password is incorrect' })
      user.password = newPassword
    }

    await user.save()

    const updated = {
      _id: user._id,
      name: user.name,
      email: user.email,
      username: user.username,
      phone: user.phone,
      role: user.role,
      verified: user.verified,
      profilePicture: user.profilePicture,
      preferredLanguages: user.preferredLanguages,
      favoriteGenres: user.favoriteGenres,
      favoriteArtists: user.favoriteArtists,
      listeningPreferences: user.listeningPreferences,
      isOnboarded: user.isOnboarded
    }
    res.json({ message: 'Profile updated successfully', user: updated })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/users/profile
router.delete('/profile', protect, async (req, res) => {
  try {
    const userId = req.user._id

    // Cascade clean up
    await Favorite.deleteMany({ user: userId })
    await Playlist.deleteMany({ user: userId })
    await MoodLog.deleteMany({ user: userId })
    await History.deleteMany({ user: userId })
    await User.findByIdAndDelete(userId)

    res.json({ success: true, message: 'Your account has been deleted successfully.' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// =======================
// ADMIN USER MANAGEMENT ENDPOINTS
// =======================

// GET /api/users - Admin: List all users
router.get('/', protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 })
    res.json(users)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// PATCH /api/users/:id/status - Admin: Ban / Unban User
router.patch('/:id/status', protect, admin, async (req, res) => {
  try {
    const { status } = req.body
    if (!status || !['active', 'banned'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value. Must be active or banned.' })
    }

    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    // Prevent admin from banning themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot ban your own administrative account' })
    }

    user.status = status
    await user.save()
    res.json({ success: true, message: `User status set to ${status}`, user: { _id: user._id, name: user.name, status: user.status } })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

// DELETE /api/users/:id - Admin: Delete User
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ message: 'User not found' })

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot delete your own administrative account' })
    }

    await User.findByIdAndDelete(req.params.id)
    res.json({ success: true, message: 'User deleted successfully' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
