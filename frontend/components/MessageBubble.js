import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Bot,
  Check,
  Copy,
  ThumbsDown,
  ThumbsUp,
  User,
  Zap,
} from 'lucide-react';
import { formatClockTime } from '../utils/format';

function CodeBlock({ inline, className, children }) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children || '').replace(/\n$/, '');

  if (inline) {
    return (
      <code className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[12px] text-slate-800 dark:bg-slate-800 dark:text-brand-300">
        {children}
      </code>
    );
  }

  const language = /language-(\w+)/.exec(className || '')?.[1] || 'code';

  const handleCopy = () => {
    navigator.clipboard?.writeText(codeText).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    });
  };

  return (
    <div className="my-2.5 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-700/60 bg-slate-800/80 px-3 py-1.5 text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 rounded px-1.5 py-0.5 transition hover:bg-slate-700"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed">
        <code>{codeText}</code>
      </pre>
    </div>
  );
}

export default function MessageBubble({
  message,
  botName = 'Nova AI',
  isStreaming = false,
  onRate,
}) {
  const isUser = message.role === 'user';
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [showFeedbackInput, setShowFeedbackInput] = useState(false);
  const [feedbackNote, setFeedbackNote] = useState(message.feedback || '');

  const handleCopyMessage = () => {
    navigator.clipboard?.writeText(message.content || '').then(() => {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 1500);
    });
  };

  const handleRate = async (ratingValue) => {
    if (!onRate || isStreaming) return;
    const nextRating = message.rating === ratingValue ? null : ratingValue;
    await onRate(message.id, { rating: nextRating, feedback: feedbackNote });
    if (nextRating === 'down') {
      setShowFeedbackInput(true);
    } else if (nextRating === null) {
      setShowFeedbackInput(false);
    }
  };

  const handleSaveNote = async (e) => {
    e.preventDefault();
    await onRate(message.id, {
      rating: message.rating || 'down',
      feedback: feedbackNote.trim(),
    });
    setShowFeedbackInput(false);
  };

  return (
    <div
      className={`flex animate-fade-up gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      {!isUser && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className={`flex max-w-[85%] flex-col sm:max-w-[75%] ${isUser ? 'items-end' : 'items-start'}`}>
        <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {isUser ? 'You' : botName}
          </span>
          {message.createdAt && <span>{formatClockTime(message.createdAt)}</span>}
          {!isUser && message.cached && (
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-600 dark:text-amber-400">
              <Zap className="h-2.5 w-2.5" /> Cached
            </span>
          )}
        </div>

        <div
          className={`rounded-2xl px-4 py-3 shadow-sm ${
            isUser
              ? 'rounded-tr-sm bg-brand-600 text-white'
              : 'rounded-tl-sm border border-slate-200/80 bg-white text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
          ) : (
            <div className="markdown-body">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code: CodeBlock,
                }}
              >
                {message.content}
              </ReactMarkdown>
              {isStreaming && (
                <span className="ml-1 inline-block h-3.5 w-1.5 animate-pulse rounded-sm bg-brand-500 align-middle" />
              )}
            </div>
          )}
        </div>

        {!isUser && !isStreaming && (
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <button
              type="button"
              onClick={handleCopyMessage}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 transition hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              {copiedMsg ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
              {copiedMsg ? 'Copied' : 'Copy'}
            </button>

            <button
              type="button"
              onClick={() => handleRate('up')}
              aria-label="Helpful response"
              className={`rounded-md p-1 transition ${
                message.rating === 'up'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <ThumbsUp className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => handleRate('down')}
              aria-label="Needs improvement"
              className={`rounded-md p-1 transition ${
                message.rating === 'down'
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : 'hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <ThumbsDown className="h-3.5 w-3.5" />
            </button>

            {message.latencyMs && (
              <span className="text-[10px] text-slate-400">
                {message.provider} · {message.latencyMs}ms
              </span>
            )}
          </div>
        )}

        {showFeedbackInput && !isUser && (
          <form onSubmit={handleSaveNote} className="mt-2 flex w-full max-w-sm gap-1.5">
            <input
              type="text"
              value={feedbackNote}
              onChange={(e) => setFeedbackNote(e.target.value)}
              placeholder="Optional: what could be better?"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-900"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700"
            >
              Save
            </button>
          </form>
        )}
      </div>

      {isUser && (
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200">
          <User className="h-4 w-4" />
        </div>
      )}
    </div>
  );
}
