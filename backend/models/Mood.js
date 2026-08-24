const mongoose = require('mongoose')

const moodSchema = new mongoose.Schema(
  {
    mood_id: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    mood_name: {
      type: String,
      required: true,
      trim: true
    },
    is_active: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.models.Mood || mongoose.model('Mood', moodSchema)
