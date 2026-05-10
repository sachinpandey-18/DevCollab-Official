const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

// Get current user's groups
router.get('/me', ClerkExpressRequireAuth(), groupController.getMyGroups);

// Get group details
router.get('/:id', ClerkExpressRequireAuth(), groupController.getGroupDetails);

// Update shared code
router.put('/:id/code', ClerkExpressRequireAuth(), groupController.updateGroupCode);

// Task management
router.post('/:id/tasks', ClerkExpressRequireAuth(), groupController.addTask);
router.put('/:id/tasks/status', ClerkExpressRequireAuth(), groupController.updateTaskStatus);
router.delete('/:groupId/tasks/:taskId', ClerkExpressRequireAuth(), groupController.deleteTask);

module.exports = router;
