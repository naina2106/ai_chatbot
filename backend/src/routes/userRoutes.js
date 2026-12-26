const express = require('express');
const userController = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');
const { validateBody, schemas } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/preferences', userController.getPreferences);
router.patch(
  '/preferences',
  validateBody(schemas.updatePreferences),
  userController.updatePreferences
);

module.exports = router;
