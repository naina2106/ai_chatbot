import { useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Check,
  Edit3,
  MessageSquarePlus,
  Search,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { CATEGORIES, CATEGORY_MAP } from '../utils/constants';
import { formatRelativeTime } from '../utils/format';

export default function Sidebar({
  conversations,
  activeId,
  categoryFilter,
  searchQuery,
  isOpen,
  onClose,
  onSelect,
  onNewChat,
  onCategoryFilterChange,
  onSearchChange,
  onRename,
  onDelete,
  userRole,
}) {
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');

  const startRename = (conv, e) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = async (id, e) => {
    e.stopPropagation();
    if (editingTitle.trim()) {
      await onRename(id, editingTitle.trim());
    }
    setEditingId(null);
  };

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[min(18rem,calc(100vw-2.5rem))] shrink-0 flex-col border-r border-slate-200 bg-white pt-14 transition-transform duration-200 dark:border-slate-800 dark:bg-slate-900 lg:static lg:z-0 lg:w-72 lg:translate-x-0 lg:pt-0 ${
          isOpen ? 'translate-x-0 shadow-xl lg:shadow-none' : '-translate-x-full'
        }`}
      >
        <div className="space-y-3 border-b border-slate-200/80 p-3 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose?.();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-3 py-2.5 text-sm font-medium text-white shadow-sm shadow-brand-600/25 transition hover:bg-brand-700 active:scale-[0.99]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Conversation
          </button>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search history..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-800 placeholder-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            <button
              type="button"
              onClick={() => onCategoryFilterChange('all')}
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                categoryFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => onCategoryFilterChange(cat.id)}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition ${
                  categoryFilter === cat.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <div className="px-3 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No conversations yet. Start a new chat above!
            </div>
          ) : (
            conversations.map((conv) => {
              const active = conv.id === activeId;
              const catMeta = CATEGORY_MAP[conv.category] || CATEGORY_MAP.casual;
              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    onSelect(conv.id);
                    onClose?.();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      onSelect(conv.id);
                      onClose?.();
                    }
                  }}
                  className={`group relative cursor-pointer rounded-xl border p-2.5 transition ${
                    active
                      ? 'border-brand-500/30 bg-brand-500/10 dark:border-brand-500/30 dark:bg-brand-500/15'
                      : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/70'
                  }`}
                >
                  {editingId === conv.id ? (
                    <div
                      className="flex items-center gap-1"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        autoFocus
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(conv.id, e);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="w-full rounded-md border border-brand-500 bg-white px-2 py-1 text-xs text-slate-900 outline-none dark:bg-slate-950 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={(e) => commitRename(conv.id, e)}
                        className="rounded p-1 text-emerald-600 hover:bg-emerald-500/10"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(null);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {conv.title}
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                          <button
                            type="button"
                            onClick={(e) => startRename(conv, e)}
                            title="Rename"
                            className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                          >
                            <Edit3 className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDelete(conv.id);
                            }}
                            title="Delete"
                            className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {conv.lastMessagePreview || 'No messages yet'}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between">
                        <span
                          className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${catMeta.badge}`}
                        >
                          {catMeta.label}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex items-center gap-1 border-t border-slate-200/80 p-2 md:hidden dark:border-slate-800/80">
          <Link
            href="/settings"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </Link>
          {userRole === 'admin' && (
            <Link
              href="/admin"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
