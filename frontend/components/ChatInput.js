import { useEffect, useRef } from 'react';
import { Loader2, SendHorizontal } from 'lucide-react';
import { CATEGORIES } from '../utils/constants';

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  category,
  onCategoryChange,
  disabled = false,
  enterToSend = true,
  botName = 'Nova AI',
}) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && enterToSend) {
      e.preventDefault();
      if (!disabled && value.trim()) onSubmit();
    }
  };

  return (
    <div className="border-t border-slate-200/80 bg-white/90 px-3 py-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="shrink-0 text-[11px] font-medium text-slate-400">Mode:</span>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onCategoryChange(cat.id)}
              className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                category === cat.id
                  ? 'border-brand-500 bg-brand-600 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!disabled && value.trim()) onSubmit();
          }}
          className="flex items-end gap-2 rounded-2xl border border-slate-300/80 bg-white p-2 shadow-sm transition focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={disabled}
            placeholder={`Ask ${botName} anything...`}
            className="max-h-40 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm text-slate-900 placeholder-slate-400 outline-none disabled:opacity-60 dark:text-slate-100"
          />
          <button
            type="submit"
            disabled={disabled || !value.trim()}
            aria-label="Send message"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {disabled ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <SendHorizontal className="h-4 w-4" />
            )}
          </button>
        </form>

        <p className="mt-1.5 text-center text-[10px] text-slate-400">
          {enterToSend
            ? 'Press Enter to send · Shift + Enter for a new line'
            : 'Press Send button to submit · Enter inserts a new line'}
        </p>
      </div>
    </div>
  );
}
