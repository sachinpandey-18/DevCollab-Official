const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');

/* ── 1. Enhance project description ──────────────────────────── */
router.post('/enhance-description', aiController.enhanceDescription);

/* ── 2. Generate developer bio ────────────────────────────────── */
router.post('/generate-bio', aiController.generateBio);

/* ── 3. AI Match Score ─────────────────────────────────────────── */
router.post('/match-score', aiController.matchScore);

/* ── 4. DevBot streaming chat ─────────────────────────────────── */
router.post('/devbot', aiController.devBot);

/* ── 5. Generate README ────────────────────────────────────────── */
router.post('/generate-readme', aiController.generateReadme);

module.exports = router;
