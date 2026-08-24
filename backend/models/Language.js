const mongoose = require('mongoose')

const languageSchema = new mongoose.Schema(
  {
    language_id: {
      type: String,
      unique: true,
      required: true,
      trim: true
    },
    language_name: {
      type: String,
      required: true,
      trim: true
    },
    language_code: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    native_name: {
      type: String,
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

module.exports = mongoose.models.Language || mongoose.model('Language', languageSchema)
