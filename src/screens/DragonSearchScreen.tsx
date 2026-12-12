import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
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
  channelTitle?: string;
}

interface DragonSearchResponse {
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  hasMore: boolean;
  providers: string[];
  executedQueries?: string[];
  aiOverview: string | null;
  results: DragonSearchResult[];
  notice: string | null;
  providerStatus?: GoogleSearchStatus;
}

interface StructuredSearchError {
  statusCode: number;
  error: string;
  code: string;
  providerAttempted: string;
  providerStatus?: GoogleSearchStatus;
  setupSteps?: string[];
}

interface DragonSearchScreenProps {
  initialQuery: string;
  initialCategory?: SearchCategory;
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

function getErrorHeading(code: string): string {
  switch (code) {
    case 'GOOGLE_QUOTA_EXHAUSTED':
      return 'Google Search API quota exceeded';
    case 'GOOGLE_CONFIG_REQUIRED':
      return 'Google Search provider setup required';
    case 'GOOGLE_AUTH_ERROR':
      return 'Google Search API authorization failed';
    default:
      return 'Google Search request failed';
  }
}

export function DragonSearchScreen({
  initialQuery,
  initialCategory = 'web',
  safeSearch,
  searchHistory,
  providerStatus: initialProviderStatus = null,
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

  const [data, setData] = useState<DragonSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<StructuredSearchError | null>(null);
  const [liveProviderStatus, setLiveProviderStatus] = useState<GoogleSearchStatus | null>(
    initialProviderStatus
  );
  const [overviewExpanded, setOverviewExpanded] = useState(true);
  const [bookmarkedUrls, setBookmarkedUrls] = useState<Record<string, boolean>>({});

  // Local search history dropdown
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const searchFormRef = useRef<HTMLFormElement | null>(null);
  const scrollTopRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  useEffect(() => {
    if (initialProviderStatus) {
      setLiveProviderStatus(initialProviderStatus);
    }
  }, [initialProviderStatus]);

  // Fetch /api/status if provider status wasn't already supplied
  useEffect(() => {
    if (liveProviderStatus) return;
    fetch('/api/status')
      .then((r) => r.json())
      .then((json: { searchProviders?: GoogleSearchStatus }) => {
        if (json.searchProviders) setLiveProviderStatus(json.searchProviders);
      })
      .catch(() => {});
  }, [liveProviderStatus]);

  // Sync incoming query/category from address bar or homepage
  useEffect(() => {
    const trimmed = initialQuery.trim();
    if (trimmed) {
      setInputValue(trimmed);
      setActiveQuery(trimmed);
      setPage(1);
    }
  }, [initialQuery]);

  useEffect(() => {
    setCategory(initialCategory);
    setPage(1);
  }, [initialCategory]);

  // Close history dropdown on outside pointer down
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (searchFormRef.current && !searchFormRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Execute official server-side Google Search API call (zero DuckDuckGo fallback)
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
        setSearchError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setSearchError(null);
      try {
        const params = new URLSearchParams({
          q: cleaned,
          category: cat,
          safe,
          page: String(pageNum),
        });
        const resp = await fetch(`/api/search?${params.toString()}`, { signal });
        const payload = (await resp.json().catch(() => ({}))) as Partial<DragonSearchResponse> &
          Partial<StructuredSearchError>;

        if (payload.providerStatus) {
          setLiveProviderStatus(payload.providerStatus);
        }

        if (!resp.ok) {
          setData(null);
          setSearchError({
            statusCode: resp.status,
            error: payload.error || `Google Search backend returned HTTP ${resp.status}.`,
            code: payload.code || 'GOOGLE_UPSTREAM_ERROR',
            providerAttempted: payload.providerAttempted || 'Google Search Service',
            providerStatus: payload.providerStatus,
            setupSteps: Array.isArray(payload.setupSteps) ? payload.setupSteps : undefined,
          });
          return;
        }

        setData(payload as DragonSearchResponse);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setData(null);
        setSearchError({
          statusCode: 0,
          error:
            err instanceof Error
              ? err.message
              : 'Unable to reach GREEN DRAGON Search backend right now.',
          code: 'GOOGLE_UPSTREAM_ERROR',
          providerAttempted: 'GREEN DRAGON Google Search Backend',
        });
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!activeQuery) {
      setData(null);
      setSearchError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void executeSearch(activeQuery, category, safeSearch, page, controller.signal);
    return () => controller.abort();
  }, [activeQuery, category, safeSearch, page, executeSearch]);

  const submitQuery = (nextQuery: string, nextCategory?: SearchCategory) => {
    const cleaned = nextQuery.trim();
    if (!cleaned) return;
    const targetCategory = nextCategory ?? category;
    setInputValue(cleaned);
    setActiveQuery(cleaned);
    if (nextCategory) setCategory(nextCategory);
    setPage(1);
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

  const effectiveStatus = searchError?.providerStatus || data?.providerStatus || liveProviderStatus;

  return (
    <div
      ref={scrollTopRef}
      className="relative flex h-full w-full flex-col overflow-y-auto bg-[#030705] pb-24 text-zinc-100 lg:pb-10"
    >
      {/* Clean Sticky Search Header */}
      <div className="sticky top-0 z-20 border-b border-emerald-500/15 bg-[#040907]/95 backdrop-blur-xl">
        <div className="mx-auto w-full max-w-5xl px-4 pt-4 pb-2 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Compact Brand Mark */}
            <div className="flex items-center justify-between sm:justify-start sm:gap-2.5">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/12">
                  <Search className="h-4 w-4 text-emerald-300" />
                </div>
                <div className="leading-none">
                  <span className="font-display text-sm font-bold tracking-tight text-zinc-50">
                    GREEN DRAGON
                  </span>
                  <span className="mt-0.5 block text-[10px] font-semibold tracking-[0.2em] text-emerald-400 uppercase">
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
                <Search className="h-4 w-4 shrink-0 text-emerald-400" />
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
                    onClick={() => {
                      setInputValue('');
                    }}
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
                <div className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-emerald-500/25 bg-[#060d09]/98 shadow-2xl shadow-black/80 backdrop-blur-xl">
                  {matchingHistory.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 border-b border-emerald-500/10 px-3.5 py-2.5 last:border-b-0 hover:bg-emerald-500/10"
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
                const catSupported = effectiveStatus?.categories?.[cat.id]?.supported ?? true;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setPage(1);
                    }}
                    className={`relative flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold transition-colors sm:text-sm ${
                      active
                        ? 'text-emerald-300'
                        : catSupported
                          ? 'text-zinc-400 hover:text-zinc-200'
                          : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{cat.label}</span>
                    {!catSupported && (
                      <span className="text-[10px] font-normal text-amber-300/80">(Setup)</span>
                    )}
                    {active && (
                      <span className="absolute right-2 bottom-0 left-2 h-0.5 rounded-full bg-emerald-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Safe Search Segmented Control */}
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden items-center gap-1 text-zinc-400 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Safe Search
              </span>
              <div className="flex items-center rounded-xl border border-emerald-500/20 bg-black/50 p-0.5">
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
                        ? 'bg-emerald-500/25 text-emerald-200'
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
        {/* Empty Initial State: Official Google Provider Overview & Recent Searches */}
        {!activeQuery && !loading && (
          <div className="mx-auto max-w-3xl space-y-6 pt-4">
            <div className="nx-holo-card rounded-3xl p-6">
              <h2 className="font-display text-lg font-bold text-zinc-50">
                GREEN DRAGON Search
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Powered strictly by authorized server-side Google Search APIs. Every link opens
                directly inside your active GREEN DRAGON Browser tab with Shield enabled.
              </p>

              {effectiveStatus && (
                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    {
                      name: 'Google Programmable Search',
                      ready: effectiveStatus.googleCustomSearchConfigured,
                      scope: effectiveStatus.googleCustomSearchConfigured
                        ? 'Web · Images · Videos · News'
                        : 'Add GOOGLE_CSE_API_KEY + GOOGLE_CSE_CX',
                    },
                    {
                      name: 'Google Search Grounding',
                      ready: effectiveStatus.googleSearchGroundingConfigured,
                      scope: effectiveStatus.googleSearchGroundingConfigured
                        ? 'Connected via GEMINI_API_KEY'
                        : 'Add GEMINI_API_KEY in Secrets',
                    },
                    {
                      name: 'YouTube Data API v3',
                      ready: effectiveStatus.youtubeDataApiConfigured,
                      scope: effectiveStatus.youtubeDataApiConfigured
                        ? 'Dedicated Video Search'
                        : 'Optional: GOOGLE_YOUTUBE_API_KEY',
                    },
                  ].map((provider) => (
                    <div
                      key={provider.name}
                      className="rounded-2xl border border-emerald-500/15 bg-black/45 p-3"
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-100">
                        <CheckCircle2
                          className={`h-3.5 w-3.5 shrink-0 ${
                            provider.ready ? 'text-emerald-400' : 'text-zinc-600'
                          }`}
                        />
                        <span className="truncate">{provider.name}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-400">{provider.scope}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {searchHistory.length > 0 && (
              <section className="nx-holo-card rounded-3xl p-5">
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
                <div className="divide-y divide-emerald-500/10">
                  {searchHistory.slice(0, 10).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => submitQuery(entry.query, entry.category)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left hover:text-emerald-300"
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
            <div className="h-4 w-64 animate-pulse rounded bg-emerald-950/60" />
            {category === 'images' ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="aspect-[4/3] animate-pulse rounded-2xl border border-emerald-500/15 bg-[#07110c]"
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-emerald-500/15 bg-[#07110c] p-4"
                  >
                    <div className="h-3 w-48 animate-pulse rounded bg-emerald-950/80" />
                    <div className="mt-2.5 h-5 w-3/4 animate-pulse rounded bg-zinc-800/80" />
                    <div className="mt-2 h-3.5 w-full animate-pulse rounded bg-zinc-900" />
                    <div className="mt-1.5 h-3.5 w-2/3 animate-pulse rounded bg-zinc-900" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Explicit Google Provider Error / Configuration State (No Silent Fallback) */}
        {!loading && searchError && (
          <div className="nx-holo-card space-y-5 rounded-3xl border-amber-400/30 p-5 sm:p-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-300">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-zinc-50">
                    {getErrorHeading(searchError.code)}
                  </h2>
                  <p className="mt-0.5 text-xs text-emerald-300/90">
                    Provider queried: {searchError.providerAttempted}
                    {searchError.statusCode ? ` · HTTP ${searchError.statusCode}` : ''}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">{searchError.error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void executeSearch(activeQuery, category, safeSearch, page)}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Search
              </button>
            </div>

            {searchError.setupSteps && searchError.setupSteps.length > 0 && (
              <div className="rounded-2xl border border-emerald-500/18 bg-black/50 p-4">
                <p className="text-xs font-semibold tracking-wide text-emerald-300 uppercase">
                  Server Configuration Steps (Settings &gt; Secrets)
                </p>
                <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-zinc-300">
                  {searchError.setupSteps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="font-mono font-semibold text-emerald-400">{idx + 1}.</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {effectiveStatus && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    label: 'Google Search Grounding',
                    ready: effectiveStatus.googleSearchGroundingConfigured,
                    hint: 'GEMINI_API_KEY',
                  },
                  {
                    label: 'Google Programmable Search',
                    ready: effectiveStatus.googleCustomSearchConfigured,
                    hint: 'GOOGLE_CSE_API_KEY + GOOGLE_CSE_CX',
                  },
                  {
                    label: 'YouTube Data API v3',
                    ready: effectiveStatus.youtubeDataApiConfigured,
                    hint: 'GOOGLE_YOUTUBE_API_KEY',
                  },
                ].map((svc) => (
                  <div
                    key={svc.label}
                    className="flex items-center justify-between rounded-xl border border-emerald-500/15 bg-black/40 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-zinc-100">{svc.label}</p>
                      <p className="truncate font-mono text-[10px] text-zinc-500">{svc.hint}</p>
                    </div>
                    <span
                      className={`ml-2 shrink-0 font-semibold ${
                        svc.ready ? 'text-emerald-400' : 'text-zinc-500'
                      }`}
                    >
                      {svc.ready ? 'Configured' : 'Not set'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Live Official Google Search Results */}
        {!loading && !searchError && data && (
          <div className="space-y-5">
            {/* Clean Provider Attribution Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  <strong className="font-semibold text-zinc-200">{data.results.length}</strong>{' '}
                  results for{' '}
                  <strong className="font-semibold text-emerald-300">“{data.query}”</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>Page {data.page}</span>
                {data.providers.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Provider: {data.providers.join(' · ')}</span>
                  </>
                )}
              </div>
            </div>

            {/* Optional Collapsible Grounded Summary */}
            {data.aiOverview && (
              <section className="rounded-2xl border border-emerald-500/25 bg-[#07130d]/90 p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-emerald-400" />
                    <h2 className="font-display text-sm font-semibold text-emerald-200">
                      Search Summary
                    </h2>
                    <span className="text-[11px] text-zinc-400">
                      · Grounded via Google Search
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOverviewExpanded((v) => !v)}
                    aria-label={overviewExpanded ? 'Collapse summary' : 'Expand summary'}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-emerald-500/10 hover:text-zinc-200"
                  >
                    {overviewExpanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {overviewExpanded && (
                  <>
                    <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">
                      {data.aiOverview}
                    </p>
                    {data.executedQueries && data.executedQueries.length > 0 && (
                      <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                        <span>Google queries:</span>
                        {data.executedQueries.map((eq) => (
                          <button
                            key={eq}
                            type="button"
                            onClick={() => submitQuery(eq)}
                            className="rounded-lg border border-emerald-500/20 bg-black/50 px-2 py-0.5 text-emerald-300 hover:border-emerald-400/45"
                          >
                            {eq}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* Honest Provider / Safe Search Notice */}
            {data.notice && (
              <div className="rounded-2xl border border-amber-400/25 bg-amber-500/8 px-4 py-3 text-xs leading-relaxed text-amber-200">
                {data.notice}
              </div>
            )}

            {/* Empty Results Notice */}
            {data.results.length === 0 && (
              <div className="nx-holo-card rounded-2xl p-6 text-center text-sm text-zinc-400">
                Google returned no matching {category} results for “{data.query}”. Try refining your
                search terms.
              </div>
            )}

            {/* Image Grid Layout (Google Programmable Search Images API) */}
            {category === 'images' && data.results.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {data.results.map((item) => (
                  <article
                    key={item.id}
                    className="group overflow-hidden rounded-2xl border border-emerald-500/18 bg-[#07100b] transition-colors hover:border-emerald-400/45"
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
                        <p className="line-clamp-2 text-xs font-semibold text-zinc-100 group-hover:text-emerald-300">
                          {item.title}
                        </p>
                        <p className="mt-1 truncate text-[11px] text-zinc-400">
                          {item.width && item.height ? `${item.width}×${item.height} · ` : ''}
                          {item.displayUrl}
                        </p>
                      </div>
                    </button>
                  </article>
                ))}
              </div>
            )}

            {/* Web, Videos & News Result List */}
            {category !== 'images' && data.results.length > 0 && (
              <div className="space-y-3">
                {data.results.map((item) => {
                  const dateLabel = formatDateShort(item.publishedAt);
                  const isBookmarked = Boolean(bookmarkedUrls[item.url]);
                  return (
                    <article
                      key={item.id}
                      className="group rounded-2xl border border-emerald-500/16 bg-[#060f0a]/92 p-4 transition-colors hover:border-emerald-400/40 sm:p-5"
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 flex-1 gap-3.5">
                          {item.thumbnailUrl && (category === 'videos' || category === 'news') && (
                            <button
                              type="button"
                              onClick={() => onOpenResultUrl(item.url)}
                              className="relative hidden aspect-video w-36 shrink-0 overflow-hidden rounded-xl border border-emerald-500/20 bg-black sm:block"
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
                            {/* Site Origin Breadcrumb */}
                            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                              <SiteFavicon url={item.url} label={item.title} size="sm" />
                              <span className="truncate font-mono text-[11px] text-zinc-300">
                                {item.displayUrl}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="text-[11px] text-emerald-400/90">
                                {item.channelTitle || item.source}
                              </span>
                              {dateLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[11px] text-zinc-500">{dateLabel}</span>
                                </>
                              )}
                            </div>

                            {/* Result Title */}
                            <button
                              type="button"
                              onClick={() => onOpenResultUrl(item.url)}
                              className="mt-1.5 block text-left font-display text-base font-semibold text-zinc-50 transition-colors hover:text-emerald-300 sm:text-lg"
                            >
                              {item.title}
                            </button>

                            {/* Snippet */}
                            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-zinc-300">
                              {item.snippet}
                            </p>
                          </div>
                        </div>

                        {/* Quick Browser Actions */}
                        <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                          <button
                            type="button"
                            onClick={() => onOpenResultUrl(item.url, { newTab: true })}
                            title="Open in new tab"
                            aria-label={`Open ${item.title} in new tab`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenResultUrl(item.url, { splitScreen: true })}
                            title="Open in split screen"
                            aria-label={`Open ${item.title} in split screen`}
                            className="hidden h-10 w-10 items-center justify-center rounded-xl text-zinc-400 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300 sm:flex"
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
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'text-zinc-400 hover:bg-emerald-500/15 hover:text-emerald-300'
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
                className="flex items-center justify-center gap-2 pt-4"
              >
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => handlePageChange(page - 1)}
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-400/45 disabled:opacity-35"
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
                          ? 'border border-emerald-400/50 bg-emerald-500/25 text-emerald-100'
                          : 'border border-emerald-500/15 bg-black/40 text-zinc-400 hover:text-zinc-100 disabled:opacity-30'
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
                  className="inline-flex h-10 items-center gap-1 rounded-xl border border-emerald-500/20 bg-black/50 px-3.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-400/45 disabled:opacity-35"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
