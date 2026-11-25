const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const loginEntrySchema = new mongoose.Schema(
  {
    ip: { type: String, default: 'unknown' },
    userAgent: { type: String, default: 'unknown' },
    loggedInAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    phone: { type: String, trim: true, default: '' },
    location: { type: String, trim: true, default: '' },
    bio: { type: String, trim: true, maxlength: 240, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
    registerIp: { type: String, default: 'unknown' },
    registerUserAgent: { type: String, default: 'unknown' },
    lastLoginAt: { type: Date, default: Date.now },
    loginCount: { type: Number, default: 0 },
    passwordChangedAt: { type: Date },
    loginHistory: [loginEntrySchema],
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
