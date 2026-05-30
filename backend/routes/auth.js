const express = require('express')
const router = express.Router()
const jwt = require('jsonwebtoken')
const User = require('../models/User')

// =======================
// JWT TOKEN GENERATOR
// =======================
const generateToken = (id) => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'moodmusic_jwt_secret_key_2024',
    { expiresIn: '30d' }
  )
}

// =======================
// REGISTER USER
// =======================
router.post('/register', async (req, res) => {
  try {
    console.log("🔥 REGISTER REQUEST BODY:", req.body)

    const { name, email, password } = req.body

    // ✅ VALIDATION (IMPORTANT)
    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields are required",
        received: req.body
      })
    }

    // ✅ CHECK EXISTING USER
    const userExists = await User.findOne({ email })
    if (userExists) {
      return res.status(400).json({
        message: "User already exists"
      })
    }

    // ✅ CREATE USER
    const user = await User.create({
      name,
      email,
      password
    })

    return res.status(201).json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    })

  } catch (err) {
    // 🔥 FULL DEBUG (THIS IS IMPORTANT)
    console.log("🔥 REGISTER ERROR:", err)
    console.log("🔥 ERROR NAME:", err.name)
    console.log("🔥 ERROR CODE:", err.code)
    console.log("🔥 ERROR STACK:", err.stack)

    return res.status(500).json({
      message: err.message,
      name: err.name,
      code: err.code || null
    })
  }
})

// =======================
// LOGIN USER
// =======================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password required"
      })
    }

    const user = await User.findOne({ email })

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    const isMatch = await user.comparePassword(password)

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    })

  } catch (err) {
    console.log("🔥 LOGIN ERROR:", err)

    return res.status(500).json({
      message: err.message
    })
  }
})

module.exports = router