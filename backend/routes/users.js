const router = require('express').Router()
const User = require('../models/User')
const { protect } = require('../middleware/auth')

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
    const { name, email, currentPassword, newPassword } = req.body
    const user = await User.findById(req.user._id)

    if (name) user.name = name
    if (email) user.email = email

    if (newPassword) {
      if (!currentPassword) return res.status(400).json({ message: 'Current password required' })
      const match = await user.comparePassword(currentPassword)
      if (!match) return res.status(401).json({ message: 'Current password is incorrect' })
      user.password = newPassword
    }

    await user.save()
    const updated = { _id: user._id, name: user.name, email: user.email }
    res.json({ message: 'Profile updated', user: updated })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
})

module.exports = router
