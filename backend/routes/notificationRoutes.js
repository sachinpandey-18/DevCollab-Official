const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

// Get all notifications for current user
router.get('/', ClerkExpressRequireAuth(), notificationController.getNotifications);

// Mark as read
router.put('/read-all', ClerkExpressRequireAuth(), notificationController.markAllAsRead);

module.exports = router;
