import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Bot,
  BarChart3,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Settings,
  Sun,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../utils/authContext';

export default function Layout({
  children,
  onToggleSidebar,
  showSidebarButton = false,
  title,
}) {
  const router = useRouter();
  const { user, logout, socketConnected, themeMode, setThemeMode, updatePreferences, health } =
    useAuth();

  const isDark =
    themeMode === 'dark' ||
    (themeMode === 'system' &&
      typeof window !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  const handleToggleTheme = async () => {
    const next = isDark ? 'light' : 'dark';
    setThemeMode(next);
    if (user) {
      updatePreferences({ themeMode: next }).catch(() => {});
    }
  };

  const handleLogout = () => {
    logout();
    router.push('/auth');
  };

  const navItems = [
    { href: '/', label: 'Chat', icon: MessageSquare },
    { href: '/settings', label: 'Settings', icon: Settings },
    ...(user?.role === 'admin' ? [{ href: '/admin', label: 'Admin', icon: BarChart3 }] : []),
  ];

  const botName = user?.preferences?.chatbotName || 'Nova AI';

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white/85 px-3 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/85 sm:px-5">
        <div className="flex items-center gap-2.5">
          {showSidebarButton && (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle conversations sidebar"
              className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm shadow-brand-500/30">
              <Bot className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <div className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
                {botName}
              </div>
              <div className="hidden text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                {title || `${health?.aiProvider ? `${health.aiProvider.toUpperCase()} · ` : ''}${health?.dbMode === 'mongodb' ? 'MongoDB' : 'Demo Store'}`}
              </div>
            </div>
          </Link>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = router.pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span
            title={socketConnected ? 'Real-time WebSocket connected' : 'Using REST fallback'}
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:inline-flex ${
              socketConnected
                ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400'
            }`}
          >
            {socketConnected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {socketConnected ? 'Live' : 'REST'}
          </span>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label="Toggle color theme"
            className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {user && (
            <div className="flex items-center gap-2 border-l border-slate-200 pl-2 dark:border-slate-800">
              <div className="hidden text-right leading-tight sm:block">
                <div className="max-w-[120px] truncate text-xs font-medium text-slate-800 dark:text-slate-200">
                  {user.name}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {user.role}
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="relative flex min-h-0 flex-1 overflow-hidden">{children}</main>
    </div>
  );
}
