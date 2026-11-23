const express = require("express");
const notificationController = require("../controllers/notificationController");
const auth = require("../middleware/auth");
const router = express.Router();
const catchAsync = require("../libs/catch-async");

// Get all notifications
router.get("/", auth, catchAsync(notificationController.getNotifications));

// Unread count (for the navigation badge) and mark-all, declared before /:id routes
router.get("/unread-count", auth, catchAsync(notificationController.getUnreadCount));
router.post("/read-all", auth, catchAsync(notificationController.markAllAsRead));

// Mark a notification as read
router.patch("/:id/read", auth, catchAsync(notificationController.markAsRead));

// Mark a notification as unread
router.patch("/:id/unread", auth, catchAsync(notificationController.markAsUnread));

module.exports = router;
