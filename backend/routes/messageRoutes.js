const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

// Delete chat history
router.delete('/:targetId', ClerkExpressRequireAuth(), messageController.deleteChat);

// Get messages for a group
router.get('/group/:groupId', ClerkExpressRequireAuth(), messageController.getGroupMessages);

// Get messages between current user and another user
router.get('/:otherUserId', ClerkExpressRequireAuth(), messageController.getDirectMessages);

// Send a message
router.post('/', ClerkExpressRequireAuth(), messageController.sendMessage);

module.exports = router;
