const express = require('express');
const adminController = require('../controllers/adminController');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', adminController.getAnalytics);
router.post('/cache/clear', adminController.clearCache);

module.exports = router;
