const express = require('express');
const router = express.Router();
const githubController = require('../controllers/githubController');

// GET /api/github/user/:username → GitHub user profile
router.get('/user/:username', githubController.getGitHubUser);

// GET /api/github/user/:username/repos → public repos
router.get('/user/:username/repos', githubController.getGitHubRepos);

// GET /api/github/repo?url=... → single repo info
router.get('/repo', githubController.getGitHubRepo);

module.exports = router;
