const express = require('express');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateBody, schemas } = require('../middleware/validate');

const router = express.Router();

router.post('/register', authLimiter, validateBody(schemas.register), authController.register);
router.post('/login', authLimiter, validateBody(schemas.login), authController.login);
router.get('/me', requireAuth, authController.me);

module.exports = router;
