const mongoose = require('mongoose')

const genreSchema = new mongoose.Schema(
  {
    genre_id: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    genre_name: {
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

module.exports = mongoose.models.Genre || mongoose.model('Genre', genreSchema)
