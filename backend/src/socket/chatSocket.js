const store = require('../services/store');
const aiService = require('../services/aiService');
const { deriveTitle } = require('../controllers/chatController');
const { socketAuthMiddleware } = require('../middleware/auth');
const { categories } = require('../middleware/validate');

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function registerChatSocket(io) {
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    socket.on('chat:join', ({ conversationId } = {}) => {
      if (conversationId) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('chat:leave', ({ conversationId } = {}) => {
      if (conversationId) {
        socket.leave(`conv:${conversationId}`);
      }
    });

    socket.on('chat:send', async (payload = {}, ack) => {
      const safeAck = typeof ack === 'function' ? ack : () => {};
      try {
        const content = String(payload.content || '').trim();
        if (!content) {
          throw new Error('Message cannot be empty.');
        }
        if (content.length > 8000) {
          throw new Error('Message is too long (max 8000 characters).');
        }

        // Refresh latest user preferences so settings changes take effect immediately
        const freshUser = (await store.findUserById(userId)) || socket.user;
        const prefs = freshUser.preferences || {};

        let conversation = payload.conversationId
          ? await store.findConversationById(payload.conversationId, userId)
          : null;

        const chosenCategory = categories.includes(payload.category)
          ? payload.category
          : conversation?.category || prefs.defaultCategory || 'casual';

        if (!conversation) {
          conversation = await store.createConversation({
            userId,
            title: deriveTitle(content),
            category: chosenCategory,
          });
        } else if (conversation.messageCount === 0 && conversation.title === 'New Conversation') {
          conversation = await store.updateConversation(conversation.id, userId, {
            title: deriveTitle(content),
            category: chosenCategory,
          });
        } else if (chosenCategory !== conversation.category) {
          conversation = await store.updateConversation(conversation.id, userId, {
            category: chosenCategory,
          });
        }

        socket.join(`conv:${conversation.id}`);

        const history = await store.listMessages(conversation.id, 16);
        const userMessage = await store.createMessage({
          conversationId: conversation.id,
          userId,
          role: 'user',
          content,
        });

        await store.logAnalyticsEvent({
          userId,
          eventType: 'chat_message',
          category: chosenCategory,
        });

        io.to(`conv:${conversation.id}`).emit('chat:user_message', {
          conversationId: conversation.id,
          conversation,
          message: userMessage,
        });

        io.to(`conv:${conversation.id}`).emit('chat:typing', {
          conversationId: conversation.id,
          isTyping: true,
        });

        const aiResult = await aiService.generateResponse({
          prompt: content,
          history,
          category: chosenCategory,
          chatbotName: prefs.chatbotName || 'Nova AI',
          systemPersona: prefs.systemPersona || '',
          enableCache: prefs.enableCache !== false,
        });

        // Stream chunks smoothly over WebSockets for a real-time chat feel
        const chunks = aiService.splitIntoChunks(aiResult.content, 20);
        const tempId = `stream-${Date.now()}`;
        let streamedText = '';

        for (let i = 0; i < chunks.length; i += 1) {
          streamedText += chunks[i];
          io.to(`conv:${conversation.id}`).emit('chat:stream_chunk', {
            conversationId: conversation.id,
            tempId,
            chunk: chunks[i],
            content: streamedText,
            done: i === chunks.length - 1,
          });
          if (!aiResult.cached && chunks.length > 1) {
            await delay(22);
          }
        }

        const assistantMessage = await store.createMessage({
          conversationId: conversation.id,
          userId,
          role: 'assistant',
          content: aiResult.content,
          provider: aiResult.provider,
          model: aiResult.model,
          latencyMs: aiResult.latencyMs,
          cached: aiResult.cached,
        });

        await store.logAnalyticsEvent({
          userId,
          eventType: 'ai_response',
          category: chosenCategory,
          provider: aiResult.provider,
          latencyMs: aiResult.latencyMs,
          cached: aiResult.cached,
        });

        const updatedConversation = await store.findConversationById(conversation.id, userId);

        io.to(`conv:${conversation.id}`).emit('chat:typing', {
          conversationId: conversation.id,
          isTyping: false,
        });

        io.to(`conv:${conversation.id}`).emit('chat:assistant_message', {
          conversationId: conversation.id,
          tempId,
          conversation: updatedConversation,
          message: assistantMessage,
        });

        safeAck({
          ok: true,
          conversationId: conversation.id,
          conversation: updatedConversation,
          userMessage,
          assistantMessage,
        });
      } catch (err) {
        if (payload.conversationId) {
          io.to(`conv:${payload.conversationId}`).emit('chat:typing', {
            conversationId: payload.conversationId,
            isTyping: false,
          });
        }
        await store.logAnalyticsEvent({
          userId,
          eventType: 'error',
          metadata: { source: 'socket', message: err.message },
        });
        socket.emit('chat:error', {
          conversationId: payload.conversationId || null,
          error: err.message || 'Failed to generate AI response.',
        });
        safeAck({ ok: false, error: err.message || 'Failed to generate AI response.' });
      }
    });

    socket.on('chat:feedback', async ({ messageId, rating, feedback = '' } = {}, ack) => {
      const safeAck = typeof ack === 'function' ? ack : () => {};
      try {
        const message = await store.rateMessage(messageId, userId, { rating, feedback });
        if (!message) {
          return safeAck({ ok: false, error: 'Message not found' });
        }
        await store.logAnalyticsEvent({
          userId,
          eventType: 'feedback',
          provider: message.provider,
          rating,
        });
        io.to(`conv:${message.conversationId}`).emit('chat:message_updated', { message });
        return safeAck({ ok: true, message });
      } catch (err) {
        return safeAck({ ok: false, error: err.message });
      }
    });
  });
}

module.exports = registerChatSocket;
