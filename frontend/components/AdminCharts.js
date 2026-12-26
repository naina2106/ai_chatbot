import { CATEGORY_MAP } from '../utils/constants';

export function DailyVolumeChart({ data = [] }) {
  const max = Math.max(1, ...data.map((d) => d.count));

  return (
    <div className="flex h-48 items-end gap-2 pt-4">
      {data.map((item) => {
        const heightPct = Math.max(6, Math.round((item.count / max) * 100));
        return (
          <div key={item.date} className="flex flex-1 flex-col items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {item.count}
            </span>
            <div className="flex h-32 w-full items-end rounded-lg bg-slate-100/80 p-1 dark:bg-slate-800/60">
              <div
                style={{ height: `${heightPct}%` }}
                className="w-full rounded-md bg-gradient-to-t from-brand-600 to-violet-500 transition-all duration-500"
                title={`${item.date}: ${item.count} messages`}
              />
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export function CategoryBars({ data = [] }) {
  const total = Math.max(
    1,
    data.reduce((sum, item) => sum + item.count, 0)
  );

  if (data.length === 0) {
    return <p className="py-6 text-center text-xs text-slate-400">No category data yet.</p>;
  }

  return (
    <div className="space-y-3 pt-2">
      {data.map((item) => {
        const pct = Math.round((item.count / total) * 100);
        const meta = CATEGORY_MAP[item.category] || { label: item.category };
        return (
          <div key={item.category}>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium capitalize text-slate-700 dark:text-slate-200">
                {meta.label}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {item.count} ({pct}%)
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                style={{ width: `${pct}%` }}
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-fuchsia-500 transition-all duration-500"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
