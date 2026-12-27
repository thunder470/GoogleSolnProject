const asyncHandler = require("../middleware/asyncHandler");
const recommendationService = require("../services/recommendationService");

exports.getRecommendations = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 8;
  const recommendations = await recommendationService.getRecommendations(req.user._id, limit);
  res.status(200).json(recommendations);
});
