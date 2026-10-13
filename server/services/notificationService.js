const Notification = require('../models/Notification');

const createNotification = async (userId, type, message) => {
  try {
    const notification = await Notification.create({
      userId,
      type,
      message,
      isRead: false
    });
    return notification;
  } catch (error) {
    console.error('Failed to create notification:', error.message);
    return null;
  }
};

module.exports = {
  createNotification
};
