const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      trim: true,
      lowercase: true
    },

    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true
    },

    phone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters']
    },

    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },

    status: {
      type: String,
      enum: ['active', 'banned'],
      default: 'active'
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true
    },

    verified: {
      type: Boolean,
      default: false
    },

    resetPasswordToken: String,
    resetPasswordExpires: Date,
    profilePicture: {
      type: String,
      default: ''
    },
    preferredLanguages: {
      type: [String],
      default: ['English']
    },
    favoriteGenres: {
      type: [String],
      default: []
    },
    favoriteArtists: {
      type: [String],
      default: []
    },
    listeningPreferences: {
      type: [String],
      default: []
    },
    isOnboarded: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
)


// =======================
// PASSWORD HASHING (FIXED SAFE VERSION)
// =======================
userSchema.pre('save', async function () {
  const user = this

  // skip if password not modified
  if (!user.isModified('password')) return

  const salt = await bcrypt.genSalt(10)
  user.password = await bcrypt.hash(user.password, salt)
})


// =======================
// COMPARE PASSWORD METHOD
// =======================
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password)
}


// =======================
// SAFE EXPORT (PREVENT OVERWRITE ISSUES)
// =======================
module.exports =
  mongoose.models.User || mongoose.model('User', userSchema)