import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  Clock,
  Download,
  Film,
  Globe,
  History,
  Image as ImageIcon,
  LayoutGrid,
  Newspaper,
  Plus,
  QrCode,
  Search,
  Shield,
  ShieldCheck,
  ShieldOff,
  Trash2,
  X,
} from 'lucide-react';
import { AiCoreOrb3D } from '../animation/AiCoreOrb3D';
import { AnimatedCounter } from '../animation/AnimatedCounter';
import { GreenDragonCrest3D } from '../animation/GreenDragonCrest3D';
import { LiveDragonBackdrop } from '../animation/LiveDragonBackdrop';
import { SiteFavicon } from '../components/SiteFavicon';
import { getUiCopy } from '../i18n/translations';
import type {
  AnimationSettings,
  HistoryEntry,
  ScreenId,
  SearchCategory,
  SearchEngineConfig,
  SearchHistoryItem,
  ShortcutItem,
  ThemeSettings,
} from '../types/browser';
import { extractHost } from '../vault/storage';

interface HomeScreenProps {
  shortcuts: ShortcutItem[];
  history: HistoryEntry[];
  searchHistory: SearchHistoryItem[];
  searchEngines: SearchEngineConfig[];
  activeEngine: SearchEngineConfig;
  theme: ThemeSettings;
  animation: AnimationSettings;
  adsBlocked: number;
  trackersBlocked: number;
  shieldEnabled: boolean;
  aiEnabled: boolean;
  isPrivate: boolean;
  historyCount: number;
  bookmarkCount: number;
  downloadsCount: number;
  offlineCount: number;
  onNavigate: (rawInput: string) => void;
  onOpenSearch: (query: string, category?: SearchCategory) => void;
  onSelectEngine: (id: string) => void;
  onAddShortcut: (title: string, url: string) => void;
  onRemoveShortcut: (id: string) => void;
  onToggleShield: () => void;
  onAskAiFromHome: (question: string) => void;
  onOpenScreen: (screen: ScreenId) => void;
  onOpenQrScanner: () => void;
}

export function HomeScreen({
  shortcuts,
  history,
  searchHistory,
  searchEngines,
  activeEngine,
  theme,
  animation,
  adsBlocked,
  trackersBlocked,
  shieldEnabled,
  aiEnabled,
  isPrivate,
  historyCount,
  bookmarkCount,
  downloadsCount,
  offlineCount,
  onNavigate,
  onOpenSearch,
  onSelectEngine,
  onAddShortcut,
  onRemoveShortcut,
  onToggleShield,
  onAskAiFromHome,
  onOpenScreen,
  onOpenQrScanner,
}: HomeScreenProps) {
  const copy = getUiCopy(theme.language);
  const [query, setQuery] = useState('');
  const [aiQuestion, setAiQuestion] = useState('');
  const [addingShortcut, setAddingShortcut] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [now, setNow] = useState(() => new Date());

  // Local autocomplete dropdown state
  const [showSuggest, setShowSuggest] = useState(false);
  const searchBoxRef = useRef<HTMLFormElement | null>(null);

  // Update clock cleanly every 30s when clock widget is visible
  useEffect(() => {
    if (!theme.showClockWidget) return;
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, [theme.showClockWidget]);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const recentSites = useMemo(() => {
    const seenHosts = new Set<string>();
    const items: HistoryEntry[] = [];
    for (const entry of history) {
      const host = extractHost(entry.url);
      if (!host || seenHosts.has(host)) continue;
      seenHosts.add(host);
      items.push(entry);
      if (items.length >= 6) break;
    }
    return items;
  }, [history]);

  const matchingSearchHistory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchHistory.slice(0, 3);
    return searchHistory.filter((item) => item.query.toLowerCase().includes(q)).slice(0, 3);
  }, [query, searchHistory]);

  const matchingSites = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const seen = new Set<string>();
    const results: Array<{ title: string; url: string }> = [];
    for (const sc of shortcuts) {
      if (`${sc.title} ${sc.url}`.toLowerCase().includes(q) && !seen.has(sc.url)) {
        seen.add(sc.url);
        results.push({ title: sc.title, url: sc.url });
      }
    }
    for (const entry of history) {
      if (`${entry.title} ${entry.url}`.toLowerCase().includes(q) && !seen.has(entry.url)) {
        seen.add(entry.url);
        results.push({ title: entry.title, url: entry.url });
        if (results.length >= 4) break;
      }
    }
    return results.slice(0, 4);
  }, [query, shortcuts, history]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setShowSuggest(false);
    onNavigate(query.trim());
    setQuery('');
  };

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = aiQuestion.trim();
    if (!cleaned) {
      onOpenScreen('ai');
      return;
    }
    setAiQuestion('');
    onAskAiFromHome(cleaned);
  };

  const handleSaveShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) return;
    const formatted = /^https?:\/\//i.test(newUrl.trim())
      ? newUrl.trim()
      : `https://${newUrl.trim()}`;
    onAddShortcut(newTitle.trim(), formatted);
    setNewTitle('');
    setNewUrl('');
    setAddingShortcut(false);
  };

  const compactLayout = theme.interfaceLayout === 'compact';
  const searchShape =
    theme.searchBarStyle === 'cyber-blade'
      ? 'rounded-2xl border border-emerald-400/35 bg-[#05100b]/92 shadow-xl shadow-black/75'
      : theme.searchBarStyle === 'minimal-obsidian'
        ? 'rounded-2xl border border-zinc-700/75 bg-black/88 shadow-xl shadow-black/80'
        : 'rounded-full nx-holo-pill shadow-xl shadow-black/75';

  const formattedTime = now.toLocaleTimeString(theme.language || undefined, {
    hour: '2-digit',
    minute: '2-digit',
  });
  const formattedDate = now.toLocaleDateString(theme.language || undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="relative min-h-full w-full overflow-y-auto pb-24 lg:pb-12">
      {/* Living Signature Emerald Dragon Eye / 3D Dragon Backdrop */}
      <LiveDragonBackdrop theme={theme} animation={animation} isPrivate={isPrivate} />

      <motion.div
        initial={animation.intensity === 'off' ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
        className={`relative z-10 mx-auto flex w-full max-w-5xl flex-col px-4 sm:px-8 ${
          compactLayout ? 'pt-3 sm:pt-5' : 'pt-5 sm:pt-8'
        }`}
      >
        {/* Optional Minimal Clock & Date Strip */}
        {theme.showClockWidget && (
          <div className="mb-3 flex items-center justify-between text-xs text-zinc-300/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
            <div className="flex items-baseline gap-2.5">
              <span className="font-display text-lg font-semibold tabular-nums text-zinc-50 sm:text-xl">
                {formattedTime}
              </span>
              <span className="text-zinc-400">{formattedDate}</span>
            </div>
            <button
              type="button"
              onClick={() => onOpenSearch('')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/20 bg-black/45 px-3 py-1.5 text-xs font-medium text-emerald-200 backdrop-blur-md transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/15"
            >
              <Search className="h-3.5 w-3.5 text-emerald-400" />
              <span>GREEN DRAGON Search</span>
            </button>
          </div>
        )}

        {/* Hero GREEN DRAGON Crest & Refined Metallic Lockup */}
        <div className="flex flex-col items-center text-center">
          <GreenDragonCrest3D
            intensity={animation.intensity}
            iconStyle={theme.appIconStyle}
            isPrivate={isPrivate}
            size={compactLayout ? 'sm' : 'md'}
          />

          <h1 className="mt-2.5 flex items-baseline justify-center gap-2.5 font-display text-4xl font-extrabold tracking-tight drop-shadow-[0_6px_20px_rgba(0,0,0,0.92)] sm:text-5xl">
            <span className="nx-emerald-text">GREEN</span>
            <span className="nx-metallic-text">DRAGON</span>
          </h1>
          <p className="mt-1 font-display text-[11px] font-semibold tracking-[0.28em] text-emerald-300/90 uppercase drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] sm:text-xs">
            {isPrivate ? copy.privateMode : `GREEN DRAGON — ${copy.tagline}`}
          </p>

          {/* Hero Search Bar with Live Autocomplete Suggestions */}
          <form ref={searchBoxRef} onSubmit={handleSearch} className="relative mt-5 w-full max-w-2xl">
            <div className={`${searchShape} nx-glow-ring flex items-center gap-2.5 px-3.5 py-2`}>
              <Search className="h-4 w-4 shrink-0 text-emerald-400" />
              <input
                type="text"
                value={query}
                onFocus={() => setShowSuggest(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setShowSuggest(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setShowSuggest(false);
                }}
                placeholder={
                  activeEngine.id === 'green-dragon'
                    ? copy.searchPlaceholder
                    : `Search ${activeEngine.name} or enter website URL...`
                }
                aria-label="Home search and address bar"
                className="w-full min-w-0 bg-transparent py-1 text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none sm:text-base"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                  }}
                  aria-label="Clear search input"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onOpenQrScanner}
                aria-label="Scan or generate QR code"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300"
              >
                <QrCode className="h-4 w-4" />
              </button>
              <button
                type="submit"
                className="nx-glow-btn h-9 shrink-0 rounded-full px-5 text-xs font-semibold sm:text-sm"
              >
                {copy.searchAction}
              </button>
            </div>

            {/* Live Autocomplete & Quick Category Dropdown */}
            {showSuggest && (query.trim().length > 0 || matchingSearchHistory.length > 0) && (
              <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#050c08]/98 text-left shadow-2xl shadow-black/85 backdrop-blur-xl">
                {query.trim().length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 border-b border-emerald-500/12 px-3.5 py-2 text-[11px]">
                    <span className="text-zinc-500">Search in:</span>
                    {(
                      [
                        { id: 'web', label: 'Web', icon: Globe },
                        { id: 'images', label: 'Images', icon: ImageIcon },
                        { id: 'videos', label: 'Videos', icon: Film },
                        { id: 'news', label: 'News', icon: Newspaper },
                      ] as const
                    ).map((cat) => {
                      const CatIcon = cat.icon;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            const q = query.trim();
                            setQuery('');
                            setShowSuggest(false);
                            onOpenSearch(q, cat.id);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 font-medium text-emerald-200 hover:bg-emerald-500/20"
                        >
                          <CatIcon className="h-3 w-3" />
                          {cat.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {matchingSearchHistory.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setShowSuggest(false);
                      onOpenSearch(item.query, item.category);
                    }}
                    className="flex w-full items-center gap-2.5 border-b border-emerald-500/10 px-3.5 py-2.5 text-sm text-zinc-200 hover:bg-emerald-500/10"
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                    <span className="truncate">{item.query}</span>
                    <span className="text-[11px] text-zinc-500 capitalize">· {item.category}</span>
                  </button>
                ))}

                {matchingSites.map((site) => (
                  <button
                    key={site.url}
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setShowSuggest(false);
                      onNavigate(site.url);
                    }}
                    className="flex w-full items-center gap-2.5 border-b border-emerald-500/10 px-3.5 py-2.5 text-sm text-zinc-100 last:border-b-0 hover:bg-emerald-500/10"
                  >
                    <Globe className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                    <span className="truncate font-medium">{site.title}</span>
                    <span className="truncate font-mono text-[11px] text-zinc-500">
                      · {extractHost(site.url)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Clean Single-Line Search Engine Switcher */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
              {searchEngines.map((engine) => (
                <button
                  key={engine.id}
                  type="button"
                  onClick={() => onSelectEngine(engine.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    engine.id === activeEngine.id
                      ? 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-100'
                      : 'bg-black/50 text-zinc-300 hover:bg-emerald-500/12 hover:text-zinc-100'
                  }`}
                >
                  {engine.name}
                </button>
              ))}
            </div>
          </form>
        </div>

        {/* Quick Access & Command Deck */}
        <section className="nx-holo-card mt-6 rounded-3xl p-4 sm:p-5">
          <div className="mb-3.5 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-zinc-100 sm:text-base">
              {copy.quickAccess}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenScreen('command-center')}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>{copy.commandCenter}</span>
              </button>
              <button
                type="button"
                onClick={() => setAddingShortcut((v) => !v)}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-emerald-400/20 bg-black/45 px-3 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-400/45 hover:text-emerald-200"
              >
                {addingShortcut ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{addingShortcut ? 'Close' : 'Add'}</span>
              </button>
            </div>
          </div>

          {addingShortcut && (
            <form
              onSubmit={handleSaveShortcut}
              className="mb-4 grid grid-cols-1 gap-2.5 rounded-2xl border border-emerald-400/20 bg-black/65 p-3.5 sm:grid-cols-3"
            >
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Site name (e.g. YouTube)"
                required
                className="rounded-xl border border-emerald-500/25 bg-black/75 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
              <input
                type="text"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="URL (e.g. youtube.com)"
                required
                className="rounded-xl border border-emerald-500/25 bg-black/75 px-3.5 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
              />
              <button
                type="submit"
                className="nx-glow-btn rounded-xl px-4 py-2.5 text-sm font-semibold"
              >
                Save Shortcut
              </button>
            </form>
          )}

          {/* Row 1: Real Website Favicon Shortcut Tiles */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6">
            {shortcuts.map((sc) => (
              <div
                key={sc.id}
                className="group relative flex flex-col items-center rounded-2xl border border-emerald-500/18 bg-[#07120c]/88 p-3.5 text-center transition-all duration-150 hover:-translate-y-0.5 hover:border-emerald-400/45"
              >
                <button
                  type="button"
                  onClick={() => onNavigate(sc.url)}
                  className="flex w-full flex-col items-center"
                >
                  <SiteFavicon url={sc.url} label={sc.title} size="lg" />
                  <span className="mt-2.5 w-full truncate text-xs font-semibold text-zinc-100">
                    {sc.title}
                  </span>
                  <span className="mt-0.5 w-full truncate font-mono text-[10px] text-zinc-400">
                    {extractHost(sc.url)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveShortcut(sc.id)}
                  aria-label={`Remove ${sc.title}`}
                  className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-lg text-zinc-500 opacity-0 transition-opacity hover:bg-red-500/20 hover:text-red-300 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Row 2: Bookmarks · History · Downloads · Reading List */}
          <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onOpenScreen('bookmarks')}
              className="flex items-center gap-3 rounded-2xl border border-emerald-500/16 bg-black/50 px-3.5 py-3 text-left transition-colors hover:border-emerald-400/40 hover:bg-emerald-950/30 active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300 ring-1 ring-amber-400/25">
                <Bookmark className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100">{copy.bookmarks}</p>
                <p className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {bookmarkCount} saved
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenScreen('history')}
              className="flex items-center gap-3 rounded-2xl border border-emerald-500/16 bg-black/50 px-3.5 py-3 text-left transition-colors hover:border-emerald-400/40 hover:bg-emerald-950/30 active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300 ring-1 ring-cyan-400/25">
                <Clock className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100">{copy.history}</p>
                <p className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {historyCount} visits
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenScreen('downloads')}
              className="flex items-center gap-3 rounded-2xl border border-emerald-500/16 bg-black/50 px-3.5 py-3 text-left transition-colors hover:border-emerald-400/40 hover:bg-emerald-950/30 active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-lime-400/10 text-lime-300 ring-1 ring-lime-400/25">
                <Download className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-100">{copy.downloads}</p>
                <p className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {downloadsCount} files
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onOpenScreen('productivity')}
              className="flex items-center gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/8 px-3.5 py-3 text-left transition-colors hover:border-emerald-400/45 hover:bg-emerald-500/15 active:scale-[0.99]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/12 text-emerald-300 ring-1 ring-emerald-400/30">
                <LayoutGrid className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-emerald-200">{copy.readingAndNotes}</p>
                <p className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {offlineCount} offline
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Recently Visited Websites Strip (Real Browsing History) */}
        {theme.showRecentSites && recentSites.length > 0 && !isPrivate && (
          <section className="nx-holo-card mt-4 rounded-3xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-zinc-100">
                <History className="h-4 w-4 text-emerald-400" />
                <span>{copy.recentlyVisited}</span>
              </h2>
              <button
                type="button"
                onClick={() => onOpenScreen('history')}
                className="text-xs font-medium text-emerald-300 hover:underline"
              >
                View All
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {recentSites.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onNavigate(entry.url)}
                  className="flex items-center gap-3 rounded-2xl border border-emerald-500/14 bg-black/45 px-3 py-2.5 text-left transition-colors hover:border-emerald-400/40 hover:bg-emerald-950/25"
                >
                  <SiteFavicon url={entry.url} label={entry.title} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-zinc-100">{entry.title}</p>
                    <p className="truncate font-mono text-[10px] text-zinc-400">
                      {extractHost(entry.url)}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Live GREEN DRAGON Shield & Inline GREEN DRAGON AI Cards */}
        {theme.showHomeWidgets && (
          <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Card 1: Live GREEN DRAGON Shield Card */}
            <div className="nx-holo-card relative overflow-hidden rounded-3xl p-5">
              <div className="relative z-10 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => onOpenScreen('shield')}
                  className="flex min-w-0 flex-1 items-center gap-4 text-left"
                >
                  <div
                    className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl border transition-colors ${
                      shieldEnabled
                        ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                        : 'border-zinc-700 bg-zinc-900 text-zinc-500'
                    }`}
                  >
                    {shieldEnabled ? (
                      <ShieldCheck className="h-6 w-6" />
                    ) : (
                      <ShieldOff className="h-6 w-6" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-base font-bold text-zinc-50">
                        GREEN DRAGON Shield
                      </h3>
                      <span className="text-xs font-medium text-emerald-300">
                        · {shieldEnabled ? 'Active' : 'Paused'}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-300">
                      <span>
                        Ads Blocked:{' '}
                        <AnimatedCounter
                          value={adsBlocked}
                          className="font-semibold text-emerald-300"
                        />
                      </span>
                      <span aria-hidden="true" className="text-zinc-600">
                        ·
                      </span>
                      <span>
                        Trackers Blocked:{' '}
                        <AnimatedCounter
                          value={trackersBlocked}
                          className="font-semibold text-emerald-300"
                        />
                      </span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="switch"
                  aria-checked={shieldEnabled}
                  aria-label="Toggle Green Dragon Shield protection"
                  onClick={onToggleShield}
                  className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors ${
                    shieldEnabled
                      ? 'border-emerald-300/50 bg-emerald-500'
                      : 'border-zinc-700 bg-zinc-800'
                  }`}
                >
                  <span
                    className={`block h-6 w-6 rounded-full bg-white shadow-sm transition-transform ${
                      shieldEnabled ? 'translate-x-7' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Card 2: Inline GREEN DRAGON AI Card */}
            <div className="nx-holo-card relative overflow-hidden rounded-3xl p-5">
              <div className="relative z-10 flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onOpenScreen(aiEnabled ? 'ai' : 'privacy-settings')}
                  aria-label="Open GREEN DRAGON AI Assistant"
                  className="shrink-0"
                >
                  <AiCoreOrb3D size="md" disabled={!aiEnabled} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenScreen(aiEnabled ? 'ai' : 'privacy-settings')}
                      className="font-display text-base font-bold text-zinc-50 hover:text-emerald-300"
                    >
                      GREEN DRAGON AI
                    </button>
                    <span className="text-[11px] text-zinc-400">
                      {aiEnabled ? 'Research & Tabs' : 'Disabled'}
                    </span>
                  </div>

                  {aiEnabled ? (
                    <form onSubmit={handleAiSubmit} className="mt-2.5 flex items-center gap-2">
                      <input
                        type="text"
                        value={aiQuestion}
                        onChange={(e) => setAiQuestion(e.target.value)}
                        placeholder="Ask Green Dragon AI anything..."
                        aria-label="Ask GREEN DRAGON AI Assistant"
                        className="w-full min-w-0 rounded-full border border-emerald-500/25 bg-black/65 px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-400 focus:border-emerald-400 focus:outline-none sm:text-sm"
                      />
                      <button
                        type="submit"
                        aria-label="Send question to GREEN DRAGON AI"
                        className="nx-glow-btn flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenScreen('privacy-settings')}
                      className="mt-2 text-xs font-medium text-emerald-300 hover:underline"
                    >
                      Re-enable optional GREEN DRAGON AI in Privacy Settings
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Quiet Dragon Navigation Footer Row */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-xs text-zinc-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          <button
            type="button"
            onClick={() => onOpenScreen('command-center')}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-emerald-300"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-emerald-400" />
            <span>{copy.commandCenter}</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenScreen('shield')}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-emerald-300"
          >
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            <span>Dragon Shield</span>
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenScreen('theme-studio')}
            className="transition-colors hover:text-emerald-300"
          >
            Theme Studio
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onOpenScreen('about')}
            className="transition-colors hover:text-emerald-300"
          >
            Android Studio Export
          </button>
        </div>
      </motion.div>
    </div>
  );
}
