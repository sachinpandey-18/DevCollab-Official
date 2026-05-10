const express = require('express');
const router = express.Router();
const projectController = require('../controllers/projectController');
const { ClerkExpressRequireAuth } = require('@clerk/clerk-sdk-node');

// Get all projects (exclude own)
router.get('/', projectController.getAllProjects);

// Get all projects excluding current user's own
router.get('/others', ClerkExpressRequireAuth(), projectController.getOthersProjects);

// Get current user's projects
router.get('/me', ClerkExpressRequireAuth(), projectController.getMyProjects);

// Create a project
router.post('/', ClerkExpressRequireAuth(), projectController.createProject);

// Get project members with their user profiles (for leader selection)
router.get('/:id/members', ClerkExpressRequireAuth(), projectController.getProjectMembers);

// Request collaboration (Simulate DM and Notification)
router.post('/:id/request-collab', ClerkExpressRequireAuth(), projectController.requestCollab);

// Accept collaboration
router.post('/:id/accept-collab', ClerkExpressRequireAuth(), projectController.acceptCollab);

// Update project
router.put('/:id', ClerkExpressRequireAuth(), projectController.updateProject);

// Update group leader (admin only)
router.put('/groups/:groupId/leader', ClerkExpressRequireAuth(), projectController.updateGroupLeader);

// Delete project
router.delete('/:id', ClerkExpressRequireAuth(), projectController.deleteProject);

module.exports = router;
