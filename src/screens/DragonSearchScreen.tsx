import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Clock,
  Film,
  Globe,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Newspaper,
  QrCode,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { getUiCopy } from '../i18n/translations';
import type {
  GoogleSearchStatus,
  LanguageCode,
  SafeSearchMode,
  SearchCategory,
  SearchHistoryItem,
} from '../types/browser';
import { GOOGLE_CSE_ID, loadGoogleCseScript } from '../utils/googleCse';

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

let cseMountCounter = 0;

function buildCategoryQuery(baseQuery: string, cat: SearchCategory): string {
  const cleaned = baseQuery.trim();
  if (!cleaned) return '';
  if (cat === 'videos' && !/\bvideo(s)?\b/i.test(cleaned)) {
    return `${cleaned} video`;
  }
  if (cat === 'news' && !/\bnews\b/i.test(cleaned)) {
    return `${cleaned} news`;
  }
  return cleaned;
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
  onOpenQrScanner,
}: DragonSearchScreenProps) {
  const copy = getUiCopy(language);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery.trim());
  const [category, setCategory] = useState<SearchCategory>(initialCategory);
  const [execTick, setExecTick] = useState(0);

  const [cseLoading, setCseLoading] = useState(false);
  const [scriptError, setScriptError] = useState<string | null>(null);

  // Local search history dropdown
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const searchFormRef = useRef<HTMLFormElement | null>(null);
  const scrollTopRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  // Google Programmable Search SPA host refs
  const cseHostRef = useRef<HTMLDivElement | null>(null);
  const activeGnameRef = useRef<string | null>(null);
  const renderedConfigKeyRef = useRef<string | null>(null);

  // Sync incoming query/category/nonce from top address bar or home search bar
  useEffect(() => {
    const trimmed = initialQuery.trim();
    setInputValue(trimmed);
    setActiveQuery(trimmed);
    setCategory(initialCategory);
    if (trimmed) {
      setExecTick((t) => t + 1);
    }
  }, [initialQuery, initialCategory, searchNonce]);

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

  // Clean up CSE mount references on unmount so re-entering Search always creates a fresh element
  useEffect(() => {
    return () => {
      activeGnameRef.current = null;
      renderedConfigKeyRef.current = null;
      if (cseHostRef.current) {
        cseHostRef.current.innerHTML = '';
      }
    };
  }, []);

  // Render & execute Google Programmable Search safely across SPA re-renders and repeated searches
  const runGoogleCseSearch = useCallback(
    async (queryToRun: string, cat: SearchCategory, safe: SafeSearchMode) => {
      const cleaned = queryToRun.trim();
      if (!cleaned) {
        setCseLoading(false);
        setScriptError(null);
        return;
      }

      setCseLoading(true);
      setScriptError(null);

      try {
        const api = await loadGoogleCseScript();
        const host = cseHostRef.current;
        if (!host) return;

        const configKey = `${cat}:${safe}`;
        let gname = activeGnameRef.current;
        let existingElement = gname ? api.getElement(gname) : null;

        // Re-render into a fresh mount div whenever component remounted or category/safeSearch changed
        if (!existingElement || renderedConfigKeyRef.current !== configKey || host.childElementCount === 0) {
          cseMountCounter += 1;
          gname = `gd-cse-results-${cseMountCounter}`;
          activeGnameRef.current = gname;
          renderedConfigKeyRef.current = configKey;

          host.innerHTML = '';
          const mountNode = document.createElement('div');
          mountNode.className = 'gcse-searchresults-only';
          mountNode.setAttribute('data-queryParameterName', 'q');
          host.appendChild(mountNode);

          api.render({
            div: mountNode,
            tag: 'searchresults-only',
            gname,
            attributes: {
              queryParameterName: 'q',
              linkTarget: '_blank',
              enableOrderBy: true,
              defaultToImageSearch: cat === 'images',
              safeSearch: safe === 'off' ? 'off' : 'active',
            },
          });

          existingElement = api.getElement(gname);
        }

        const effectiveQuery = buildCategoryQuery(cleaned, cat);
        if (existingElement && effectiveQuery) {
          existingElement.execute(effectiveQuery);
        }
      } catch (err) {
        setScriptError(
          err instanceof Error
            ? err.message
            : 'Unable to load Google Programmable Search right now.'
        );
      } finally {
        setCseLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (!activeQuery) {
      setCseLoading(false);
      setScriptError(null);
      return;
    }
    void runGoogleCseSearch(activeQuery, category, safeSearch);
  }, [activeQuery, category, safeSearch, execTick, runGoogleCseSearch]);

  // Open clicked Google CSE result links right inside GREEN DRAGON Browser tabs (with Shield active)
  const handleCseHostClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a') as HTMLAnchorElement | null;
      if (!anchor) return;

      // Only intercept actual search result links (never pagination, tabs, or sort controls)
      const isResultLink =
        anchor.classList.contains('gs-title') ||
        anchor.classList.contains('gs-image') ||
        Boolean(anchor.closest('.gs-title')) ||
        Boolean(anchor.closest('.gs-image-box'));

      if (!isResultLink) return;

      const origUrl = anchor.getAttribute('data-ctorig') || anchor.getAttribute('href') || '';
      if (!/^https?:\/\//i.test(origUrl)) return;

      // Let Google redirect links pass through only if data-ctorig wasn't provided
      try {
        const parsed = new URL(origUrl);
        if (parsed.hostname.endsWith('google.com') && parsed.pathname === '/url') {
          const unwrapped = parsed.searchParams.get('q') || parsed.searchParams.get('url');
          if (unwrapped && /^https?:\/\//i.test(unwrapped)) {
            e.preventDefault();
            onOpenResultUrl(unwrapped, { newTab: e.metaKey || e.ctrlKey });
            return;
          }
        }
      } catch {
        return;
      }

      e.preventDefault();
      onOpenResultUrl(origUrl, { newTab: e.metaKey || e.ctrlKey });
    },
    [onOpenResultUrl]
  );

  const submitQuery = (nextQuery: string, nextCategory?: SearchCategory) => {
    const cleaned = nextQuery.trim();
    if (!cleaned) return;
    const targetCategory = nextCategory ?? category;
    setInputValue(cleaned);
    setActiveQuery(cleaned);
    if (nextCategory) setCategory(nextCategory);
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

  const supportsVoice =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
    );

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
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                    }}
                    className={`relative flex h-10 items-center gap-1.5 px-3.5 text-xs font-semibold transition-colors sm:text-sm ${
                      active ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{cat.label}</span>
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
        {/* Empty Initial State: Search Overview & Recent Searches */}
        {!activeQuery && (
          <div className="mx-auto max-w-3xl space-y-6 pt-4">
            <div className="nx-holo-card rounded-3xl p-6">
              <h2 className="font-display text-lg font-bold text-zinc-50">
                GREEN DRAGON Search
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Powered by official Google Programmable Search. Enter any topic above to search the
                live web and open any result directly inside GREEN DRAGON Browser with Shield active.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Globe className="h-3.5 w-3.5" />
                  Google Programmable Search
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-zinc-500">cx: {GOOGLE_CSE_ID}</span>
              </div>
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

        {/* Active Search Results View */}
        {activeQuery && (
          <div className="space-y-4">
            {/* Compact Status Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>
                  Searching <strong className="font-semibold text-emerald-300">“{activeQuery}”</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="capitalize">{category}</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400/90">Google Programmable Search</span>
              </div>
              {cseLoading && (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Loading results...
                </span>
              )}
            </div>

            {/* Network fallback if cse.js itself couldn't be reached */}
            {scriptError && (
              <div className="nx-holo-card flex flex-col items-start justify-between gap-4 rounded-2xl border-emerald-500/30 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                  <div>
                    <p className="text-sm font-semibold text-zinc-100">
                      Could not load Google Programmable Search
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">{scriptError}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void runGoogleCseSearch(activeQuery, category, safeSearch)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            )}

            {/* Official Google Programmable Search Results Container (Dark Neon-Green Styled) */}
            <div
              ref={cseHostRef}
              onClick={handleCseHostClick}
              className="gd-cse-host min-h-[280px] w-full"
            />
          </div>
        )}
      </div>
    </div>
  );
}
