import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Clock,
  Download,
  EyeOff,
  FileText,
  Globe,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  Menu,
  Mic,
  MicOff,
  MoreHorizontal,
  MoreVertical,
  QrCode,
  RotateCw,
  Search,
  Settings,
  Shield,
  ShieldOff,
  Sparkles,
  Square,
  Star,
  X,
} from 'lucide-react';
import type {
  AppIconStyle,
  BookmarkItem,
  BrowserTab,
  HistoryEntry,
  LoadingStyle,
  ScreenId,
  SearchBarStyle,
  SearchEngineConfig,
  SearchHistoryItem,
} from '../types/browser';
import { LiquidProgressBar } from '../animation/LiquidProgressBar';
import { analyzeUrlSafety } from '../vault/storage';
import { SiteFavicon } from './SiteFavicon';

function DragonMiniEmblem({ style = 'dragon-eye' }: { style?: AppIconStyle }) {
  return (
    <svg viewBox="0 0 36 36" className="h-6 w-6" aria-hidden="true">
      {style === 'obsidian-fang' ? (
        <>
          <path d="M6 7 L16 18 L7 29 L12 18 Z" fill="#e2e8f0" />
          <path d="M30 7 L20 18 L29 29 L24 18 Z" fill="#4ade80" />
          <circle cx="18" cy="18" r="3.5" fill="#bef264" />
        </>
      ) : style === 'emerald-crest' ? (
        <>
          <path d="M18 4 L30 11 L27 25 L18 33 L9 25 L6 11 Z" fill="#052e16" stroke="#4ade80" strokeWidth="1.8" />
          <path d="M18 10 L23 18 L18 26 L13 18 Z" fill="#a3e635" />
          <path d="M18 13 L19.8 18 L18 23 L16.2 18 Z" fill="#020806" />
        </>
      ) : (
        <>
          <path d="M4 18 C10 9, 26 9, 32 18 C26 27, 10 27, 4 18 Z" fill="#052e16" stroke="#86efac" strokeWidth="1.8" />
          <ellipse cx="18" cy="18" rx="7.5" ry="6" fill="#22c55e" />
          <path d="M18 12 C20 15.5, 20 20.5, 18 24 C16 20.5, 16 15.5, 18 12 Z" fill="#020705" />
          <circle cx="14.5" cy="15.5" r="1.5" fill="#ecfdf5" />
        </>
      )}
    </svg>
  );
}

export interface DesktopNavRailProps {
  activeScreen: ScreenId;
  activeTab: BrowserTab;
  tabCount: number;
  privateTabCount: number;
  aiEnabled: boolean;
  appIconStyle: AppIconStyle;
  onOpenScreen: (screen: ScreenId) => void;
}

export function DesktopNavRail({
  activeScreen,
  activeTab,
  tabCount,
  privateTabCount,
  aiEnabled,
  appIconStyle,
  onOpenScreen,
}: DesktopNavRailProps) {
  const blockedCount = activeTab.blockedOnPage.length;
  const railItems: Array<{
    id: ScreenId;
    label: string;
    icon: typeof Home;
    count?: number;
  }> = [
    { id: activeTab.url ? 'browser' : 'home', label: 'Browse', icon: Globe },
    { id: 'home', label: 'Home', icon: Home },
    { id: 'search', label: 'GREEN DRAGON Search', icon: Search },
    { id: 'command-center', label: 'Command Center', icon: LayoutGrid },
    { id: 'tabs', label: 'Tabs', icon: Layers, count: tabCount },
    { id: 'shield', label: 'Dragon Shield', icon: Shield, count: blockedCount > 0 ? blockedCount : undefined },
    ...(aiEnabled ? [{ id: 'ai' as ScreenId, label: 'Dragon AI', icon: Sparkles }] : []),
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
    { id: 'productivity', label: 'Reading & Notes', icon: FileText },
    { id: 'history', label: 'History', icon: Clock },
    { id: 'downloads', label: 'Downloads', icon: Download },
    { id: 'private', label: 'Private', icon: EyeOff, count: privateTabCount > 0 ? privateTabCount : undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside
      aria-label="GREEN DRAGON Navigation Rail"
      className="hidden lg:flex lg:w-[76px] lg:shrink-0 lg:flex-col lg:items-center lg:justify-between lg:border-r lg:border-emerald-400/20 lg:bg-gradient-to-b lg:from-[#05120c] lg:via-[#020806] lg:to-black lg:py-3"
    >
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={() => onOpenScreen('home')}
          title="GREEN DRAGON Home"
          className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-400/55 bg-gradient-to-br from-emerald-500/25 via-[#071911] to-black shadow-[0_0_24px_rgba(16,185,129,0.42)] transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          <DragonMiniEmblem style={appIconStyle} />
        </button>

        {railItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeScreen === item.id ||
            (item.id === 'settings' &&
              [
                'search-engines',
                'permissions',
                'theme-studio',
                'animation-settings',
                'privacy-settings',
                'about',
              ].includes(activeScreen)) ||
            (item.id === 'tabs' && activeScreen === 'tab-groups');

          return (
            <button
              key={`${item.id}-${item.label}`}
              type="button"
              onClick={() => onOpenScreen(item.id)}
              title={item.label}
              aria-label={item.label}
              className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition-all duration-150 active:scale-95 ${
                isActive
                  ? 'border border-emerald-400/45 bg-emerald-500/20 text-emerald-200 shadow-[0_0_18px_rgba(16,185,129,0.3)]'
                  : 'text-zinc-400 hover:bg-emerald-500/12 hover:text-zinc-100'
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              {item.count !== undefined && (
                <span className="absolute right-0.5 top-0.5 font-mono text-[9px] font-semibold tabular-nums text-lime-300">
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onOpenScreen('about')}
        title="About GREEN DRAGON & Android Studio Export"
        className="rounded-lg border border-emerald-500/25 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-300/85 transition-colors hover:border-emerald-400/55 hover:text-emerald-200"
      >
        APK
      </button>
    </aside>
  );
}

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<SpeechRecognitionAlternative>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

export interface TopBrowserBarProps {
  activeScreen: ScreenId;
  activeTab: BrowserTab;
  shieldEnabled: boolean;
  isBookmarked: boolean;
  activeEngine: SearchEngineConfig;
  searchBarStyle: SearchBarStyle;
  loadingStyle: LoadingStyle;
  searchHistory?: SearchHistoryItem[];
  bookmarks?: BookmarkItem[];
  history?: HistoryEntry[];
  onNavigateUrl: (rawInput: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReloadOrStop: () => void;
  onToggleBookmark: () => void;
  onToggleReaderMode: () => void;
  onOpenScreen: (screen: ScreenId) => void;
  onOpenSiteInfo: () => void;
  onOpenQrScanner: () => void;
  onOpenPageMenu: () => void;
}

interface LocalAddressSuggestion {
  label: string;
  target: string;
  kind: 'search' | 'bookmark' | 'history';
}

export function TopBrowserBar({
  activeScreen,
  activeTab,
  shieldEnabled,
  isBookmarked,
  activeEngine,
  searchBarStyle,
  loadingStyle,
  searchHistory = [],
  bookmarks = [],
  history = [],
  onNavigateUrl,
  onGoBack,
  onGoForward,
  onReloadOrStop,
  onToggleBookmark,
  onToggleReaderMode,
  onOpenScreen,
  onOpenSiteInfo,
  onOpenQrScanner,
  onOpenPageMenu,
}: TopBrowserBarProps) {
  const [addressValue, setAddressValue] = useState(activeTab.url);
  const [isFocused, setIsFocused] = useState(false);
  const [suggestions, setSuggestions] = useState<LocalAddressSuggestion[]>([]);
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isFocused) {
      setAddressValue(activeTab.url);
    }
  }, [activeTab.url, activeTab.id, isFocused]);

  useEffect(() => {
    const q = addressValue.trim().toLowerCase();
    if (!isFocused || !q) {
      setSuggestions([]);
      return;
    }

    const matches: LocalAddressSuggestion[] = [];
    const seen = new Set<string>();

    for (const item of searchHistory) {
      const key = item.query.toLowerCase();
      if (key.includes(q) && !seen.has(key)) {
        seen.add(key);
        matches.push({ label: item.query, target: item.query, kind: 'search' });
        if (matches.length >= 3) break;
      }
    }

    for (const bm of bookmarks) {
      const hay = `${bm.title} ${bm.url}`.toLowerCase();
      const key = bm.url.toLowerCase();
      if (hay.includes(q) && !seen.has(key)) {
        seen.add(key);
        matches.push({ label: `${bm.title} — ${bm.url}`, target: bm.url, kind: 'bookmark' });
        if (matches.length >= 6) break;
      }
    }

    for (const h of history) {
      const hay = `${h.title} ${h.url}`.toLowerCase();
      const key = h.url.toLowerCase();
      if (hay.includes(q) && !seen.has(key)) {
        seen.add(key);
        matches.push({ label: `${h.title} — ${h.url}`, target: h.url, kind: 'history' });
        if (matches.length >= 8) break;
      }
    }

    setSuggestions(matches.slice(0, 6));
  }, [addressValue, isFocused, searchHistory, bookmarks, history]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = addressValue.trim();
    if (!cleaned) return;
    setSuggestions([]);
    setIsFocused(false);
    inputRef.current?.blur();
    onNavigateUrl(cleaned);
  };

  const toggleVoiceSearch = () => {
    setVoiceMessage(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceMessage('Voice recognition is not supported by this browser runtime.');
      window.setTimeout(() => setVoiceMessage(null), 3200);
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const spoken = event.results?.[0]?.[0]?.transcript?.trim();
        if (spoken) {
          setAddressValue(spoken);
          onNavigateUrl(spoken);
        }
      };
      recognition.onerror = () => {
        setListening(false);
        setVoiceMessage('Microphone permission denied or no speech detected.');
        window.setTimeout(() => setVoiceMessage(null), 3000);
      };
      recognition.onend = () => setListening(false);
      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.historyStack.length - 1;
  const blockedCount = activeTab.blockedOnPage.length;
  const showWebControls = Boolean(activeTab.url) && activeScreen === 'browser';
  const urlWarning = activeTab.url ? analyzeUrlSafety(activeTab.url) : null;

  const barShapeClass =
    searchBarStyle === 'cyber-blade'
      ? 'rounded-xl border border-lime-400/40 bg-[#05120c]/95 shadow-[0_0_20px_-6px_rgba(132,204,22,0.4)]'
      : searchBarStyle === 'minimal-obsidian'
        ? 'rounded-2xl border border-zinc-700/70 bg-black/90'
        : 'rounded-full nx-holo-pill';

  return (
    <header className="sticky top-0 z-30 w-full border-b border-emerald-400/20 bg-[#020806]/95">
      <div className="flex h-14 items-center gap-1.5 px-2.5 sm:gap-2.5 sm:px-4">
        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={onOpenPageMenu}
          aria-label="Open menu"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-zinc-200 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop navigation cluster */}
        <div className="hidden items-center gap-1 sm:flex">
          <button
            type="button"
            onClick={onGoBack}
            disabled={!canGoBack}
            aria-label="Back"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 transition-all hover:bg-emerald-500/12 active:scale-95 disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onGoForward}
            disabled={!canGoForward}
            aria-label="Forward"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 transition-all hover:bg-emerald-500/12 active:scale-95 disabled:opacity-30"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onReloadOrStop}
            disabled={!activeTab.url}
            aria-label={activeTab.isLoading ? 'Stop loading' : 'Reload page'}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-zinc-300 transition-all hover:bg-emerald-500/12 active:scale-95 disabled:opacity-30"
          >
            {activeTab.isLoading ? (
              <Square className="h-3.5 w-3.5 fill-current text-lime-400" />
            ) : (
              <RotateCw className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Glowing Search / Address Bar */}
        <form onSubmit={handleSubmit} className="relative flex-1">
          <div
            className={`nx-glow-ring flex h-10 items-center gap-2 px-3 transition-all duration-150 ${
              activeTab.isPrivate
                ? 'rounded-full border border-zinc-600/70 bg-zinc-950/95'
                : barShapeClass
            }`}
          >
            <button
              type="button"
              onClick={() => (activeTab.url ? onOpenSiteInfo() : onOpenScreen('search-engines'))}
              aria-label={
                activeTab.url ? 'View website security information' : 'Search engine selector'
              }
              title={activeTab.url ? 'Website Security & Info' : 'Search Engines'}
              className="flex shrink-0 items-center justify-center"
            >
              {activeTab.url ? (
                urlWarning?.level === 'high' ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-red-400" />
                ) : activeTab.isHttps ? (
                  <Lock className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Globe className="h-3.5 w-3.5 text-amber-400" />
                )
              ) : (
                <SiteFavicon url={activeEngine.homepage} label={activeEngine.name} size="sm" />
              )}
            </button>

            <input
              ref={inputRef}
              type="text"
              value={addressValue}
              onFocus={(e) => {
                setIsFocused(true);
                e.currentTarget.select();
              }}
              onBlur={() => window.setTimeout(() => setIsFocused(false), 180)}
              onChange={(e) => setAddressValue(e.target.value)}
              placeholder={
                activeTab.isPrivate
                  ? 'Private search or enter URL'
                  : `Search ${activeEngine.name} or enter URL`
              }
              aria-label="Address and search bar"
              className="w-full min-w-0 bg-transparent font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-400 focus:outline-none sm:text-[13px]"
            />

            {isFocused && addressValue ? (
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setAddressValue('')}
                aria-label="Clear address bar"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={toggleVoiceSearch}
                  aria-label="Voice search"
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition-all duration-150 ${
                    listening
                      ? 'bg-emerald-400 text-black shadow-[0_0_16px_rgba(74,222,128,0.8)]'
                      : 'text-zinc-300 hover:bg-emerald-500/15 hover:text-emerald-300'
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onOpenQrScanner}
                  aria-label="QR Scanner and Generator"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-300 transition-colors hover:bg-emerald-500/15 hover:text-emerald-300"
                >
                  <QrCode className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Local History, Bookmarks & Recent Search Suggestions */}
          {isFocused && suggestions.length > 0 && (
            <div className="nx-holo-card absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-2xl py-1.5 shadow-2xl">
              {suggestions.map((item) => (
                <button
                  key={`${item.kind}-${item.target}`}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setAddressValue(item.target);
                    setSuggestions([]);
                    setIsFocused(false);
                    onNavigateUrl(item.target);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-zinc-100 transition-colors hover:bg-emerald-500/15"
                >
                  {item.kind === 'bookmark' ? (
                    <Bookmark className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  ) : item.kind === 'history' ? (
                    <Clock className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  ) : (
                    <Search className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  )}
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}

          {voiceMessage && (
            <div className="absolute left-0 right-0 top-12 z-50 rounded-xl border border-emerald-400/35 bg-[#06160f] px-3 py-2 text-xs text-emerald-200 shadow-lg">
              {voiceMessage}
            </div>
          )}
        </form>

        {/* Right Contextual Controls */}
        <div className="flex shrink-0 items-center gap-1">
          {showWebControls && (
            <>
              <button
                type="button"
                onClick={onToggleReaderMode}
                aria-label="Toggle Reading Mode"
                title="Reading Mode"
                className={`hidden h-10 w-10 items-center justify-center rounded-xl transition-colors sm:flex ${
                  activeTab.isReaderMode
                    ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                    : 'text-zinc-400 hover:bg-emerald-500/12 hover:text-zinc-100'
                }`}
              >
                <BookOpen className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onToggleBookmark}
                aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
                title={isBookmarked ? 'Bookmarked' : 'Bookmark page'}
                className={`hidden h-10 w-10 items-center justify-center rounded-xl transition-colors md:flex ${
                  isBookmarked
                    ? 'text-lime-400'
                    : 'text-zinc-400 hover:bg-emerald-500/12 hover:text-zinc-100'
                }`}
              >
                <Star className={`h-4 w-4 ${isBookmarked ? 'fill-lime-400' : ''}`} />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => onOpenScreen('shield')}
            aria-label="Open Green Dragon Shield dashboard"
            title="GREEN DRAGON Shield"
            className="flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-zinc-200 transition-colors hover:bg-emerald-500/15"
          >
            {shieldEnabled ? (
              <Shield className="h-4 w-4 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
            ) : (
              <ShieldOff className="h-4 w-4 text-zinc-500" />
            )}
            {blockedCount > 0 && (
              <span className="font-mono text-xs font-semibold tabular-nums text-lime-300">
                {blockedCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenPageMenu}
            aria-label="Open browser menu"
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-zinc-300 transition-colors hover:bg-emerald-500/15 hover:text-zinc-100 lg:flex"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </div>
      <LiquidProgressBar
        loading={activeTab.isLoading}
        isPrivate={activeTab.isPrivate}
        styleMode={loadingStyle}
      />
    </header>
  );
}

interface MobileThumbDockProps {
  activeScreen: ScreenId;
  activeTab: BrowserTab;
  tabCount: number;
  aiEnabled: boolean;
  appIconStyle: AppIconStyle;
  onGoBack: () => void;
  onGoForward: () => void;
  onOpenScreen: (screen: ScreenId) => void;
  onOpenMenu: () => void;
}

export function MobileThumbDock({
  activeScreen,
  tabCount,
  appIconStyle,
  onOpenScreen,
  onOpenMenu,
}: MobileThumbDockProps) {
  return (
    <nav
      aria-label="Mobile Browser Navigation"
      className="fixed bottom-0 left-0 right-0 z-30 flex h-[60px] items-center justify-around border-t border-emerald-400/25 bg-gradient-to-t from-black via-[#040d09] to-[#06140e]/95 px-2 shadow-[0_-10px_30px_rgba(0,0,0,0.85)] lg:hidden"
    >
      <button
        type="button"
        onClick={() => onOpenScreen('home')}
        aria-label="Home"
        className={`flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
          activeScreen === 'home' ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-100'
        }`}
      >
        <Home className="h-[19px] w-[19px]" />
        <span className="text-[10px] font-medium">Home</span>
      </button>

      <button
        type="button"
        onClick={() => onOpenScreen('tabs')}
        aria-label={`Tabs (${tabCount})`}
        className={`relative flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
          activeScreen === 'tabs' || activeScreen === 'tab-groups'
            ? 'text-emerald-300'
            : 'text-zinc-400 hover:text-zinc-100'
        }`}
      >
        <span className="flex h-[20px] min-w-[22px] items-center justify-center rounded-md border border-emerald-400/70 px-1 font-mono text-[11px] font-bold tabular-nums text-emerald-300">
          {tabCount}
        </span>
        <span className="text-[10px] font-medium">Tabs</span>
      </button>

      {/* Center Raised Circular GREEN DRAGON Command Core Button */}
      <button
        type="button"
        onClick={() =>
          onOpenScreen(activeScreen === 'command-center' ? 'home' : 'command-center')
        }
        aria-label="GREEN DRAGON Command Center"
        className="relative -mt-4 flex h-13 w-13 items-center justify-center rounded-full border border-emerald-400/70 bg-gradient-to-br from-emerald-500 via-emerald-700 to-[#03120b] shadow-lg shadow-emerald-950/80 transition-transform duration-150 active:scale-95"
      >
        <DragonMiniEmblem style={appIconStyle} />
      </button>

      <button
        type="button"
        onClick={() => onOpenScreen('downloads')}
        aria-label="Downloads"
        className={`flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
          activeScreen === 'downloads' ? 'text-emerald-300' : 'text-zinc-400 hover:text-zinc-100'
        }`}
      >
        <Download className="h-[19px] w-[19px]" />
        <span className="text-[10px] font-medium">Downloads</span>
      </button>

      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="More options"
        className="flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-zinc-400 transition-colors hover:text-emerald-300"
      >
        <MoreHorizontal className="h-[19px] w-[19px]" />
        <span className="text-[10px] font-medium">More</span>
      </button>
    </nav>
  );
}
