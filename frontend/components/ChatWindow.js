import { useEffect, useRef } from 'react';
import { Bot, Sparkles } from 'lucide-react';
import MessageBubble from './MessageBubble';
import { CATEGORY_MAP, STARTER_PROMPTS } from '../utils/constants';

export default function ChatWindow({
  messages,
  streamingMessage,
  isTyping,
  botName = 'Nova AI',
  onRate,
  onPickPrompt,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingMessage?.content, isTyping]);

  const showEmpty = messages.length === 0 && !streamingMessage && !isTyping;

  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-3 py-6 sm:px-6">
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        {showEmpty ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-lg shadow-brand-500/25">
              <Bot className="h-7 w-7" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white">
              How can {botName} help you today?
            </h1>
            <p className="mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Real-time AI chat with WebSocket streaming, saved conversation history, custom personas, and response caching.
            </p>

            <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
              {STARTER_PROMPTS.map((item) => {
                const cat = CATEGORY_MAP[item.category] || CATEGORY_MAP.casual;
                return (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => onPickPrompt(item)}
                    className="group rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-400/60 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-500/50"
                  >
                    <div className="mb-2 flex items-center justify-between">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${cat.badge}`}
                      >
                        {cat.label}
                      </span>
                      <Sparkles className="h-3.5 w-3.5 text-slate-300 transition group-hover:text-brand-500" />
                    </div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {item.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-500 dark:text-slate-400">
                      {item.prompt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) => (
              <MessageBubble
                key={msg.id}
                message={msg}
                botName={botName}
                onRate={onRate}
              />
            ))}

            {streamingMessage && (
              <MessageBubble
                message={streamingMessage}
                botName={botName}
                isStreaming
              />
            )}

            {isTyping && !streamingMessage && (
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
                  <span className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-500" />
                  <span
                    className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-500"
                    style={{ animationDelay: '0.2s' }}
                  />
                  <span
                    className="h-2 w-2 animate-pulse-dot rounded-full bg-brand-500"
                    style={{ animationDelay: '0.4s' }}
                  />
                  <span className="ml-2 text-xs text-slate-400">{botName} is thinking…</span>
                </div>
              </div>
            )}
          </>
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
