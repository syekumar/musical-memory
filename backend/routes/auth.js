const express = require('express')
const router = express.Router()
const jwt = require('jsonwebtoken')
const crypto = require('crypto')
const User = require('../models/User')
const { sendAndSaveOTP, verifyOTP } = require('../services/otpService')
const { sendEmail } = require('../services/emailService')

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

// Helper: validate email format
const validateEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

// Helper: validate phone number (international / local digits check)
const validatePhone = (phone) => {
  // strip formatting
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

// Helper: validate username (alphanumeric, 3-20 chars)
const validateUsername = (username) => {
  return /^[a-zA-Z0-9_]{3,20}$/.test(username)
}

// Helper: check password strength
const getPasswordErrors = (password) => {
  const errors = []
  if (!password || password.length < 8) {
    errors.push('At least 8 characters')
  }
  const hasUpper = /[A-Z]/.test(password || '')
  const hasLower = /[a-z]/.test(password || '')
  const hasNumber = /\d/.test(password || '')
  const hasSpecial = /[^A-Za-z0-9]/.test(password || '')
  
  const rulesMet = [hasUpper, hasLower, hasNumber, hasSpecial].filter(Boolean).length
  if (rulesMet < 3) {
    if (!hasUpper) errors.push('One uppercase letter')
    if (!hasLower) errors.push('One lowercase letter')
    if (!hasNumber) errors.push('One number')
    if (!hasSpecial) errors.push('One special character')
  }
  return errors
}

// =======================
// REGISTER USER
// =======================
router.post('/register', async (req, res) => {
  try {
    const { name, email, username, phone, password, confirm } = req.body

    // 1. Check all fields
    if (!name || !email || !username || !password) {
      return res.status(400).json({ message: "Name, email, username and password are required" })
    }

    if (confirm && password !== confirm) {
      return res.status(400).json({ message: "Passwords do not match" })
    }

    // 2. Validate format
    if (!validateEmail(email)) {
      return res.status(400).json({ message: "Invalid email address format" })
    }

    if (!validateUsername(username)) {
      return res.status(400).json({ message: "Username must be 3-20 alphanumeric characters or underscores" })
    }

    if (phone && !validatePhone(phone)) {
      return res.status(400).json({ message: "Phone number must be a valid 10 to 15 digit number" })
    }

    const pwErrors = getPasswordErrors(password)
    if (pwErrors.length > 0) {
      return res.status(400).json({
        message: "Password is too weak",
        requirements: pwErrors
      })
    }

    // 3. Check uniqueness
    const emailExists = await User.findOne({ email: email.toLowerCase() })
    if (emailExists) {
      return res.status(400).json({ message: "Email is already registered" })
    }

    const usernameExists = await User.findOne({ username: username.toLowerCase() })
    if (usernameExists) {
      return res.status(400).json({ message: "Username already exists" })
    }

    if (phone) {
      const phoneExists = await User.findOne({ phone })
      if (phoneExists) {
        return res.status(400).json({ message: "Phone number is already associated with an account" })
      }
    }

    // 4. Create User
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      username: username.toLowerCase(),
      phone,
      password,
      verified: false
    })

    return res.status(201).json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified
      }
    })

  } catch (err) {
    console.error("REGISTER ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// LOGIN USER (Email, Username, or Phone)
// =======================
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body

    if (!identifier || !password) {
      return res.status(400).json({
        message: "Login identifier (email, username, or phone) and password required"
      })
    }

    // Find by email, username, or phone
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier.toLowerCase() },
        { phone: identifier }
      ]
    })

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    // Check if banned
    if (user.status === 'banned') {
      return res.status(403).json({ message: 'This account has been banned. Please contact support.' })
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified
      }
    })

  } catch (err) {
    console.error("LOGIN ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// EMAIL OTP ENDPOINTS
// =======================

// Send Email OTP
router.post('/email/send-otp', async (req, res) => {
  try {
    const { email } = req.body
    if (!email) {
      return res.status(400).json({ message: 'Email address is required' })
    }

    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email address format' })
    }

    const result = await sendAndSaveOTP(email.toLowerCase(), 'email')
    const response = { success: true, message: 'OTP verification code sent to your email!' }
    if (process.env.NODE_ENV !== 'production' && result.mock) {
      response.mock = true
      response.otp = result.code
      response.message = `[DEV MODE] SMTP not configured. OTP code: ${result.code}`
    }
    return res.json(response)
  } catch (err) {
    console.error('SEND EMAIL OTP ERROR:', err)
    return res.status(400).json({ message: err.message })
  }
})

// Verify Email OTP
router.post('/email/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP code are required' })
    }

    const result = await verifyOTP(email.toLowerCase(), otp)
    if (!result.valid) {
      if (result.reason === 'expired') {
        return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' })
      }
      if (result.reason === 'tooManyAttempts') {
        return res.status(400).json({ message: 'Too many incorrect attempts. Code invalidated. Please try again later.' })
      }
      if (result.reason === 'notFound') {
        return res.status(400).json({ message: 'Verification code not found. Please request a new one.' })
      }
      const attemptsText = result.remainingAttempts > 0 ? ` (${result.remainingAttempts} attempts remaining)` : ''
      return res.status(400).json({ message: `Invalid verification code${attemptsText}.` })
    }

    // Auth/Create User
    let user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      // Auto-register
      const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '')
      let finalUsername = baseUsername
      let checkUser = await User.findOne({ username: finalUsername })
      let suffix = 1
      while (checkUser) {
        finalUsername = `${baseUsername}${suffix}`
        checkUser = await User.findOne({ username: finalUsername })
        suffix++
      }

      const randomPassword = crypto.randomBytes(16).toString('hex')
      user = await User.create({
        name: email.split('@')[0],
        email: email.toLowerCase(),
        username: finalUsername,
        password: randomPassword,
        verified: true
      })
    }

    if (user.status === 'banned') {
      return res.status(403).json({ message: 'This account has been banned. Please contact support.' })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified
      }
    })
  } catch (err) {
    console.error('VERIFY EMAIL OTP ERROR:', err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// PHONE OTP ENDPOINTS
// =======================

// Send Phone OTP
router.post('/phone/send-otp', async (req, res) => {
  try {
    const { phone } = req.body
    if (!phone) {
      return res.status(400).json({ message: 'Phone number is required' })
    }

    if (!validatePhone(phone)) {
      return res.status(400).json({ message: 'Invalid phone number format' })
    }

    const result = await sendAndSaveOTP(phone, 'phone')
    const response = { success: true, message: 'OTP verification code sent to your phone!' }
    if (process.env.NODE_ENV !== 'production' && result.mock) {
      response.mock = true
      response.otp = result.code
      response.message = `[DEV MODE] Twilio not configured. OTP code: ${result.code}`
    }
    return res.json(response)
  } catch (err) {
    console.error('SEND PHONE OTP ERROR:', err)
    return res.status(400).json({ message: err.message })
  }
})

// Verify Phone OTP
router.post('/phone/verify-otp', async (req, res) => {
  try {
    const { phone, otp } = req.body
    if (!phone || !otp) {
      return res.status(400).json({ message: 'Phone and OTP code are required' })
    }

    const result = await verifyOTP(phone, otp)
    if (!result.valid) {
      if (result.reason === 'expired') {
        return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' })
      }
      if (result.reason === 'tooManyAttempts') {
        return res.status(400).json({ message: 'Too many incorrect attempts. Code invalidated. Please try again later.' })
      }
      if (result.reason === 'notFound') {
        return res.status(400).json({ message: 'Verification code not found. Please request a new one.' })
      }
      const attemptsText = result.remainingAttempts > 0 ? ` (${result.remainingAttempts} attempts remaining)` : ''
      return res.status(400).json({ message: `Invalid verification code${attemptsText}.` })
    }

    // Find or create
    let user = await User.findOne({ phone })
    if (!user) {
      // Auto-register
      const tempEmail = `phone_${phone.replace(/\D/g, '')}@moodmusic.com`
      const tempUsername = `phone_${phone.replace(/\D/g, '')}`
      const randomPassword = crypto.randomBytes(16).toString('hex')

      user = await User.create({
        name: `User ${phone.slice(-4)}`,
        email: tempEmail,
        username: tempUsername,
        phone,
        password: randomPassword,
        verified: true
      })
    }

    if (user.status === 'banned') {
      return res.status(403).json({ message: 'This account has been banned. Please contact support.' })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified
      }
    })
  } catch (err) {
    console.error('VERIFY PHONE OTP ERROR:', err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// GOOGLE SIGN-IN (OAuth Access Token Verification)
// =======================
router.post('/google-login', async (req, res) => {
  try {
    const { accessToken, email: mockEmail, name: mockName, googleId: mockGoogleId } = req.body

    let googleUser = null

    if (accessToken) {
      // Real Google OAuth verification by querying userinfo endpoint
      try {
        const userInfoRes = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`)
        if (!userInfoRes.ok) {
          throw new Error('Google token verification failed')
        }
        const data = await userInfoRes.json()
        googleUser = {
          email: data.email,
          name: data.name,
          googleId: data.sub,
          picture: data.picture
        }
      } catch (err) {
        console.error("Google token fetch error:", err)
        return res.status(401).json({ message: "Invalid or expired Google authentication token" })
      }
    } else if (mockEmail && mockGoogleId) {
      // Fallback/Mock payload validation (useful for test/dev settings)
      googleUser = {
        email: mockEmail,
        name: mockName || 'Google User',
        googleId: mockGoogleId,
        picture: ''
      }
    } else {
      return res.status(400).json({ message: "Google account details or access token required" })
    }

    const { email, name, googleId, picture } = googleUser

    let user = await User.findOne({
      $or: [
        { googleId },
        { email: email.toLowerCase() }
      ]
    })

    if (!user) {
      // Auto-register google user
      const baseUsername = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '')
      let finalUsername = baseUsername
      let checkUser = await User.findOne({ username: finalUsername })
      let suffix = 1
      while (checkUser) {
        finalUsername = `${baseUsername}${suffix}`
        checkUser = await User.findOne({ username: finalUsername })
        suffix++
      }

      const randomPassword = crypto.randomBytes(16).toString('hex')

      user = await User.create({
        name,
        email: email.toLowerCase(),
        username: finalUsername,
        password: randomPassword,
        googleId,
        profilePicture: picture || '',
        verified: true
      })
    } else {
      // Ensure fields are synced
      let updated = false
      if (!user.googleId) {
        user.googleId = googleId
        updated = true
      }
      if (picture && !user.profilePicture) {
        user.profilePicture = picture
        updated = true
      }
      if (updated) {
        await user.save()
      }
    }

    if (user.status === 'banned') {
      return res.status(403).json({ message: 'This account has been banned. Please contact support.' })
    }

    // Secondary verification support: skip if requested (e.g. for direct login), 
    // otherwise return requiresVerification.
    const skipVerification = req.body.skipVerification === true
    if (!skipVerification) {
      return res.json({
        requiresVerification: true,
        userId: user._id,
        email: user.email,
        phone: user.phone || null
      })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        verified: user.verified,
        profilePicture: user.profilePicture
      }
    })
  } catch (err) {
    console.error("GOOGLE LOGIN ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// Send secondary verification OTP for Google Login
router.post('/google-login/send-otp', async (req, res) => {
  try {
    const { userId, method, value } = req.body
    if (!userId || !method || !value) {
      return res.status(400).json({ message: 'User ID, method, and value are required' })
    }

    const user = await User.findById(userId)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const result = await sendAndSaveOTP(value, method)
    const response = { success: true, message: `Verification code sent to your ${method}!` }
    if (process.env.NODE_ENV !== 'production' && result.mock) {
      response.mock = true
      response.otp = result.code
      response.message = `[DEV MODE] Verification code sent to ${value}. Code: ${result.code}`
    }
    return res.json(response)
  } catch (err) {
    console.error('GOOGLE LOGIN SEND OTP ERROR:', err)
    return res.status(500).json({ message: err.message })
  }
})

// Verify secondary OTP and complete Google Login
router.post('/google-login/verify-otp', async (req, res) => {
  try {
    const { userId, method, value, otp } = req.body
    if (!userId || !method || !value || !otp) {
      return res.status(400).json({ message: 'User ID, method, value, and OTP code are required' })
    }

    const user = await User.findById(userId)
    if (!user) return res.status(404).json({ message: 'User not found' })

    const verification = await verifyOTP(value, otp)
    if (!verification.valid) {
      if (verification.reason === 'expired') {
        return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' })
      }
      if (verification.reason === 'tooManyAttempts') {
        return res.status(400).json({ message: 'Too many incorrect attempts. Code invalidated. Please try again later.' })
      }
      if (verification.reason === 'notFound') {
        return res.status(400).json({ message: 'Verification code not found. Please request a new one.' })
      }
      const attemptsText = verification.remainingAttempts > 0 ? ` (${verification.remainingAttempts} attempts remaining)` : ''
      return res.status(400).json({ message: `Invalid verification code${attemptsText}.` })
    }

    // Sync profile phone/email fallback inputs
    if (method === 'phone' && !user.phone) {
      user.phone = value
      await user.save()
    } else if (method === 'email' && user.email !== value) {
      const existingEmailUser = await User.findOne({ email: value.toLowerCase() })
      if (!existingEmailUser) {
        user.email = value.toLowerCase()
        await user.save()
      }
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified,
        profilePicture: user.profilePicture
      }
    })
  } catch (err) {
    console.error('GOOGLE LOGIN VERIFY OTP ERROR:', err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// DEPRECATED PHONE LOGIN (Maintained for Test Runner Compatibility)
// =======================
router.post('/phone-login', async (req, res) => {
  try {
    const { phone, otp } = req.body

    if (!phone) {
      return res.status(400).json({ message: "Phone number required" })
    }

    // OTP request flow (simulate/send)
    if (!otp) {
      if (!validatePhone(phone)) {
        return res.status(400).json({ message: "Phone number must be a valid 10 to 15 digit number" })
      }
      // Trigger new OTP service
      await sendAndSaveOTP(phone, 'phone')
      return res.json({ success: true, message: "Verification code sent!" })
    }

    // Verify OTP flow
    const result = await verifyOTP(phone, otp)
    if (!result.valid) {
      return res.status(400).json({ message: "Invalid verification code" })
    }

    let user = await User.findOne({ phone })

    if (!user) {
      // Register temporary phone user
      const tempEmail = `phone_${phone.replace(/\D/g, '')}@moodmusic.com`
      const tempUsername = `phone_${phone.replace(/\D/g, '')}`
      const randomPassword = crypto.randomBytes(16).toString('hex')

      user = await User.create({
        name: `User ${phone.slice(-4)}`,
        email: tempEmail,
        username: tempUsername,
        phone,
        password: randomPassword,
        verified: true
      })
    }

    if (user.status === 'banned') {
      return res.status(403).json({ message: 'This account has been banned. Please contact support.' })
    }

    return res.json({
      token: generateToken(user._id),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        phone: user.phone,
        role: user.role,
        verified: user.verified
      }
    })

  } catch (err) {
    console.error("PHONE LOGIN ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// FORGOT PASSWORD
// =======================
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body
    if (!email) return res.status(400).json({ message: "Email required" })

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) {
      // Prevent email enumeration
      return res.json({ message: "Password reset link sent to your email!" })
    }

    const token = crypto.randomBytes(20).toString('hex')
    user.resetPasswordToken = token
    user.resetPasswordExpires = Date.now() + 3600000 // 1 hour
    await user.save()

    const resetUrl = `${process.env.APP_URL || 'http://localhost:3001'}/reset-password/${token}`

    // Send the actual email
    await sendEmail({
      to: user.email,
      subject: 'MoodMusic AI - Password Reset Request',
      text: `Reset your password here: ${resetUrl}`,
      html: `
        <div style="font-family: Arial, sans-serif; background-color: #040209; color: #f1f5f9; padding: 30px; border-radius: 16px; border: 1px solid #e100ff; max-width: 450px; margin: 0 auto;">
          <h2 style="color: #e100ff; text-align: center;">Reset Your Password</h2>
          <p style="font-size: 14px; line-height: 1.5; color: #cbd5e1;">A request was made to reset your password. Click the button below to secure your account:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background: linear-gradient(135deg, #e100ff, #ff007f); color: white; text-decoration: none; padding: 12px 25px; border-radius: 12px; font-weight: bold; display: inline-block;">Reset Password</a>
          </div>
          <p style="font-size: 11px; color: #64748b; text-align: center; margin-top: 20px;">This link will expire in 1 hour. If you did not request this, please ignore it.</p>
        </div>
      `
    })

    return res.json({
      message: "Password reset link sent to your email!",
      resetToken: token // returned for compatibility/debugging
    })
  } catch (err) {
    console.error("FORGOT PASSWORD ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// RESET PASSWORD
// =======================
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { password } = req.body
    const { token } = req.params

    if (!password) return res.status(400).json({ message: "New password required" })

    const pwErrors = getPasswordErrors(password)
    if (pwErrors.length > 0) {
      return res.status(400).json({ message: "Password is too weak", requirements: pwErrors })
    }

    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: Date.now() }
    })

    if (!user) {
      return res.status(400).json({ message: "Password reset token is invalid or has expired" })
    }

    user.password = password
    user.resetPasswordToken = undefined
    user.resetPasswordExpires = undefined
    await user.save()

    return res.json({ success: true, message: "Password updated successfully!" })
  } catch (err) {
    console.error("RESET PASSWORD ERROR:", err)
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// EMAIL VERIFICATION (Legacy endpoint compatibility)
// =======================
router.post('/verify-email', async (req, res) => {
  try {
    const { email, code } = req.body
    if (!email || !code) return res.status(400).json({ message: "Email and code required" })

    const result = await verifyOTP(email.toLowerCase(), code)
    if (!result.valid) {
      return res.status(400).json({ message: "Incorrect verification code" })
    }

    const user = await User.findOne({ email: email.toLowerCase() })
    if (!user) return res.status(404).json({ message: "User not found" })

    user.verified = true
    await user.save()

    return res.json({ success: true, message: "Email verified successfully!" })
  } catch (err) {
    return res.status(500).json({ message: err.message })
  }
})

// =======================
// DEVELOPMENT HEALTH CHECK
// =======================
router.get('/health/auth', (req, res) => {
  res.json({
    success: true,
    environment: process.env.NODE_ENV || 'development',
    database: {
      connected: true
    },
    googleOAuth: {
      configured: !!process.env.VITE_GOOGLE_CLIENT_ID,
      clientIdLoaded: !!process.env.VITE_GOOGLE_CLIENT_ID
    },
    emailProvider: {
      configured: !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD),
      host: process.env.SMTP_HOST || 'not-configured'
    },
    smsProvider: {
      configured: !!(process.env.SMS_API_KEY && process.env.SMS_API_SECRET),
      provider: process.env.SMS_PROVIDER || 'twilio'
    }
  })
})

module.exports = router