import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { AlertCircle, Loader2 } from 'lucide-react';
import Layout from '../components/Layout';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import ChatInput from '../components/ChatInput';
import { useAuth } from '../utils/authContext';
import { api } from '../services/api';
import { getSocket } from '../services/socket';

export default function ChatPage() {
  const router = useRouter();
  const { user, token, loading: authLoading, isAuthenticated } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState('casual');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [sending, setSending] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [streamingMessage, setStreamingMessage] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/auth');
    }
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (user?.preferences?.defaultCategory) {
      setCategory(user.preferences.defaultCategory);
    }
  }, [user?.preferences?.defaultCategory]);

  const fetchConversations = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const { conversations: list } = await api.listConversations({
        category: categoryFilter,
        search: searchQuery,
      });
      setConversations(list);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }, [isAuthenticated, categoryFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(fetchConversations, 150);
    return () => clearTimeout(timer);
  }, [fetchConversations]);

  const loadConversation = useCallback(async (id) => {
    if (!id) {
      setActiveId(null);
      setMessages([]);
      return;
    }
    setErrorBanner('');
    setStreamingMessage(null);
    setIsTyping(false);
    try {
      const { conversation, messages: loadedMessages } = await api.getConversation(id);
      setActiveId(conversation.id);
      setCategory(conversation.category || 'casual');
      setMessages(loadedMessages);
    } catch (err) {
      setErrorBanner(err.message);
    }
  }, []);

  // Wire Socket.io real-time events
  useEffect(() => {
    if (!token || !isAuthenticated) return;
    const socket = getSocket(token);
    if (!socket) return;

    const onUserMessage = ({ conversationId, conversation, message }) => {
      if (conversationId === activeIdRef.current) {
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
      } else if (!activeIdRef.current) {
        setActiveId(conversationId);
        setMessages([message]);
      }
      if (conversation) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === conversation.id);
          const next = exists
            ? prev.map((c) => (c.id === conversation.id ? conversation : c))
            : [conversation, ...prev];
          return next.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
        });
      }
    };

    const onTyping = ({ conversationId, isTyping: typing }) => {
      if (conversationId === activeIdRef.current) {
        setIsTyping(Boolean(typing));
      }
    };

    const onStreamChunk = ({ conversationId, tempId, content }) => {
      if (conversationId !== activeIdRef.current) return;
      setStreamingMessage({
        id: tempId,
        role: 'assistant',
        content,
        createdAt: new Date().toISOString(),
      });
    };

    const onAssistantMessage = ({ conversationId, conversation, message }) => {
      if (conversationId === activeIdRef.current) {
        setStreamingMessage(null);
        setIsTyping(false);
        setSending(false);
        setMessages((prev) =>
          prev.some((m) => m.id === message.id) ? prev : [...prev, message]
        );
      }
      if (conversation) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === conversation.id);
          const next = exists
            ? prev.map((c) => (c.id === conversation.id ? conversation : c))
            : [conversation, ...prev];
          return next.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
        });
      }
    };

    const onMessageUpdated = ({ message }) => {
      setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
    };

    const onError = ({ error }) => {
      setIsTyping(false);
      setStreamingMessage(null);
      setSending(false);
      setErrorBanner(error || 'Something went wrong while sending your message.');
    };

    socket.on('chat:user_message', onUserMessage);
    socket.on('chat:typing', onTyping);
    socket.on('chat:stream_chunk', onStreamChunk);
    socket.on('chat:assistant_message', onAssistantMessage);
    socket.on('chat:message_updated', onMessageUpdated);
    socket.on('chat:error', onError);

    return () => {
      socket.off('chat:user_message', onUserMessage);
      socket.off('chat:typing', onTyping);
      socket.off('chat:stream_chunk', onStreamChunk);
      socket.off('chat:assistant_message', onAssistantMessage);
      socket.off('chat:message_updated', onMessageUpdated);
      socket.off('chat:error', onError);
    };
  }, [token, isAuthenticated]);

  useEffect(() => {
    if (!token || !activeId) return;
    const socket = getSocket(token);
    if (!socket) return;
    socket.emit('chat:join', { conversationId: activeId });
    return () => {
      socket.emit('chat:leave', { conversationId: activeId });
    };
  }, [token, activeId]);

  const handleNewChat = () => {
    setActiveId(null);
    setMessages([]);
    setStreamingMessage(null);
    setIsTyping(false);
    setErrorBanner('');
    setCategory(user?.preferences?.defaultCategory || 'casual');
  };

  const handleSend = async (overrideContent, overrideCategory) => {
    const content = String(overrideContent ?? draft).trim();
    if (!content || sending) return;

    const chosenCategory = overrideCategory || category;
    setErrorBanner('');
    setDraft('');
    setSending(true);
    setIsTyping(true);

    const socket = token ? getSocket(token) : null;

    if (socket && socket.connected) {
      socket.emit(
        'chat:send',
        {
          conversationId: activeId,
          content,
          category: chosenCategory,
        },
        (ack) => {
          if (ack && !ack.ok) {
            setErrorBanner(ack.error || 'Failed to send message.');
            setIsTyping(false);
            setSending(false);
          } else if (ack?.conversationId && !activeIdRef.current) {
            setActiveId(ack.conversationId);
          }
        }
      );
      return;
    }

    // Automatic REST fallback when WebSocket is disconnected
    try {
      let targetId = activeId;
      if (!targetId) {
        const created = await api.createConversation({ category: chosenCategory });
        targetId = created.conversation.id;
        setActiveId(targetId);
      }

      const data = await api.sendMessage(targetId, {
        content,
        category: chosenCategory,
      });

      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      if (data.conversation) {
        setConversations((prev) => {
          const exists = prev.some((c) => c.id === data.conversation.id);
          const next = exists
            ? prev.map((c) => (c.id === data.conversation.id ? data.conversation : c))
            : [data.conversation, ...prev];
          return next.sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
        });
      }
    } catch (err) {
      setErrorBanner(err.message || 'Failed to send message.');
    } finally {
      setIsTyping(false);
      setSending(false);
    }
  };

  const handleRename = async (id, title) => {
    try {
      const { conversation } = await api.updateConversation(id, { title });
      setConversations((prev) => prev.map((c) => (c.id === id ? conversation : c)));
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteConversation(id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        handleNewChat();
      }
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  const handleRate = async (messageId, payload) => {
    try {
      const { message } = await api.rateMessage(messageId, payload);
      setMessages((prev) => prev.map((m) => (m.id === message.id ? message : m)));
    } catch (err) {
      setErrorBanner(err.message);
    }
  };

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  const botName = user?.preferences?.chatbotName || 'Nova AI';

  return (
    <Layout showSidebarButton onToggleSidebar={() => setSidebarOpen((v) => !v)}>
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        categoryFilter={categoryFilter}
        searchQuery={searchQuery}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onSelect={loadConversation}
        onNewChat={handleNewChat}
        onCategoryFilterChange={setCategoryFilter}
        onSearchChange={setSearchQuery}
        onRename={handleRename}
        onDelete={handleDelete}
        userRole={user?.role}
      />

      <section className="flex min-w-0 flex-1 flex-col">
        {errorBanner && (
          <div className="flex items-center justify-between border-b border-rose-500/20 bg-rose-500/10 px-4 py-2 text-xs text-rose-600 dark:text-rose-400">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errorBanner}
            </span>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="font-semibold hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <ChatWindow
          messages={messages}
          streamingMessage={streamingMessage}
          isTyping={isTyping}
          botName={botName}
          onRate={handleRate}
          onPickPrompt={(item) => {
            setCategory(item.category);
            handleSend(item.prompt, item.category);
          }}
        />

        <ChatInput
          value={draft}
          onChange={setDraft}
          onSubmit={() => handleSend()}
          category={category}
          onCategoryChange={setCategory}
          disabled={sending}
          enterToSend={user?.preferences?.enterToSend !== false}
          botName={botName}
        />
      </section>
    </Layout>
  );
}
