const User = require("../models/User");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
const SALT_ROUNDS = 12;

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function buildAuthUser(user) {
  const isComplete = Boolean(user.isProfileComplete ?? user.profileCompleted);
  return {
    id: String(user._id),
    name: user.name || user.email.split("@")[0],
    email: user.email,
    isProfileComplete: isComplete,
    profileCompleted: isComplete
  };
}

function signToken(user) {
  return jwt.sign(
    { userId: user._id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

async function signup(email, password, name) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
    throw new ApiError(400, "Please provide a valid email address");
  }
  if (!password || String(password).length < MIN_PASSWORD_LENGTH) {
    throw new ApiError(400, `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`);
  }

  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists. Please sign in.");
  }

  const hashedPassword = await bcrypt.hash(String(password), SALT_ROUNDS);
  const displayName = String(name || "").trim() || undefined;

  const user = await User.create({
    name: displayName,
    email: normalizedEmail,
    password: hashedPassword,
    isVerified: true,
    isProfileComplete: false,
    profileCompleted: false
  });

  return {
    token: signToken(user),
    user: buildAuthUser(user)
  };
}

async function login(email, password) {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail || !password) {
    throw new ApiError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const match = await bcrypt.compare(String(password), user.password);
  if (!match) {
    throw new ApiError(401, "Invalid email or password");
  }

  return {
    token: signToken(user),
    user: buildAuthUser(user)
  };
}

module.exports = { signup, login, normalizeEmail, buildAuthUser };
