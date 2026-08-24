const mongoose = require('mongoose')

const artistSchema = new mongoose.Schema(
  {
    artist_id: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    original_name: {
      type: String,
      trim: true
    },
    image_url: {
      type: String,
      trim: true
    },
    country: {
      type: String,
      trim: true
    },
    primary_language: {
      type: String,
      trim: true
    },
    biography: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.models.Artist || mongoose.model('Artist', artistSchema)
