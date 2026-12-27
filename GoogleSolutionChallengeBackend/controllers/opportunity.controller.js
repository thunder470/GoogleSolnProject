const asyncHandler = require("../middleware/asyncHandler");
const opportunityService = require("../services/opportunity.service");

const listOpportunities = asyncHandler(async (req, res) => {
  const result = await opportunityService.listOpportunities(req.query);

  res.status(200).json({
    success: true,
    ...result
  });
});

const getOpportunityById = asyncHandler(async (req, res) => {
  const opportunity = await opportunityService.getOpportunityById(req.params.id);

  res.status(200).json({
    success: true,
    opportunity
  });
});

const getNearbyOpportunities = asyncHandler(async (req, res) => {
  const items = await opportunityService.getNearbyOpportunities(req.query);

  res.status(200).json({
    success: true,
    count: items.length,
    items
  });
});

const getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await opportunityService.getMyTasks(req.user._id);

  res.status(200).json({
    success: true,
    ...tasks
  });
});

const joinOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.joinOpportunity(req.params.id, req.user._id);

  res.status(200).json({
    success: true,
    ...result
  });
});

const leaveOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.leaveOpportunity(req.params.id, req.user._id);

  res.status(200).json({
    success: true,
    ...result
  });
});

const completeOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.completeOpportunity(
    req.params.id,
    req.user._id,
    req.body || {}
  );

  res.status(200).json({
    success: true,
    ...result
  });
});

const toggleSaveOpportunity = asyncHandler(async (req, res) => {
  const result = await opportunityService.toggleSaveOpportunity(req.params.id, req.user._id);

  res.status(200).json({
    success: true,
    ...result
  });
});

module.exports = {
  listOpportunities,
  getOpportunityById,
  getNearbyOpportunities,
  getMyTasks,
  joinOpportunity,
  leaveOpportunity,
  completeOpportunity,
  toggleSaveOpportunity
};
