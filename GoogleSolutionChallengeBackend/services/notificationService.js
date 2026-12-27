const Notification = require("../models/Notification");
const ApiError = require("../utils/ApiError");

async function createNotification({ userId, type = "update", message, data = {} }) {
  if (!userId || !message) return null;
  return Notification.create({ userId, type, message, data });
}

async function listNotifications(userId, limit = 20) {
  const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const [items, unreadCount] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(safeLimit),
    Notification.countDocuments({ userId, read: false })
  ]);

  return { items, unreadCount };
}

async function markAsRead(userId, notificationId) {
  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, userId },
    { $set: { read: true } },
    { new: true }
  );

  if (!notification) {
    throw new ApiError(404, "Notification not found");
  }

  return notification;
}

async function markAllAsRead(userId) {
  const result = await Notification.updateMany(
    { userId, read: false },
    { $set: { read: true } }
  );

  return { modifiedCount: result.modifiedCount || 0 };
}

module.exports = {
  createNotification,
  listNotifications,
  markAsRead,
  markAllAsRead
};
