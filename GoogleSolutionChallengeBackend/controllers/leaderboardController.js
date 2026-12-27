const asyncHandler = require("../middleware/asyncHandler");
const User = require("../models/User");

exports.getLeaderboard = asyncHandler(async (req, res) => {
  const topUsers = await User.find()
    .sort({ rankingScore: -1, createdAt: 1 })
    .limit(10)
    .select("name email rankingScore stats location");
  res.status(200).json(topUsers);
});
