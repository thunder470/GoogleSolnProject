const asyncHandler = require("../middleware/asyncHandler");
const notificationService = require("../services/notificationService");

const listNotifications = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications(req.user._id, req.query.limit);
  res.status(200).json({
    success: true,
    ...result
  });
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.user._id, req.params.id);
  res.status(200).json({
    success: true,
    notification
  });
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  res.status(200).json({
    success: true,
    ...result
  });
});

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead
};
