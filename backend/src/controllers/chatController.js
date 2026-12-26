const store = require('../services/store');
const aiService = require('../services/aiService');

function deriveTitle(content) {
  const cleaned = String(content || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New Conversation';
  return cleaned.length > 48 ? `${cleaned.slice(0, 48).trim()}…` : cleaned;
}

async function listConversations(req, res, next) {
  try {
    const { category, search } = req.query;
    const conversations = await store.listConversations({
      userId: req.user.id,
      category,
      search,
    });
    return res.json({ conversations });
  } catch (err) {
    return next(err);
  }
}

async function createConversation(req, res, next) {
  try {
    const { title, category } = req.validatedBody;
    const conversation = await store.createConversation({
      userId: req.user.id,
      title: title || 'New Conversation',
      category: category || req.user.preferences?.defaultCategory || 'casual',
    });
    return res.status(201).json({ conversation });
  } catch (err) {
    return next(err);
  }
}

async function getConversation(req, res, next) {
  try {
    const conversation = await store.findConversationById(req.params.id, req.user.id);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    const messages = await store.listMessages(conversation.id);
    return res.json({ conversation, messages });
  } catch (err) {
    return next(err);
  }
}

async function updateConversation(req, res, next) {
  try {
    const conversation = await store.updateConversation(
      req.params.id,
      req.user.id,
      req.validatedBody
    );
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    return res.json({ conversation });
  } catch (err) {
    return next(err);
  }
}

async function deleteConversation(req, res, next) {
  try {
    const deleted = await store.deleteConversation(req.params.id, req.user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function sendMessage(req, res, next) {
  try {
    const { content, category } = req.validatedBody;
    let conversation = await store.findConversationById(req.params.id, req.user.id);
    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    const activeCategory = category || conversation.category || req.user.preferences?.defaultCategory || 'casual';
    if (conversation.messageCount === 0 && conversation.title === 'New Conversation') {
      conversation = await store.updateConversation(conversation.id, req.user.id, {
        title: deriveTitle(content),
        category: activeCategory,
      });
    } else if (category && category !== conversation.category) {
      conversation = await store.updateConversation(conversation.id, req.user.id, {
        category: activeCategory,
      });
    }

    const history = await store.listMessages(conversation.id, 16);
    const userMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: 'user',
      content,
    });

    await store.logAnalyticsEvent({
      userId: req.user.id,
      eventType: 'chat_message',
      category: activeCategory,
    });

    const aiResult = await aiService.generateResponse({
      prompt: content,
      history,
      category: activeCategory,
      chatbotName: req.user.preferences?.chatbotName || 'Nova AI',
      systemPersona: req.user.preferences?.systemPersona || '',
      enableCache: req.user.preferences?.enableCache !== false,
    });

    const assistantMessage = await store.createMessage({
      conversationId: conversation.id,
      userId: req.user.id,
      role: 'assistant',
      content: aiResult.content,
      provider: aiResult.provider,
      model: aiResult.model,
      latencyMs: aiResult.latencyMs,
      cached: aiResult.cached,
    });

    await store.logAnalyticsEvent({
      userId: req.user.id,
      eventType: 'ai_response',
      category: activeCategory,
      provider: aiResult.provider,
      latencyMs: aiResult.latencyMs,
      cached: aiResult.cached,
    });

    const updatedConversation = await store.findConversationById(conversation.id, req.user.id);

    return res.status(201).json({
      conversation: updatedConversation,
      userMessage,
      assistantMessage,
      meta: {
        provider: aiResult.provider,
        model: aiResult.model,
        latencyMs: aiResult.latencyMs,
        cached: aiResult.cached,
      },
    });
  } catch (err) {
    await store.logAnalyticsEvent({
      userId: req.user?.id,
      eventType: 'error',
      metadata: { message: err.message },
    });
    return next(err);
  }
}

async function rateMessage(req, res, next) {
  try {
    const { rating, feedback = '' } = req.validatedBody;
    const message = await store.rateMessage(req.params.messageId, req.user.id, {
      rating,
      feedback,
    });
    if (!message) {
      return res.status(404).json({ error: 'Assistant message not found.' });
    }

    await store.logAnalyticsEvent({
      userId: req.user.id,
      eventType: 'feedback',
      provider: message.provider,
      rating,
      metadata: { messageId: message.id, hasNote: Boolean(feedback) },
    });

    return res.json({ message });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  deriveTitle,
  listConversations,
  createConversation,
  getConversation,
  updateConversation,
  deleteConversation,
  sendMessage,
  rateMessage,
};
