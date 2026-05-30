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

    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters']
    }
  },
  {
    timestamps: true
  }
)


// =======================
// PASSWORD HASHING (FIXED SAFE VERSION)
// =======================
userSchema.pre('save', function (next) {
  const user = this

  // skip if password not modified
  if (!user.isModified('password')) return next()

  bcrypt.genSalt(10, (err, salt) => {
    if (err) return next(err)

    bcrypt.hash(user.password, salt, (err, hash) => {
      if (err) return next(err)

      user.password = hash
      next()
    })
  })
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