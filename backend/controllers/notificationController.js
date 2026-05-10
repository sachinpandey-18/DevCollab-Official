const Notification = require('../models/Notification');
const User = require('../models/User');

exports.getNotifications = async (req, res) => {
  try {
    const userId = req.auth.userId;
    const notifications = await Notification.find({ userId }).sort({ createdAt: -1 });
    
    const populatedNotifs = await Promise.all(notifications.map(async (notif) => {
      const obj = notif.toObject();
      if (obj.senderId) {
        const sender = await User.findOne({ clerkId: obj.senderId });
        if (sender) {
          obj.senderName = sender.name;
        }
      }
      return obj;
    }));

    res.json(populatedNotifs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.markAllAsRead = async (req, res) => {
  try {
    const userId = req.auth.userId;
    await Notification.updateMany({ userId, read: false }, { read: true });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
