const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
});

const register = asyncHandler(async (req, res) => {
  const user = await User.create(req.body);
  const token = signToken(user);

  return sendSuccess(res, 201, 'Registration successful.', {
    token,
    user: formatUser(user),
  });
});

const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    return next(new ApiError(401, 'Invalid email or password.'));
  }

  if (!user.isActive) {
    return next(new ApiError(403, 'Your account is inactive.'));
  }

  const token = signToken(user);

  return sendSuccess(res, 200, 'Login successful.', {
    token,
    user: formatUser(user),
  });
});

const me = asyncHandler(async (req, res) => sendSuccess(res, 200, 'Profile fetched successfully.', { user: req.user }));

module.exports = {
  register,
  login,
  me,
};
