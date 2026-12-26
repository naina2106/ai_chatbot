import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { CheckCircle2, Loader2, Save, SlidersHorizontal } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../utils/authContext';
import { CATEGORIES } from '../utils/constants';

export default function SettingsPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated, updatePreferences, health } = useAuth();

  const [form, setForm] = useState({
    chatbotName: 'Nova AI',
    systemPersona: 'You are a helpful, concise, and friendly AI assistant.',
    themeMode: 'dark',
    defaultCategory: 'casual',
    enterToSend: true,
    enableCache: true,
  });
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/auth');
    }
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    if (user?.preferences) {
      setForm({
        chatbotName: user.preferences.chatbotName || 'Nova AI',
        systemPersona:
          user.preferences.systemPersona ||
          'You are a helpful, concise, and friendly AI assistant.',
        themeMode: user.preferences.themeMode || 'dark',
        defaultCategory: user.preferences.defaultCategory || 'casual',
        enterToSend: user.preferences.enterToSend !== false,
        enableCache: user.preferences.enableCache !== false,
      });
    }
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedNotice(false);
    try {
      await updatePreferences(form);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      setError(err.message || 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  return (
    <Layout title="Personalization Settings">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-2xl">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
              <SlidersHorizontal className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Personalization & Preferences
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize your assistant identity, tone, theme, and chat behavior.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {savedNotice && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Preferences saved successfully!
            </div>
          )}

          <form
            onSubmit={handleSave}
            className="space-y-6 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Chatbot Name
              </label>
              <input
                type="text"
                maxLength={40}
                required
                value={form.chatbotName}
                onChange={(e) => setForm({ ...form, chatbotName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                System Persona / Instructions
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={form.systemPersona}
                onChange={(e) => setForm({ ...form, systemPersona: e.target.value })}
                className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                {form.systemPersona.length}/500 characters
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Theme Mode
                </label>
                <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {['light', 'dark', 'system'].map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setForm({ ...form, themeMode: mode })}
                      className={`rounded-lg py-1.5 text-xs font-medium capitalize transition ${
                        form.themeMode === mode
                          ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Default Chat Category
                </label>
                <select
                  value={form.defaultCategory}
                  onChange={(e) => setForm({ ...form, defaultCategory: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-brand-500 dark:border-slate-700 dark:bg-slate-950"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label} — {cat.description}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3 border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <label className="flex cursor-pointer items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Enter to Send
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Press Enter to send immediately (Shift + Enter adds a new line).
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.enterToSend}
                  onChange={(e) => setForm({ ...form, enterToSend: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Smart Response Caching
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Cache repeated identical prompts to reduce latency and API calls.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={form.enableCache}
                  onChange={(e) => setForm({ ...form, enableCache: e.target.checked })}
                  className="h-4 w-4 accent-brand-600"
                />
              </label>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200/80 pt-4 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                Active AI Provider:{' '}
                <span className="font-semibold uppercase text-brand-600 dark:text-brand-400">
                  {health?.aiProvider || 'auto'}
                </span>
              </div>
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save Settings
              </button>
            </div>
          </form>
        </div>
      </div>
    </Layout>
  );
}
