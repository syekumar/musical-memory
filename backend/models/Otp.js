const mongoose = require('mongoose')

const otpSchema = new mongoose.Schema(
  {
    target: {
      type: String,
      required: true,
      index: true
    },
    codeHash: {
      type: String,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true
    },
    attempts: {
      type: Number,
      default: 0
    },
    lastResent: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
)

// Add TTL index to automatically clear expired OTPs
otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

module.exports = mongoose.models.Otp || mongoose.model('Otp', otpSchema)
