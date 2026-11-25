const jwt = require('jsonwebtoken');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { getIp, getUserAgent } = require('../utils/clientInfo');

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const sendAuth = (res, status, user) => res.status(status).json({ token: signToken(user._id), user });

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, email and password are required.' });
  }
  if (!emailPattern.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters.' });
  }

  const exists = await User.findOne({ email: email.toLowerCase() });
  if (exists) {
    return res.status(409).json({ message: 'An account with this email already exists.' });
  }

  const ip = getIp(req);
  const userAgent = getUserAgent(req);

  const user = await User.create({
    name,
    email,
    password,
    registerIp: ip,
    registerUserAgent: userAgent,
    lastLoginAt: new Date(),
    loginCount: 1,
    loginHistory: [{ ip, userAgent }],
  });

  sendAuth(res, 201, user);
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: 'Incorrect email or password.' });
  }

  const updated = await User.findByIdAndUpdate(
    user._id,
    {
      $set: { lastLoginAt: new Date() },
      $inc: { loginCount: 1 },
      $push: {
        loginHistory: {
          $each: [{ ip: getIp(req), userAgent: getUserAgent(req), loggedInAt: new Date() }],
          $slice: -10,
        },
      },
    },
    { new: true }
  );

  sendAuth(res, 200, updated);
});

const getMe = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, location, bio } = req.body;

  if (name !== undefined && !name.trim()) {
    return res.status(400).json({ message: 'Name cannot be empty.' });
  }

  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (location !== undefined) req.user.location = location;
  if (bio !== undefined) req.user.bio = bio;

  await req.user.save();
  res.json({ user: req.user });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: 'New password must be at least 6 characters.' });
  }

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }

  user.password = newPassword;
  user.passwordChangedAt = new Date();
  await user.save();

  res.json({ message: 'Password updated.' });
});

module.exports = { register, login, getMe, updateProfile, changePassword };
