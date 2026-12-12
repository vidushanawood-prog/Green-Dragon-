import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Columns2,
  ExternalLink,
  Film,
  Globe,
  Image as ImageIcon,
  Mic,
  MicOff,
  Newspaper,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SiteFavicon } from '../components/SiteFavicon';
import { getUiCopy } from '../i18n/translations';
import type {
  GoogleSearchStatus,
  LanguageCode,
  SafeSearchMode,
  SearchCategory,
  SearchHistoryItem,
} from '../types/browser';

interface DragonSearchResult {
  id: string;
  title: string;
  url: string;
  displayUrl: string;
  snippet: string;
  source: string;
  publishedAt?: string;
  thumbnailUrl?: string;
  width?: number;
  height?: number;
  contextUrl?: string;
  license?: string;
}

interface InstantAnswerCard {
  heading: string;
  summary: string;
  source: string;
  url: string;
  imageUrl?: string;
}

interface DragonSearchResponse {
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  hasMore: boolean;
  providers: string[];
  aiOverview: string | null;
  instantAnswer?: InstantAnswerCard | null;
  results: DragonSearchResult[];
  notice: string | null;
}

interface DragonSearchScreenProps {
  initialQuery: string;
  initialCategory?: SearchCategory;
  searchNonce?: number;
  safeSearch: SafeSearchMode;
  searchHistory: SearchHistoryItem[];
  providerStatus?: GoogleSearchStatus | null;
  language: LanguageCode;
  isPrivate: boolean;
  onChangeSafeSearch: (mode: SafeSearchMode) => void;
  onRecordSearch: (query: string, category: SearchCategory) => void;
  onDeleteSearchHistory: (id: string) => void;
  onClearSearchHistory: () => void;
  onOpenResultUrl: (url: string, options?: { newTab?: boolean; splitScreen?: boolean }) => void;
  onBookmarkResult: (title: string, url: string) => void;
  onOpenQrScanner: () => void;
}

const CATEGORIES: Array<{ id: SearchCategory; label: string; icon: typeof Globe }> = [
  { id: 'web', label: 'Web', icon: Globe },
  { id: 'images', label: 'Images', icon: ImageIcon },
  { id: 'videos', label: 'Videos', icon: Film },
  { id: 'news', label: 'News', icon: Newspaper },
];

const SAFE_MODES: Array<{ id: SafeSearchMode; label: string }> = [
  { id: 'moderate', label: 'Moderate' },
  { id: 'strict', label: 'Strict' },
  { id: 'off', label: 'Off' },
];

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

function formatDateShort(iso?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function buildGoogleSearchFallbackUrl(
  query: string,
  category: SearchCategory,
  safe: SafeSearchMode
): string {
  const params = new URLSearchParams({ q: query });
  if (safe === 'strict') params.set('safe', 'active');
  if (category === 'images') params.set('udm', '2');
  if (category === 'videos') params.set('tbm', 'vid');
  if (category === 'news') params.set('tbm', 'nws');
  return `https://www.google.com/search?${params.toString()}`;
}

export function DragonSearchScreen({
  initialQuery,
  initialCategory = 'web',
  searchNonce = 0,
  safeSearch,
  searchHistory,
  language,
  isPrivate,
  onChangeSafeSearch,
  onRecordSearch,
  onDeleteSearchHistory,
  onClearSearchHistory,
  onOpenResultUrl,
  onBookmarkResult,
  onOpenQrScanner,
}: DragonSearchScreenProps) {
  const copy = getUiCopy(language);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery.trim());
  const [category, setCategory] = useState<SearchCategory>(initialCategory);
  const [page, setPage] = useState(1);
  const [execTick, setExecTick] = useState(0);

  const [data, setData] = useState<DragonSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const [bookmarkedUrls, setBookmarkedUrls] = useState<Record<string, boolean>>({});

  // Local search history dropdown
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const searchFormRef = useRef<HTMLFormElement | null>(null);
  const scrollTopRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Sync incoming query/category/nonce from top address bar or home search bar
  useEffect(() => {
    const trimmed = initialQuery.trim();
    setInputValue(trimmed);
    setActiveQuery(trimmed);
    setCategory(initialCategory);
    setPage(1);
    if (trimmed) {
      setExecTick((t) => t + 1);
    }
  }, [initialQuery, initialCategory, searchNonce]);

  // Close history dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchFormRef.current && !searchFormRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Fetch free keyless search results via GREEN DRAGON backend
  const executeSearch = useCallback(
    async (
      queryToRun: string,
      cat: SearchCategory,
      safe: SafeSearchMode,
      pageNum: number,
      signal?: AbortSignal
    ) => {
      const cleaned = queryToRun.trim();
      if (!cleaned) {
        setData(null);
        setNetworkError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setNetworkError(null);
      try {
        const params = new URLSearchParams({
          q: cleaned,
          category: cat,
          safe,
          page: String(pageNum),
        });
        const resp = await fetch(`/api/search?${params.toString()}`, { signal });
        if (!resp.ok) {
          throw new Error('Could not load search results right now. Please try again.');
        }
        const payload = (await resp.json()) as DragonSearchResponse;
        setData(payload);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setData(null);
        setNetworkError(
          err instanceof Error
            ? err.message
            : 'Unable to reach GREEN DRAGON Search right now. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!activeQuery) {
      setData(null);
      setNetworkError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void executeSearch(activeQuery, category, safeSearch, page, controller.signal);
    return () => controller.abort();
  }, [activeQuery, category, safeSearch, page, execTick, executeSearch]);

  const submitQuery = (nextQuery: string, nextCategory?: SearchCategory) => {
    const cleaned = nextQuery.trim();
    if (!cleaned) return;
    const targetCategory = nextCategory ?? category;
    setInputValue(cleaned);
    setActiveQuery(cleaned);
    if (nextCategory) setCategory(nextCategory);
    setPage(1);
    setExecTick((t) => t + 1);
    setShowSuggestions(false);
    if (!isPrivate) {
      onRecordSearch(cleaned, targetCategory);
    }
    scrollTopRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitQuery(inputValue);
  };

  const toggleVoiceSearch = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = language === 'en' ? 'en-US' : language;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const spoken = event.results?.[0]?.[0]?.transcript?.trim();
      if (spoken) {
        submitQuery(spoken);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const matchingHistory = useMemo(() => {
    const needle = inputValue.trim().toLowerCase();
    if (!needle) return searchHistory.slice(0, 6);
    return searchHistory
      .filter((item) => item.query.toLowerCase().includes(needle))
      .slice(0, 6);
  }, [inputValue, searchHistory]);

  const handleBookmark = (item: DragonSearchResult) => {
    onBookmarkResult(item.title, item.url);
    setBookmarkedUrls((prev) => ({ ...prev, [item.url]: true }));
  };

  const handlePageChange = (nextPage: number) => {
    if (nextPage < 1 || nextPage > 5) return;
    setPage(nextPage);
    scrollTopRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const supportsVoice =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

  const googleFallbackUrl = activeQuery
    ? buildGoogleSearchFallbackUrl(activeQuery, category, safeSearch)
    : 'https://www.google.com';

  return (
    <div
      ref={scrollTopRef}
      className="relative flex h-full w-full flex-col overflow-y-auto bg-[#030705] pb-24 text-zinc-100 lg:pb-10"
    >
      {/* Clean Sticky Search Header */}
      <div className="sticky top-0 z-20 border-b border-[#22c55e]/20 bg-[#040907]/95 backdrop-blur-xl">
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-2 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Compact Brand Mark */}
            <div className="flex items-center justify-between sm:justify-start sm:gap-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#22c55e]/35 bg-[#22c55e]/12">
                  <Search className="h-4 w-4 text-[#00ff66]" />
                </div>
                <div className="leading-none">
                  <span className="font-display text-sm font-bold tracking-tight text-zinc-50">
                    GREEN DRAGON
                  </span>
                  <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.2em] text-[#22c55e] uppercase">
                    Search
                  </span>
                </div>
              </div>
              {isPrivate && (
                <span className="text-[11px] font-medium text-emerald-300 sm:hidden">
                  Private
                </span>
              )}
            </div>

            {/* Search Input with Local History Suggestions */}
            <form ref={searchFormRef} onSubmit={handleFormSubmit} className="relative flex-1">
              <div className="nx-holo-pill nx-glow-ring flex items-center gap-2 rounded-full px-3.5 py-1.5">
                <Search className="h-4 w-4 shrink-0 text-[#22c55e]" />
                <input
                  type="text"
                  value={inputValue}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    setShowSuggestions(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setShowSuggestions(false);
                  }}
                  placeholder={copy.searchPlaceholder}
                  aria-label="GREEN DRAGON Search query"
                  className="w-full min-w-0 bg-transparent py-1.5 text-sm text-zinc-100 placeholder:text-zinc-400 focus:outline-none sm:text-base"
                />
                {inputValue && (
                  <button
                    type="button"
                    onClick={() => setInputValue('')}
                    aria-label="Clear query"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                {supportsVoice && (
                  <button
                    type="button"
                    onClick={toggleVoiceSearch}
                    aria-label={isListening ? 'Stop voice search' : 'Voice search'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                      isListening
                        ? 'bg-emerald-500/25 text-lime-300'
                        : 'text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-300'
                    }`}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenQrScanner}
                  aria-label="Open QR scanner"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-300"
                >
                  <QrCode className="h-4 w-4" />
                </button>
                <button
                  type="submit"
                  className="nx-glow-btn h-9 shrink-0 rounded-full px-4 text-xs font-semibold sm:px-5 sm:text-sm"
                >
                  {copy.searchAction}
                </button>
              </div>

              {/* Recent Search History Dropdown */}
              {showSuggestions && matchingHistory.length > 0 && (
                <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[#22c55e]/25 bg-[#07110a]/98 shadow-2xl shadow-black/80 backdrop-blur-xl">
                  {matchingHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 border-b border-[#22c55e]/10 px-3.5 py-2.5 last:border-b-0 hover:bg-[#22c55e]/10"
                    >
                      <button
                        type="button"
                        onClick={() => submitQuery(item.query, item.category)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left text-sm text-zinc-200"
                      >
                        <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        <span className="truncate">{item.query}</span>
                        <span className="text-[11px] text-zinc-500 capitalize">
                          · {item.category}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSearchHistory(item.id)}
                        aria-label={`Remove ${item.query} from search history`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </form>
          </div>

          {/* Category Tabs & Safe Search Selector */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setPage(1);
                    }}
                    className={`relative flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold transition-colors sm:text-sm ${
                      active ? 'text-[#00ff66]' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{cat.label}</span>
                    {active && (
                      <span className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-[#00ff66]" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Safe Search Segmented Control */}
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden items-center gap-1 text-zinc-400 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-[#22c55e]" />
                Safe Search
              </span>
              <div className="flex items-center rounded-xl border border-[#22c55e]/25 bg-[#07110a] p-0.5">
                {SAFE_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      onChangeSafeSearch(mode.id);
                      setPage(1);
                    }}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      safeSearch === mode.id
                        ? 'bg-[#22c55e]/25 text-[#00ff66]'
                        : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Search Content */}
      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 sm:px-6">
        {/* Empty Initial State */}
        {!activeQuery && !loading && (
          <div className="mx-auto max-w-3xl space-y-6 pt-4">
            <div className="rounded-3xl border border-[#22c55e]/25 bg-[#07110a] p-6 shadow-xl shadow-black/60">
              <div className="flex items-center gap-2.5">
                <Globe className="h-4 w-4 text-[#00ff66]" />
                <h2 className="font-display text-lg font-bold text-zinc-50">
                  GREEN DRAGON Web Search
                </h2>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                Fast, unlimited real-time search powered by Wikipedia, DuckDuckGo Instant Answer,
                and Wikimedia Commons—no API keys or quota limits. Every link opens directly inside
                GREEN DRAGON Browser with Shield active.
              </p>
            </div>

            {searchHistory.length > 0 && (
              <section className="rounded-3xl border border-[#22c55e]/20 bg-[#07110a] p-5 shadow-xl shadow-black/60">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-zinc-100">
                    Recent Searches
                  </h3>
                  <button
                    type="button"
                    onClick={onClearSearchHistory}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-400 hover:bg-red-500/15 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All
                  </button>
                </div>
                <div className="divide-y divide-[#22c55e]/10">
                  {searchHistory.slice(0, 10).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => submitQuery(entry.query, entry.category)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left hover:text-[#00ff66]"
                      >
                        <Clock className="h-4 w-4 shrink-0 text-zinc-500" />
                        <span className="truncate text-sm text-zinc-100">{entry.query}</span>
                        <span className="shrink-0 text-xs text-zinc-500 capitalize">
                          · {entry.category}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSearchHistory(entry.id)}
                        aria-label={`Delete search ${entry.query}`}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* Loading Skeletons */}
        {loading && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#22c55e]">
              <Search className="h-3.5 w-3.5 animate-pulse text-[#00ff66]" />
              <span>Searching for “{activeQuery}”...</span>
            </div>
            {category === 'images' ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[4/3] animate-pulse rounded-2xl border border-[#22c55e]/18 bg-[#07110a]"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-[#22c55e]/18 bg-[#07110a] p-4"
                  >
                    <div className="h-3 w-48 animate-pulse rounded bg-[#22c55e]/20" />
                    <div className="mt-2.5 h-5 w-3/4 animate-pulse rounded bg-zinc-800/80" />
                    <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-zinc-900" />
                    <div className="mt-1.5 h-3.5 w-2/3 animate-pulse rounded bg-zinc-900" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Simple Network Retry Banner (Only if offline/network error) */}
        {!loading && networkError && (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#22c55e]/30 bg-[#07110a] p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <p className="text-sm font-semibold text-zinc-100">Connection interrupted</p>
                <p className="mt-0.5 text-xs text-zinc-400">{networkError}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void executeSearch(activeQuery, category, safeSearch, page)}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#22c55e]/40 bg-[#22c55e]/15 px-4 text-xs font-semibold text-[#00ff66] hover:bg-[#22c55e]/25"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
              <a
                href={googleFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#22c55e]/25 bg-black/50 px-4 text-xs font-semibold text-zinc-200 hover:border-[#00ff66] hover:text-[#00ff66]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Google Search
              </a>
            </div>
          </div>
        )}

        {/* Live Search Results */}
        {!loading && !networkError && data && (
          <div className="space-y-5">
            {/* Clean Attribution Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  <strong className="font-semibold text-zinc-100">{data.results.length}</strong>{' '}
                  results for{' '}
                  <strong className="font-semibold text-[#00ff66]">“{data.query}”</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Page {data.page}</span>
                {data.providers.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#22c55e]">{data.providers.join(' · ')}</span>
                  </>
                )}
              </div>
            </div>

            {/* Instant Summary Card (DuckDuckGo Instant Answer) */}
            {(data.instantAnswer || data.aiOverview) && (
              <section className="rounded-2xl border border-[#22c55e]/30 bg-[#07110a] p-4 shadow-lg shadow-black/60 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#00ff66]" />
                    <h2 className="font-display text-sm font-semibold text-[#00ff66]">
                      {data.instantAnswer?.heading || 'Instant Summary'}
                    </h2>
                    <span className="text-[11px] text-zinc-400">
                      · {data.instantAnswer?.source || 'Instant Answer'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverviewExpanded((v) => !v)}
                    aria-label={overviewExpanded ? 'Collapse summary' : 'Expand summary'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-[#22c55e]/15 hover:text-zinc-100"
                  >
                    {overviewExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {overviewExpanded && (
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
                    {data.instantAnswer?.imageUrl && (
                      <img
                        src={data.instantAnswer.imageUrl}
                        alt={data.instantAnswer.heading}
                        loading="lazy"
                        className="h-20 w-20 shrink-0 rounded-xl border border-[#22c55e]/25 bg-black object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm leading-relaxed text-zinc-200">
                        {data.instantAnswer?.summary || data.aiOverview}
                      </p>
                      {data.instantAnswer?.url && (
                        <button
                          type="button"
                          onClick={() => onOpenResultUrl(data.instantAnswer!.url)}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#22c55e] hover:text-[#00ff66] hover:underline"
                        >
                          <span>Read full entry on {data.instantAnswer.source}</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Optional Empty / SafeSearch Notice */}
            {data.notice && (
              <div className="rounded-2xl border border-[#22c55e]/25 bg-[#07110a] px-4 py-3 text-xs leading-relaxed text-zinc-300">
                {data.notice}
              </div>
            )}

            {/* Image Grid Layout (Wikimedia Commons API) */}
            {category === 'images' && data.results.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {data.results.map((item) => (
                  <article
                    key={item.id}
                    className="group overflow-hidden rounded-2xl border border-[#22c55e]/20 bg-[#07110a] transition-all duration-150 hover:border-[#00ff66]/55"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenResultUrl(item.contextUrl || item.url)}
                      className="block w-full text-left"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black">
                        {item.thumbnailUrl ? (
                          <img
                            src={item.thumbnailUrl}
                            alt={item.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-zinc-600">
                            <ImageIcon className="h-7 w-7" />
                          </div>
                        )}
                      </div>
                      <div className="p-3">
                        <p className="line-clamp-2 text-xs font-semibold text-zinc-100 group-hover:text-[#00ff66]">
                          {item.title}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-zinc-400">
                          {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                          {item.license || item.source}
                        </p>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {/* Web, Videos & News Clickable Result Cards */}
            {category !== 'images' && data.results.length > 0 && (
              <div className="space-y-3">
                {data.results.map((item) => {
                  const dateLabel = formatDateShort(item.publishedAt);
                  const isBookmarked = Boolean(bookmarkedUrls[item.url]);
                  return (
                    <article
                      key={item.id}
                      className="group rounded-2xl border border-[#22c55e]/20 bg-[#07110a] p-4 transition-all duration-150 hover:border-[#00ff66]/55 hover:bg-[#0a1910] sm:p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 gap-3.5">
                          {item.thumbnailUrl && (
                            <button
                              type="button"
                              onClick={() => onOpenResultUrl(item.contextUrl || item.url)}
                              className="relative hidden aspect-video w-32 shrink-0 overflow-hidden rounded-xl border border-[#22c55e]/25 bg-black sm:block"
                            >
                              <img
                                src={item.thumbnailUrl}
                                alt={item.title}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            </button>
                          )}

                          <div className="min-w-0 flex-1">
                            {/* Site Origin URL Breadcrumb */}
                            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                              <SiteFavicon url={item.url} label={item.title} size="sm" />
                              <span className="truncate font-mono text-[11px] text-[#22c55e]">
                                {item.displayUrl}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[11px] text-zinc-400">{item.source}</span>
                              {dateLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[11px] text-zinc-500">{dateLabel}</span>
                                </>
                              )}
                            </div>

                            {/* Clickable Result Title */}
                            <button
                              type="button"
                              onClick={() => onOpenResultUrl(item.contextUrl || item.url)}
                              className="mt-1.5 block text-left font-display text-base font-semibold text-zinc-50 transition-colors group-hover:text-[#00ff66] sm:text-lg"
                            >
                              {item.title}
                            </button>

                            {/* Result Snippet */}
                            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-zinc-300">
                              {item.snippet}
                            </p>
                          </div>
                        </div>

                        {/* Quick Browser Actions */}
                        <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenResultUrl(item.contextUrl || item.url, { newTab: true })
                            }
                            title="Open in new tab"
                            aria-label={`Open ${item.title} in new tab`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-[#22c55e]/15 hover:text-[#00ff66]"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenResultUrl(item.contextUrl || item.url, { splitScreen: true })
                            }
                            title="Open in split screen"
                            aria-label={`Open ${item.title} in split screen`}
                            className="hidden h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-[#22c55e]/15 hover:text-[#00ff66] sm:flex"
                          >
                            <Columns2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBookmark(item)}
                            title={isBookmarked ? 'Bookmarked' : 'Bookmark result'}
                            aria-label={`Bookmark ${item.title}`}
                            className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                              isBookmarked
                                ? 'bg-[#22c55e]/20 text-[#00ff66]'
                                : 'text-zinc-400 hover:bg-[#22c55e]/15 hover:text-[#00ff66]'
                            }`}
                          >
                            {isBookmarked ? (
                              <BookmarkCheck className="h-4 w-4" />
                            ) : (
                              <Bookmark className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination Bar */}
            {(data.hasMore || page > 1) && (
              <nav
                aria-label="Search results pagination"
                className="flex items-center justify-center gap-2 pt-2"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#22c55e]/25 bg-[#07110a] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#00ff66]/55 disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                {[1, 2, 3, 4, 5].map((num) => {
                  const disabled = num > page && !data.hasMore;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={disabled}
                      onClick={() => handlePageChange(num)}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-xs font-semibold tabular-nums transition-colors ${
                        num === page
                          ? 'border border-[#00ff66]/65 bg-[#22c55e]/25 text-[#00ff66]'
                          : 'border border-[#22c55e]/20 bg-[#07110a] text-zinc-400 hover:text-zinc-100 disabled:opacity-30'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={!data.hasMore || page >= 5}
                  onClick={() => handlePageChange(page + 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-[#22c55e]/25 bg-[#07110a] px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#00ff66]/55 disabled:opacity-35"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}

            {/* Direct External "Open in Google Search" Fallback Card */}
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#22c55e]/25 bg-[#07110a] p-4 sm:flex-row sm:px-5">
              <div className="text-center sm:text-left">
                <p className="text-sm font-semibold text-zinc-100">
                  Want full Google Search results for “{data.query}”?
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Launch the query directly on Google Search in an external browser tab.
                </p>
              </div>
              <a
                href={googleFallbackUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[#00ff66]/50 bg-[#22c55e]/15 px-4 text-xs font-semibold text-[#00ff66] transition-all hover:bg-[#22c55e]/25 hover:shadow-[0_0_20px_-6px_rgba(0,255,102,0.5)]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Open in Google Search</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
