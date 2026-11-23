const Notification = require('../models/Notification');
const User = require('../models/User');
const { publicUser } = require('../libs/serializers');

/**
 * Get all notifications for the current user
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.getUserNotifications(req.user._id);
    
    // Get user data for each notification
    const notificationsWithUserData = await Promise.all(notifications.map(async (notification) => {
      const user = await User.findById(notification.fromUserId);
      const userWithoutPassword = publicUser(user);
      return {
        ...notification,
        fromUser: userWithoutPassword
      };
    }));
    
    res.json(notificationsWithUserData);
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Mark a notification as read
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const markAsRead = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Mark notification as read
    const updated = await Notification.markAsRead(id, req.user._id);
    
    if (updated === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ message: 'Notification marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Mark a notification as unread
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const markAsUnread = async (req, res) => {
  try {
    const { id } = req.params;
    
    // Mark notification as unread
    const updated = await Notification.markAsUnread(id, req.user._id);
    
    if (updated === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    res.json({ message: 'Notification marked as unread' });
  } catch (error) {
    console.error('Mark as unread error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Count the current user's unread notifications
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const getUnreadCount = async (req, res) => {
  try {
    const count = await Notification.countUnread(req.user._id);
    res.json({ count });
  } catch (error) {
    console.error('Unread count error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

/**
 * Mark every notification of the current user as read
 * @param {Object} req - Request object
 * @param {Object} res - Response object
 */
const markAllAsRead = async (req, res) => {
  try {
    await Notification.markAllAsRead(req.user._id);
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    console.error('Mark all as read error:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAllAsRead,
  markAsRead,
  markAsUnread
};