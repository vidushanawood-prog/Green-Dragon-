import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Columns2,
  CopyPlus,
  EyeOff,
  FolderKanban,
  Grid,
  Layers,
  Moon,
  Plus,
  RotateCcw,
  Search,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { SiteFavicon } from '../components/SiteFavicon';
import type { AnimationIntensity, BrowserTab, TabGroup } from '../types/browser';
import { extractHost } from '../vault/storage';

interface TabManager3DProps {
  tabs: BrowserTab[];
  activeTabId: string;
  splitTabId: string | null;
  tabGroups: TabGroup[];
  recentlyClosed: BrowserTab[];
  tab3DTransitions: boolean;
  intensity: AnimationIntensity;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string) => void;
  onCloseAllTabs: (scope: 'all' | 'private') => void;
  onDuplicateTab: (id: string) => void;
  onOpenInSplitScreen: (id: string) => void;
  onNewTab: (isPrivate?: boolean, groupId?: string | null) => void;
  onRestoreClosedTab: (tab: BrowserTab) => void;
  onSuspendBackgroundTabs: () => void;
  onAssignTabGroup: (tabId: string, groupId: string | null) => void;
  onOpenGroupManager: () => void;
}

export function TabManager3D({
  tabs,
  activeTabId,
  splitTabId,
  tabGroups,
  recentlyClosed,
  tab3DTransitions,
  intensity,
  onSelectTab,
  onCloseTab,
  onCloseAllTabs,
  onDuplicateTab,
  onOpenInSplitScreen,
  onNewTab,
  onRestoreClosedTab,
  onSuspendBackgroundTabs,
  onAssignTabGroup,
  onOpenGroupManager,
}: TabManager3DProps) {
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>(tab3DTransitions ? '3d' : 'grid');
  const [filterScope, setFilterScope] = useState<'all' | 'private' | string>('all');
  const [tabSearch, setTabSearch] = useState('');
  const [confirmCloseAll, setConfirmCloseAll] = useState(false);

  const filteredTabs = tabs.filter((tab) => {
    const scopeMatch =
      filterScope === 'all'
        ? !tab.isPrivate
        : filterScope === 'private'
          ? tab.isPrivate
          : tab.groupId === filterScope && !tab.isPrivate;
    if (!scopeMatch) return false;
    const q = tabSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      tab.title.toLowerCase().includes(q) ||
      tab.url.toLowerCase().includes(q) ||
      (tab.extracted?.description || '').toLowerCase().includes(q)
    );
  });

  const privateCount = tabs.filter((t) => t.isPrivate).length;
  const standardCount = tabs.filter((t) => !t.isPrivate).length;

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-zinc-50 sm:text-3xl">
              GREEN DRAGON Tabs
            </h1>
            <p className="mt-1 text-xs text-zinc-400 tabular-nums">
              {standardCount} standard · {privateCount} private · {tabGroups.length} groups · Swipe card sideways to close
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-xl border border-emerald-400/25 bg-black/55 p-1">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === '3d'
                    ? 'bg-emerald-500/25 text-emerald-200'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>3D Deck</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-emerald-500/25 text-emerald-200'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                <Grid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onSuspendBackgroundTabs}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/45 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-emerald-500/15"
            >
              <Moon className="h-3.5 w-3.5 text-emerald-400" />
              <span>Suspend Inactive</span>
            </button>

            <button
              type="button"
              onClick={onOpenGroupManager}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/45 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-emerald-500/15"
            >
              <FolderKanban className="h-3.5 w-3.5 text-lime-400" />
              <span>Groups</span>
            </button>

            <button
              type="button"
              onClick={() => setConfirmCloseAll((v) => !v)}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/25 bg-black/45 px-3 py-2 text-xs font-medium text-red-200 transition-colors hover:bg-red-500/15"
            >
              <Trash2 className="h-3.5 w-3.5 text-red-400" />
              <span>Close All</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onNewTab(
                  filterScope === 'private',
                  filterScope !== 'all' && filterScope !== 'private' ? filterScope : null
                )
              }
              className="nx-glow-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>New Tab</span>
            </button>
          </div>
        </div>

        {/* Inline Close All Confirmation Bar */}
        {confirmCloseAll && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-950/35 px-4 py-3 text-xs text-red-100">
            <span>
              Close all {filterScope === 'private' ? `${privateCount} private` : `${standardCount} standard`} tabs? Standard tabs are moved to Recently Closed.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmCloseAll(false)}
                className="rounded-xl border border-white/15 px-3 py-1.5 font-medium text-zinc-200 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onCloseAllTabs(filterScope === 'private' ? 'private' : 'all');
                  setConfirmCloseAll(false);
                }}
                className="rounded-xl bg-red-500 px-3.5 py-1.5 font-semibold text-white hover:bg-red-400"
              >
                Confirm Close All
              </button>
            </div>
          </div>
        )}

        {/* Scope Filters + Live Tab Search */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterScope('all')}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                filterScope === 'all'
                  ? 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.25)]'
                  : 'border border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              All Tabs ({standardCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterScope('private')}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                filterScope === 'private'
                  ? 'border border-zinc-400/50 bg-zinc-200/15 text-zinc-100'
                  : 'border border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span>Private ({privateCount})</span>
            </button>
            {tabGroups.map((group) => {
              const count = tabs.filter((t) => !t.isPrivate && t.groupId === group.id).length;
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setFilterScope(group.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
                    filterScope === group.id
                      ? 'border border-lime-400/45 bg-lime-500/15 text-lime-200'
                      : 'border border-white/10 bg-black/40 text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {group.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-black/55 px-3 py-2 sm:w-64">
            <Search className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <input
              type="text"
              value={tabSearch}
              onChange={(e) => setTabSearch(e.target.value)}
              placeholder="Search open tabs..."
              aria-label="Search open tabs"
              className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
            />
            {tabSearch && (
              <button
                type="button"
                onClick={() => setTabSearch('')}
                aria-label="Clear tab search"
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Swipeable 3D Holographic Tab Deck */}
        {filteredTabs.length === 0 ? (
          <div className="nx-holo-card mt-8 flex flex-col items-center justify-center rounded-3xl p-12 text-center">
            <Layers className="h-10 w-10 text-emerald-400/70" />
            <p className="mt-3 font-display text-base font-semibold text-zinc-100">
              {tabSearch ? 'No tabs match your search' : 'No tabs in this workspace'}
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              {tabSearch
                ? 'Try a different keyword or clear the search box.'
                : `Open a new ${filterScope === 'private' ? 'private ' : ''}tab to start browsing live sites.`}
            </p>
            {!tabSearch && (
              <button
                type="button"
                onClick={() =>
                  onNewTab(
                    filterScope === 'private',
                    filterScope !== 'all' && filterScope !== 'private' ? filterScope : null
                  )
                }
                className="nx-glow-btn mt-5 rounded-xl px-5 py-2.5 text-sm font-bold"
              >
                + New Tab
              </button>
            )}
          </div>
        ) : (
          <div
            className={`nx-tab-perspective mt-6 grid gap-5 ${
              viewMode === '3d'
                ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            <AnimatePresence>
              {filteredTabs.map((tab, idx) => {
                const isActive = tab.id === activeTabId;
                const isSplit = tab.id === splitTabId;
                const tiltAngle =
                  viewMode === '3d' && tab3DTransitions && intensity !== 'off'
                    ? idx % 3 === 0
                      ? 4.5
                      : idx % 3 === 2
                        ? -4.5
                        : 0
                    : 0;

                return (
                  <motion.div
                    key={tab.id}
                    layout={intensity !== 'off'}
                    drag="x"
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.42}
                    onDragEnd={(_, info) => {
                      if (Math.abs(info.offset.x) > 115) {
                        onCloseTab(tab.id);
                      }
                    }}
                    initial={intensity === 'off' ? false : { opacity: 0, y: 20, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={intensity === 'off' ? undefined : { opacity: 0, x: 140, scale: 0.9 }}
                    transition={{ duration: 0.22 }}
                    style={{
                      rotateY: viewMode === '3d' && tab3DTransitions ? tiltAngle : 0,
                      transformStyle: 'preserve-3d',
                    }}
                    className={`group relative flex flex-col overflow-hidden rounded-3xl ${
                      tab.isPrivate
                        ? 'border border-zinc-600/50 bg-gradient-to-b from-zinc-900/95 to-black shadow-2xl'
                        : 'nx-holo-card'
                    } ${
                      isActive
                        ? 'ring-2 ring-lime-400/70 shadow-[0_0_32px_-6px_rgba(74,222,128,0.45)]'
                        : isSplit
                          ? 'ring-2 ring-emerald-400/60'
                          : ''
                    }`}
                  >
                    {/* Card Header with Real Favicon & Duplicate / Split / Close */}
                    <div className="flex items-center justify-between gap-2 border-b border-emerald-400/15 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => onSelectTab(tab.id)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        {tab.isPrivate ? (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-zinc-600 bg-zinc-900 text-zinc-200">
                            <EyeOff className="h-3.5 w-3.5" />
                          </div>
                        ) : (
                          <SiteFavicon
                            url={tab.url || 'https://greendragon.browser'}
                            label={tab.title || 'G'}
                            size="sm"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-zinc-100">
                            {tab.title || 'GREEN DRAGON Home'}
                          </p>
                          <p className="truncate font-mono text-[10px] text-emerald-300/75">
                            {tab.url
                              ? extractHost(tab.url)
                              : tab.isPrivate
                                ? 'dragon://private'
                                : 'dragon://home'}
                          </p>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-0.5">
                        {!isActive && tab.url && (
                          <button
                            type="button"
                            onClick={() => onOpenInSplitScreen(tab.id)}
                            title="Open side-by-side in Split Screen"
                            aria-label={`Open ${tab.title} in split screen`}
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/15 hover:text-lime-300"
                          >
                            <Columns2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDuplicateTab(tab.id)}
                          title="Duplicate tab"
                          aria-label={`Duplicate tab ${tab.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300"
                        >
                          <CopyPlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onCloseTab(tab.id)}
                          aria-label={`Close tab ${tab.title}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-red-500/20 hover:text-red-300"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {/* Preview Thumbnail & Domain Snapshot */}
                    <button
                      type="button"
                      onClick={() => onSelectTab(tab.id)}
                      className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-br from-[#071811] via-[#040b08] to-black p-4 text-left"
                    >
                      {tab.extracted?.leadImage ? (
                        <div className="mb-3 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-emerald-400/20 bg-black">
                          <img
                            src={tab.extracted.leadImage}
                            alt={tab.title}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="mb-3 flex aspect-[16/7] w-full items-center justify-center rounded-2xl border border-emerald-500/15 bg-gradient-to-br from-emerald-950/40 via-black to-[#04120c]">
                          <span className="font-display text-xl font-extrabold tracking-widest text-emerald-400/30">
                            {tab.isPrivate ? 'STEALTH' : 'GREEN DRAGON'}
                          </span>
                        </div>
                      )}

                      <p className="line-clamp-2 text-xs leading-relaxed text-zinc-300">
                        {tab.extracted?.description ||
                          (tab.url
                            ? 'Live webpage active inside GREEN DRAGON engine.'
                            : 'Living Emerald Dragon Home with quick access and real-time Shield.')}
                      </p>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
                        {isActive && <span className="font-semibold text-lime-300">Active</span>}
                        {isSplit && <span className="font-semibold text-emerald-300">Split Pane</span>}
                        {tab.isPrivate && <span className="text-zinc-300">Incognito</span>}
                        {tab.isSuspended && <span className="text-amber-300">Suspended</span>}
                        {tab.isDesktopMode && <span>Desktop</span>}
                        {tab.blockedOnPage.length > 0 && (
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <Shield className="h-3 w-3" />
                            {tab.blockedOnPage.length} blocked
                          </span>
                        )}
                      </div>
                    </button>

                    {/* Group Assignment Footer */}
                    {!tab.isPrivate && tabGroups.length > 0 && (
                      <div className="flex items-center justify-between border-t border-emerald-500/12 bg-black/50 px-4 py-2">
                        <span className="text-[11px] text-zinc-500">Group</span>
                        <select
                          value={tab.groupId || ''}
                          onChange={(e) => onAssignTabGroup(tab.id, e.target.value || null)}
                          aria-label="Assign tab to group"
                          className="rounded-lg bg-transparent text-xs font-medium text-emerald-300 focus:outline-none"
                        >
                          <option value="" className="bg-[#06110c] text-zinc-200">
                            Ungrouped
                          </option>
                          {tabGroups.map((g) => (
                            <option key={g.id} value={g.id} className="bg-[#06110c] text-zinc-200">
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Prominent Holographic + New Tab Pill */}
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() =>
              onNewTab(
                filterScope === 'private',
                filterScope !== 'all' && filterScope !== 'private' ? filterScope : null
              )
            }
            className="nx-holo-pill flex w-full max-w-md items-center justify-center gap-2 rounded-full py-3 text-sm font-semibold text-emerald-200 transition-all hover:border-lime-400/60 hover:text-white active:scale-[0.99]"
          >
            <Plus className="h-4 w-4 text-lime-400" />
            <span>New {filterScope === 'private' ? 'Private ' : ''}Tab</span>
          </button>
        </div>

        {/* Recently Closed Tabs */}
        {recentlyClosed.length > 0 && (
          <section className="mt-10">
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Recently Closed Tabs
            </h2>
            <div className="nx-holo-card mt-3 divide-y divide-emerald-500/12 overflow-hidden rounded-2xl">
              {recentlyClosed.slice(0, 6).map((closed) => (
                <div
                  key={`${closed.id}-${closed.lastActiveAt}`}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <SiteFavicon url={closed.url} label={closed.title} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-200">{closed.title}</p>
                      <p className="truncate font-mono text-xs text-zinc-500">{closed.url}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreClosedTab(closed)}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
