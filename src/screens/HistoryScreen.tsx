import { useState } from 'react';
import { Clock, EyeOff, Search, Trash2 } from 'lucide-react';
import { SiteFavicon } from '../components/SiteFavicon';
import type { HistoryEntry } from '../types/browser';
import { extractHost } from '../vault/storage';

interface HistoryScreenProps {
  history: HistoryEntry[];
  onOpenUrl: (url: string, isPrivate?: boolean) => void;
  onDeleteEntry: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryScreen({
  history,
  onOpenUrl,
  onDeleteEntry,
  onClearHistory,
}: HistoryScreenProps) {
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = history.filter((item) => {
    const q = query.trim().toLowerCase();
    return !q || item.title.toLowerCase().includes(q) || item.url.toLowerCase().includes(q);
  });

  // Group by calendar date
  const groups = filtered.reduce<Record<string, HistoryEntry[]>>((acc, entry) => {
    const label = new Date(entry.visitedAt).toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    if (!acc[label]) acc[label] = [];
    acc[label].push(entry);
    return acc;
  }, {});

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
              Browsing History
            </h1>
            <p className="mt-1 text-xs text-zinc-400 tabular-nums">
              {history.length} standard visits recorded · Private tabs are never logged here
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-black/50 px-3 py-2">
              <Search className="h-4 w-4 text-zinc-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search history..."
                className="w-44 bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            {history.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="rounded-xl border border-red-500/30 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/15"
              >
                Clear All
              </button>
            )}
            {confirmClear && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                  }}
                  className="rounded-xl bg-red-500 px-3.5 py-2 text-xs font-semibold text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="rounded-xl px-2.5 py-2 text-xs text-zinc-400"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {Object.keys(groups).length === 0 ? (
          <div className="nx-holo-card mt-8 flex flex-col items-center rounded-3xl p-12 text-center">
            <Clock className="h-9 w-9 text-emerald-400/70" />
            <p className="mt-3 font-display text-base font-semibold text-zinc-100">
              No browsing history yet
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Websites you open in standard tabs will appear here chronologically.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            {Object.entries(groups).map(([dateLabel, entries]) => (
              <section key={dateLabel}>
                <h2 className="mb-2.5 text-xs font-semibold text-emerald-300">{dateLabel}</h2>
                <div className="nx-holo-card divide-y divide-emerald-500/12 overflow-hidden rounded-3xl">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-emerald-500/8"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenUrl(entry.url, false)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <SiteFavicon url={entry.url} label={entry.title} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-zinc-100">{entry.title}</p>
                          <p className="truncate font-mono text-xs text-zinc-400">
                            {extractHost(entry.url)} ·{' '}
                            {new Date(entry.visitedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onOpenUrl(entry.url, true)}
                          title="Open in Private Tab"
                          aria-label={`Open ${entry.title} in private tab`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-white/10 hover:text-zinc-100"
                        >
                          <EyeOff className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Delete ${entry.title}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
