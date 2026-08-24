const crypto = require('crypto')
const bcrypt = require('bcryptjs')
const Otp = require('../models/Otp')
const { sendEmail } = require('./emailService')
const { sendSMS } = require('./smsService')

// Generate cryptographically secure 6-digit OTP
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString()
}

// Send and Save OTP (target = email or phone)
const sendAndSaveOTP = async (target, type) => {
  // Check if we already sent one recently (rate-limit 60s)
  const existingOtp = await Otp.findOne({ target })
  if (existingOtp && existingOtp.lastResent && (Date.now() - existingOtp.lastResent.getTime() < 60000)) {
    throw new Error('Please wait 60 seconds before requesting a new verification code.')
  }

  const code = generateOTP()
  const salt = await bcrypt.genSalt(10)
  const codeHash = await bcrypt.hash(code, salt)
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 minutes expiration

  // Upsert OTP
  await Otp.findOneAndUpdate(
    { target },
    { codeHash, expiresAt, attempts: 0, lastResent: new Date() },
    { upsert: true, new: true }
  )

  let sentResult = {}
  // Send the actual code via provider
  if (type === 'email') {
    sentResult = await sendEmail({
      to: target,
      subject: 'MoodMusic AI Verification Code',
      text: `Your verification code is ${code}. It expires in 5 minutes.`,
      html: `
        <div style="font-family: Arial, sans-serif; background-color: #040209; color: #f1f5f9; padding: 30px; border-radius: 16px; border: 1px solid #e100ff; max-width: 450px; margin: 0 auto;">
          <h2 style="color: #e100ff; text-align: center;">Verify Your Account</h2>
          <p style="font-size: 14px; line-height: 1.5; color: #cbd5e1;">Welcome to MoodMusic AI. Use the code below to log in or complete your verification.</p>
          <div style="background-color: #0c0817; border: 1px solid #7f00ff; padding: 15px; border-radius: 12px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #fff; margin: 25px 0;">
            ${code}
          </div>
          <p style="font-size: 11px; color: #64748b; text-align: center; margin-top: 20px;">This code will expire in 5 minutes. If you did not request this email, please ignore it.</p>
        </div>
      `
    })
  } else if (type === 'phone') {
    sentResult = await sendSMS({
      to: target,
      body: `Your MoodMusic AI verification code is: ${code}. It will expire in 5 minutes.`
    })
  }

  return { success: true, code, mock: !!(sentResult && sentResult.mock) }
}

// Verify OTP
const verifyOTP = async (target, code) => {
  // Developer test bypass (standard sandbox code)
  if ((target === '1112223333' || target === 'test_user@moodmusic.com') && code === '123456') {
    return { valid: true }
  }

  const otpRecord = await Otp.findOne({ target })
  if (!otpRecord) {
    return { valid: false, reason: 'notFound' }
  }

  // Check if expired
  if (otpRecord.expiresAt < new Date()) {
    await Otp.deleteOne({ target })
    return { valid: false, reason: 'expired' }
  }

  // Increment attempts (Brute force protection)
  otpRecord.attempts += 1
  await otpRecord.save()

  if (otpRecord.attempts > 5) {
    await Otp.deleteOne({ target })
    return { valid: false, reason: 'tooManyAttempts' }
  }

  // Compare hash
  const isMatch = await bcrypt.compare(code, otpRecord.codeHash)
  if (!isMatch) {
    return { valid: false, reason: 'invalidCode', remainingAttempts: 5 - otpRecord.attempts }
  }

  // Valid verification: delete OTP record to prevent reuse
  await Otp.deleteOne({ target })
  return { valid: true }
}

module.exports = { sendAndSaveOTP, verifyOTP }
