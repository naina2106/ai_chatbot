const express = require('express');
const chatController = require('../controllers/chatController');
const { requireAuth } = require('../middleware/auth');
const { chatLimiter } = require('../middleware/rateLimiter');
const { validateBody, schemas } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/conversations', chatController.listConversations);
router.post(
  '/conversations',
  validateBody(schemas.createConversation),
  chatController.createConversation
);
router.get('/conversations/:id', chatController.getConversation);
router.patch(
  '/conversations/:id',
  validateBody(schemas.updateConversation),
  chatController.updateConversation
);
router.delete('/conversations/:id', chatController.deleteConversation);
router.post(
  '/conversations/:id/messages',
  chatLimiter,
  validateBody(schemas.sendMessage),
  chatController.sendMessage
);
router.patch(
  '/messages/:messageId/feedback',
  validateBody(schemas.feedback),
  chatController.rateMessage
);

module.exports = router;
