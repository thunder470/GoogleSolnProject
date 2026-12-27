const asyncHandler = require("../middleware/asyncHandler");
const profileService = require("../services/profileService");

exports.getProfile = asyncHandler(async (req, res) => {
  const profile = await profileService.getProfile(req.user._id);
  res.status(200).json(profile);
});

exports.setupProfile = asyncHandler(async (req, res) => {
  const { name, skills, interests, availability, location } = req.body || {};
  const profile = await profileService.setupProfile(req.user._id, {
    name,
    skills,
    interests,
    availability,
    location
  });
  res.status(200).json(profile);
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, skills, interests, availability, location } = req.body || {};
  const profile = await profileService.updateProfile(req.user._id, {
    name,
    skills,
    interests,
    availability,
    location
  });
  res.status(200).json(profile);
});
