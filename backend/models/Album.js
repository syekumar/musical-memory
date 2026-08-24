const mongoose = require('mongoose')

const albumSchema = new mongoose.Schema(
  {
    album_id: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    artist_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Artist',
      required: true
    },
    release_date: {
      type: Date
    },
    cover_image_url: {
      type: String,
      trim: true
    },
    language_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Language'
    },
    provider: {
      type: String,
      trim: true
    },
    provider_album_id: {
      type: String,
      trim: true
    }
  },
  {
    timestamps: true
  }
)

module.exports = mongoose.models.Album || mongoose.model('Album', albumSchema)
