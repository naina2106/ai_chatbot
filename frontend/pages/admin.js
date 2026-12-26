import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  Activity,
  BarChart3,
  Database,
  Loader2,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Users,
  Zap,
} from 'lucide-react';
import Layout from '../components/Layout';
import { CategoryBars, DailyVolumeChart } from '../components/AdminCharts';
import { useAuth } from '../utils/authContext';
import { api } from '../services/api';
import { formatRelativeTime, formatUptime } from '../utils/format';

export default function AdminPage() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useAuth();
  const [data, setData] = useState(null);
  const [fetching, setFetching] = useState(true);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      router.replace('/auth');
    }
  }, [loading, isAuthenticated, router]);

  const loadAnalytics = useCallback(async () => {
    if (!isAuthenticated || user?.role !== 'admin') {
      setFetching(false);
      return;
    }
    setFetching(true);
    setError('');
    try {
      const res = await api.getAdminAnalytics();
      setData(res);
    } catch (err) {
      setError(err.message || 'Failed to load analytics.');
    } finally {
      setFetching(false);
    }
  }, [isAuthenticated, user?.role]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleClearCache = async () => {
    setClearing(true);
    try {
      await api.clearCache();
      await loadAnalytics();
    } catch (err) {
      setError(err.message);
    } finally {
      setClearing(false);
    }
  };

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-6 w-6 animate-spin text-brand-500" />
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <Layout title="Admin Analytics">
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
            <ShieldAlert className="h-6 w-6" />
          </span>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            Admin Access Required
          </h1>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Sign in with the demo admin account (`admin@chatbot.dev` / `Admin123!`) to view usage analytics and system health.
          </p>
        </div>
      </Layout>
    );
  }

  const kpis = data?.kpis || {};
  const system = data?.system || {};

  const kpiCards = [
    { label: 'Total Users', value: kpis.totalUsers ?? 0, icon: Users, color: 'text-sky-500 bg-sky-500/10' },
    { label: 'Conversations', value: kpis.totalConversations ?? 0, icon: MessageSquare, color: 'text-brand-500 bg-brand-500/10' },
    { label: 'Avg Latency', value: `${kpis.avgLatencyMs ?? 0}ms`, icon: Activity, color: 'text-emerald-500 bg-emerald-500/10' },
    { label: 'Cache Hit Rate', value: `${kpis.cacheHitRate ?? 0}%`, icon: Zap, color: 'text-amber-500 bg-amber-500/10' },
    { label: 'Satisfaction', value: `${kpis.satisfactionRate ?? 100}%`, icon: ThumbsUp, color: 'text-violet-500 bg-violet-500/10' },
  ];

  return (
    <Layout title="Admin Analytics">
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
                <BarChart3 className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Admin Panel & Analytics
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time engagement, AI performance, caching, and user feedback metrics.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClearCache}
                disabled={clearing}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Cache ({system.cache?.size ?? 0})
              </button>
              <button
                type="button"
                onClick={loadAnalytics}
                disabled={fetching}
                className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${fetching ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {kpiCards.map(({ label, value, icon: Icon, color }) => (
              <div
                key={label}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {label}
                  </span>
                  <span className={`rounded-lg p-1.5 ${color}`}>
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                </div>
                <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {value}
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  7-Day Message Volume
                </h2>
                <span className="text-[11px] text-slate-400">
                  {(data?.dailyMessages || []).reduce((sum, d) => sum + d.count, 0)} events in 7d · {kpis.totalMessages ?? 0} saved
                </span>
              </div>
              <DailyVolumeChart data={data?.dailyMessages || []} />
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Category Breakdown
              </h2>
              <CategoryBars data={data?.categoryBreakdown || []} />

              <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-3 py-2.5 text-[11px] dark:border-slate-800 dark:bg-slate-950">
                <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                  <Database className="h-3.5 w-3.5 text-brand-500" />
                  {system.dbMode === 'mongodb' ? 'MongoDB' : 'In-Memory Store'}
                </span>
                <span className="text-slate-400">
                  Up {formatUptime(system.uptimeSeconds)}
                </span>
              </div>
            </div>
          </div>

          {/* Tables */}
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Users
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    <tr>
                      <th className="px-4 py-2.5 font-medium">User</th>
                      <th className="px-4 py-2.5 font-medium">Role</th>
                      <th className="px-4 py-2.5 font-medium">Chats</th>
                      <th className="px-4 py-2.5 font-medium">Last Active</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {(data?.recentUsers || []).map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-800 dark:text-slate-100">{u.name}</div>
                          <div className="text-[11px] text-slate-400">{u.email}</div>
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              u.role === 'admin'
                                ? 'bg-violet-500/10 text-violet-600 dark:text-violet-400'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 dark:text-slate-300">
                          {u.conversationCount}
                        </td>
                        <td className="px-4 py-2.5 text-slate-400">
                          {formatRelativeTime(u.lastLoginAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Recent Response Feedback
                </h2>
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                    <ThumbsUp className="h-3 w-3" /> {kpis.positiveRatings ?? 0}
                  </span>
                  <span className="flex items-center gap-1 text-rose-600 dark:text-rose-400">
                    <ThumbsDown className="h-3 w-3" /> {kpis.negativeRatings ?? 0}
                  </span>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(data?.recentFeedback || []).length === 0 ? (
                  <p className="px-5 py-8 text-center text-xs text-slate-400">
                    No rated responses yet.
                  </p>
                ) : (
                  (data?.recentFeedback || []).map((item) => (
                    <div key={item.id} className="px-5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={`rounded-full p-1 ${
                              item.rating === 'up'
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                            }`}
                          >
                            {item.rating === 'up' ? (
                              <ThumbsUp className="h-3 w-3" />
                            ) : (
                              <ThumbsDown className="h-3 w-3" />
                            )}
                          </span>
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            {item.userName}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          {formatRelativeTime(item.ratedAt)}
                        </span>
                      </div>
                      {item.feedback && (
                        <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300">
                          “{item.feedback}”
                        </p>
                      )}
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {item.contentPreview}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
