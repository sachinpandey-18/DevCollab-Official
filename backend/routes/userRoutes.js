const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { ClerkExpressRequireAuth, ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');

// Get current user or create if not exists
router.post('/sync', ClerkExpressRequireAuth(), userController.syncUser);

// Get my profile
router.get('/me', ClerkExpressRequireAuth(), userController.getMe);

// Update my profile
router.put('/me', ClerkExpressRequireAuth(), userController.updateMe);

// Remove a specific skill
router.delete('/me/skills', ClerkExpressRequireAuth(), userController.removeSkill);

// Public Portfolio (With Optional Auth to detect membership)
router.get('/portfolio/:clerkId', ClerkExpressWithAuth(), userController.getPublicPortfolio);

// Get all users (for messages sidebar)
router.get('/', ClerkExpressRequireAuth(), userController.getAllUsers);

module.exports = router;
