const User = require("../models/User");
const Opportunity = require("../models/Opportunity");
const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");

function normalizeStringList(list) {
  if (!Array.isArray(list)) return undefined;
  const seen = new Set();
  const result = [];
  for (const item of list) {
    const cleaned = String(item || "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

function normalizeLocationInput(location) {
  if (location === undefined) return undefined;
  if (typeof location === "string") {
    return { address: location.trim() };
  }
  if (location && typeof location === "object" && location.address !== undefined) {
    return { address: String(location.address || "").trim() };
  }
  return undefined;
}

function applyProfileFields(user, profileData = {}) {
  if (profileData.name !== undefined) {
    user.name = String(profileData.name || "").trim() || undefined;
  }

  const skills = normalizeStringList(profileData.skills);
  if (skills !== undefined) user.skills = skills;

  const interests = normalizeStringList(profileData.interests);
  if (interests !== undefined) user.interests = interests;

  if (profileData.availability !== undefined) {
    user.availability = String(profileData.availability || "").trim();
  }

  const location = normalizeLocationInput(profileData.location);
  if (location !== undefined) {
    user.location = location;
  }
}

async function getProfile(userId) {
  const user = await User.findById(userId).select("-password");
  if (!user) throw new ApiError(404, "User not found");

  const [joinedCount, savedCount, reportedCount, unreadNotifications, higherRankedCount] =
    await Promise.all([
      Opportunity.countDocuments({ participants: user._id }),
      Opportunity.countDocuments({ savedBy: user._id }),
      Opportunity.countDocuments({ createdBy: user._id }),
      Notification.countDocuments({ userId: user._id, read: false }),
      User.countDocuments({ rankingScore: { $gt: user.rankingScore || 0 } })
    ]);

  const result = user.toObject();
  delete result.password;
  result.activitySummary = {
    joinedCount,
    savedCount,
    reportedCount,
    unreadNotifications,
    rank: higherRankedCount + 1
  };
  return result;
}

async function setupProfile(userId, profileData) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, "User not found");

  applyProfileFields(user, profileData);
  user.isProfileComplete = true;
  user.profileCompleted = true;

  await user.save();

  await Notification.create({
    userId: user._id,
    type: "update",
    message: "Welcome to Smart Aid! Your profile is set up and ready for personalized task matches.",
    data: { kind: "welcome" }
  }).catch(() => {});

  const result = user.toObject();
  delete result.password;
  return result;
}

async function updateProfile(userId, profileData) {
  const user = await User.findById(userId).select("-password");
  if (!user) throw new ApiError(404, "User not found");

  applyProfileFields(user, profileData);
  await user.save();

  const result = user.toObject();
  delete result.password;
  return result;
}

module.exports = { getProfile, setupProfile, updateProfile };
