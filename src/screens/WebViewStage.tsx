import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookmarkPlus,
  BookOpen,
  Columns2,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  Monitor,
  Printer,
  RefreshCw,
  Search,
  Share2,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { BrowserTab, ShieldSettings, ThemeSettings } from '../types/browser';
import { analyzeUrlSafety, extractHost } from '../vault/storage';

interface WebViewStageProps {
  tab: BrowserTab;
  splitTab: BrowserTab | null;
  shield: ShieldSettings;
  theme: ThemeSettings;
  aiEnabled: boolean;
  findBarOpen: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onCloseFindBar: () => void;
  onNavigateInTab: (url: string, targetTabId?: string) => void;
  onIframeLoadComplete: (tabId: string, requestId: string) => void;
  onPageReadyMeta: (tabId: string, meta: { title?: string; hasMedia?: boolean }) => void;
  onPopupBlocked: (tabId: string, url: string) => void;
  onDownloadUrl: (url: string) => void;
  onExplainSelection: (text: string) => void;
  onSavePageOffline: (tab: BrowserTab) => void;
  onToggleSplitScreen: () => void;
  onSwapSplitTabs: () => void;
  onToggleReaderMode: () => void;
  onToggleDesktopMode: () => void;
  onSharePage: () => void;
  onReload: () => void;
}

function buildProxyUrl(tab: BrowserTab, shield: ShieldSettings): string {
  if (!tab.url) return '';
  const params = new URLSearchParams({
    url: tab.url,
    rid: tab.requestId,
    shield: shield.enabled ? '1' : '0',
    ads: shield.blockAds ? '1' : '0',
    trackers: shield.blockTrackers ? '1' : '0',
    thirdParty: shield.blockThirdParty ? '1' : '0',
    popups: shield.blockPopups ? '1' : '0',
    desktop: tab.isDesktopMode ? '1' : '0',
    dataSaver: shield.dataSaver ? '1' : '0',
  });
  if (shield.whitelist.length > 0) params.set('whitelist', shield.whitelist.join(','));
  if (shield.customRules.length > 0) params.set('customRules', shield.customRules.join(','));
  return `/api/proxy?${params.toString()}`;
}

export function WebViewStage({
  tab,
  splitTab,
  shield,
  theme,
  aiEnabled,
  findBarOpen,
  isFullscreen,
  onToggleFullscreen,
  onCloseFindBar,
  onNavigateInTab,
  onIframeLoadComplete,
  onPageReadyMeta,
  onPopupBlocked,
  onDownloadUrl,
  onExplainSelection,
  onSavePageOffline,
  onToggleSplitScreen,
  onSwapSplitTabs,
  onToggleReaderMode,
  onToggleDesktopMode,
  onSharePage,
  onReload,
}: WebViewStageProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const splitIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [selectedText, setSelectedText] = useState('');
  const [findQuery, setFindQuery] = useState('');
  const [findCount, setFindCount] = useState<number | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [dismissedWarningUrl, setDismissedWarningUrl] = useState('');

  const proxyUrl = buildProxyUrl(tab, shield);
  const splitProxyUrl = splitTab ? buildProxyUrl(splitTab, shield) : '';
  const urlWarning = shield.safeBrowsing && tab.url ? analyzeUrlSafety(tab.url) : null;
  const showWarningBanner = Boolean(urlWarning && dismissedWarningUrl !== tab.url);

  useEffect(() => {
    setSelectedText('');
    setFindCount(null);
  }, [tab.url, tab.id]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const fromMain = iframeRef.current && event.source === iframeRef.current.contentWindow;
      const fromSplit =
        splitIframeRef.current && event.source === splitIframeRef.current.contentWindow;
      if (!fromMain && !fromSplit) return;

      const targetTabId = fromSplit && splitTab ? splitTab.id : tab.id;
      const data = event.data as Record<string, unknown> | null;
      if (!data || typeof data !== 'object') return;

      if (data.type === 'NEONX_NAVIGATE' && typeof data.url === 'string') {
        if (/^https?:\/\//i.test(data.url)) {
          onNavigateInTab(data.url, targetTabId);
        }
      } else if (data.type === 'NEONX_DOWNLOAD' && typeof data.url === 'string') {
        if (/^https?:\/\//i.test(data.url)) {
          onDownloadUrl(data.url);
        }
      } else if (data.type === 'NEONX_SELECTION' && typeof data.text === 'string') {
        setSelectedText(data.text.trim());
      } else if (data.type === 'NEONX_PAGE_READY') {
        onPageReadyMeta(targetTabId, {
          title: typeof data.title === 'string' && data.title ? data.title : undefined,
          hasMedia: Boolean(data.hasVideo || data.hasAudio),
        });
      } else if (data.type === 'NEONX_POPUP_BLOCKED' && typeof data.url === 'string') {
        onPopupBlocked(targetTabId, data.url);
      } else if (data.type === 'NEONX_FIND_RESULT' && typeof data.count === 'number') {
        setFindCount(data.count);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [tab.id, splitTab, onNavigateInTab, onDownloadUrl, onPageReadyMeta, onPopupBlocked]);

  const runFind = (query: string, backwards = false) => {
    setFindQuery(query);
    if (tab.isReaderMode) {
      if (!query.trim()) {
        setFindCount(null);
        return;
      }
      const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const matches = (tab.extracted?.plainText || '').match(new RegExp(escaped, 'gi'));
      setFindCount(matches ? matches.length : 0);
      return;
    }
    iframeRef.current?.contentWindow?.postMessage(
      { type: 'NEONX_FIND', query, backwards },
      '*'
    );
  };

  const handlePrint = () => {
    if (tab.isReaderMode) {
      window.print();
    } else {
      iframeRef.current?.contentWindow?.postMessage({ type: 'NEONX_PRINT' }, '*');
    }
  };

  const copySelection = async () => {
    if (!selectedText) return;
    try {
      await navigator.clipboard.writeText(selectedText);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const readerFontClass =
    theme.readerFont === 'serif'
      ? 'font-serif'
      : theme.readerFont === 'mono'
        ? 'font-mono'
        : 'font-sans';

  return (
    <div
      className={`relative flex h-full w-full flex-col bg-[#030705] ${
        isFullscreen ? 'fixed inset-0 z-50' : ''
      }`}
    >
      {/* Compact Contextual Web Toolbar (hidden during Fullscreen Browsing) */}
      {!isFullscreen && (
        <div className="flex h-9 shrink-0 items-center justify-between border-b border-emerald-500/12 bg-[#040b08] px-3 text-xs text-zinc-400">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-medium text-zinc-200">{tab.title || extractHost(tab.url)}</span>
          <span aria-hidden="true">·</span>
          <span className="hidden truncate font-mono text-[11px] text-zinc-500 sm:inline">
            {extractHost(tab.url)}
          </span>
          {tab.hasMedia && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <Volume2 className="h-3.5 w-3.5" />
                <span>Media</span>
              </span>
            </>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onToggleReaderMode}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 transition-colors ${
              tab.isReaderMode
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'hover:bg-white/5 hover:text-zinc-100'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reader</span>
          </button>
          <button
            type="button"
            onClick={onToggleDesktopMode}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 transition-colors ${
              tab.isDesktopMode
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'hover:bg-white/5 hover:text-zinc-100'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Desktop</span>
          </button>
          <button
            type="button"
            onClick={onToggleSplitScreen}
            title="Split-Screen Browsing"
            aria-label="Toggle Split-Screen Browsing"
            className={`hidden items-center gap-1 rounded-lg px-2 py-1 transition-colors md:flex ${
              splitTab
                ? 'bg-lime-500/20 text-lime-300'
                : 'hover:bg-white/5 hover:text-zinc-100'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Split</span>
          </button>
          <button
            type="button"
            disabled={!tab.extracted}
            onClick={() => onSavePageOffline(tab)}
            title="Save page for offline reading"
            aria-label="Save page offline"
            className="rounded-lg p-1.5 hover:bg-white/5 hover:text-emerald-300 disabled:opacity-35"
          >
            <BookmarkPlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handlePrint}
            title="Print or Save as PDF"
            aria-label="Print or Save as PDF"
            className="rounded-lg p-1.5 hover:bg-white/5 hover:text-zinc-100"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onSharePage}
            title="Share webpage"
            aria-label="Share webpage"
            className="rounded-lg p-1.5 hover:bg-white/5 hover:text-zinc-100"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen browsing'}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen browsing'}
            className="rounded-lg p-1.5 hover:bg-white/5 hover:text-zinc-100"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>
      )}

      {/* Suspicious Website Warning Banner (Green Dragon Shield Safe Browsing) */}
      {showWarningBanner && urlWarning && (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-xs ${
            urlWarning.level === 'high'
              ? 'border-red-500/35 bg-red-950/75 text-red-100'
              : 'border-amber-500/35 bg-amber-950/65 text-amber-100'
          }`}
        >
          <div className="flex min-w-0 items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span className="truncate font-medium">
              Green Dragon Shield: {urlWarning.reasons[0]}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedWarningUrl(tab.url)}
            className="rounded-lg border border-white/20 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Find In Page Bar */}
      {findBarOpen && (
        <div className="flex items-center gap-2 border-b border-emerald-500/20 bg-[#081510] px-3 py-2">
          <Search className="h-4 w-4 text-emerald-400" />
          <input
            type="text"
            autoFocus
            value={findQuery}
            onChange={(e) => runFind(e.target.value, false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                runFind(findQuery, e.shiftKey);
              } else if (e.key === 'Escape') {
                onCloseFindBar();
              }
            }}
            placeholder="Find in page..."
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          {findCount !== null && (
            <span className="font-mono text-xs tabular-nums text-emerald-300">
              {findCount} {findCount === 1 ? 'match' : 'matches'}
            </span>
          )}
          <button
            type="button"
            onClick={() => runFind(findQuery, true)}
            aria-label="Previous match"
            className="rounded-lg p-1.5 text-zinc-300 hover:bg-emerald-500/15"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => runFind(findQuery, false)}
            aria-label="Next match"
            className="rounded-lg p-1.5 text-zinc-300 hover:bg-emerald-500/15"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCloseFindBar}
            aria-label="Close find bar"
            className="rounded-lg p-1.5 text-zinc-400 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Content Viewport: Single Pane OR Split-Screen Side-by-Side Live Webviews */}
      <div className="relative flex flex-1 overflow-hidden bg-white">
        <div className={`relative h-full overflow-hidden ${splitTab ? 'w-1/2 border-r border-emerald-500/35' : 'w-full'}`}>
          {tab.isReaderMode ? (
            <div
              className={`h-full w-full overflow-y-auto bg-[#040907] px-5 py-10 pb-24 text-zinc-100 ${readerFontClass}`}
              style={{ fontSize: `${Math.round(16 * theme.fontSizeScale)}px` }}
            >
              <article className="mx-auto max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-400">
                  <span>{tab.extracted?.siteName || extractHost(tab.url)}</span>
                  {tab.extracted && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{tab.extracted.readingMinutes} min read</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{tab.extracted.wordCount} words</span>
                    </>
                  )}
                </div>

                <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-zinc-50 sm:text-3xl">
                  {tab.extracted?.title || tab.title}
                </h1>

                {tab.extracted?.description && (
                  <p className="mt-3 text-base leading-relaxed text-zinc-400">
                    {tab.extracted.description}
                  </p>
                )}

                {tab.extracted?.leadImage && (
                  <img
                    src={tab.extracted.leadImage}
                    alt={tab.extracted.title}
                    referrerPolicy="no-referrer"
                    className="mt-6 max-h-80 w-full rounded-2xl object-cover"
                  />
                )}

                <div className="mt-8 space-y-5 leading-relaxed text-zinc-200">
                  {tab.extracted && tab.extracted.blocks.length > 0 ? (
                    tab.extracted.blocks.map((block, idx) => {
                      if (block.type === 'h2') {
                        return (
                          <h2 key={idx} className="pt-3 font-display text-xl font-semibold text-emerald-200">
                            {block.text}
                          </h2>
                        );
                      }
                      if (block.type === 'h3') {
                        return (
                          <h3 key={idx} className="pt-2 font-display text-lg font-semibold text-zinc-100">
                            {block.text}
                          </h3>
                        );
                      }
                      if (block.type === 'blockquote') {
                        return (
                          <blockquote
                            key={idx}
                            className="rounded-2xl border border-emerald-500/20 bg-emerald-950/25 p-4 italic text-emerald-100"
                          >
                            {block.text}
                          </blockquote>
                        );
                      }
                      if (block.type === 'li') {
                        return (
                          <p key={idx} className="pl-4 text-zinc-300">
                            • {block.text}
                          </p>
                        );
                      }
                      return <p key={idx}>{block.text}</p>;
                    })
                  ) : (
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-6 text-sm text-zinc-300">
                      <p>This page is primarily interactive or did not expose long-form article text.</p>
                      <button
                        type="button"
                        onClick={onToggleReaderMode}
                        className="nx-glow-btn mt-4 rounded-xl px-4 py-2 text-xs font-semibold"
                      >
                        Return to Live Webpage
                      </button>
                    </div>
                  )}
                </div>
              </article>
            </div>
          ) : (
            <iframe
              ref={iframeRef}
              key={`${tab.id}-${tab.requestId}`}
              src={proxyUrl}
              title={tab.title || 'GREEN DRAGON Web Viewport'}
              sandbox="allow-scripts allow-forms allow-popups allow-presentation"
              referrerPolicy="no-referrer"
              onLoad={() => onIframeLoadComplete(tab.id, tab.requestId)}
              className="h-full w-full border-0 bg-white pb-14 lg:pb-0"
            />
          )}

          {/* Suspended Tab Notice */}
          {tab.isSuspended && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#030906]/95 p-6 text-center">
              <p className="font-display text-lg font-semibold text-zinc-100">
                Tab suspended to save memory
              </p>
              <p className="mt-1 text-sm text-zinc-400">{extractHost(tab.url)}</p>
              <button
                type="button"
                onClick={onReload}
                className="nx-glow-btn mt-4 flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Wake Tab</span>
              </button>
            </div>
          )}
        </div>

        {/* Secondary Live Split-Screen Pane */}
        {splitTab && (
          <div className="flex h-full w-1/2 flex-col bg-[#030705]">
            <div className="flex h-8 shrink-0 items-center justify-between border-b border-emerald-500/20 bg-[#07150f] px-3 text-[11px] text-emerald-200">
              <span className="truncate font-mono">
                Split · {splitTab.title || extractHost(splitTab.url)}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onSwapSplitTabs}
                  title="Swap split panes"
                  aria-label="Swap split panes"
                  className="rounded p-1 text-zinc-300 hover:bg-emerald-500/20 hover:text-emerald-200"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onToggleSplitScreen}
                  title="Close split view"
                  aria-label="Close split view"
                  className="rounded p-1 text-zinc-300 hover:bg-red-500/20 hover:text-red-300"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            {splitTab.url ? (
              <iframe
                ref={splitIframeRef}
                key={`split-${splitTab.id}-${splitTab.requestId}`}
                src={splitProxyUrl}
                title={splitTab.title || 'GREEN DRAGON Split Viewport'}
                sandbox="allow-scripts allow-forms allow-popups allow-presentation"
                referrerPolicy="no-referrer"
                onLoad={() => onIframeLoadComplete(splitTab.id, splitTab.requestId)}
                className="h-full w-full border-0 bg-white pb-14 lg:pb-0"
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-xs text-zinc-400">
                <Columns2 className="h-7 w-7 text-emerald-400/70" />
                <p className="mt-2 font-medium text-zinc-200">Split pane ready</p>
                <p className="mt-1">Choose a second open webpage from Tabs to browse side-by-side.</p>
              </div>
            )}
          </div>
        )}

        {/* Floating Selection Action Pill (Explain with GREEN DRAGON AI / Copy / Search) */}
        {selectedText && (
          <div className="nx-holo-card absolute bottom-18 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-2xl p-1.5 shadow-2xl lg:bottom-5">
            {aiEnabled && (
              <button
                type="button"
                onClick={() => {
                  onExplainSelection(selectedText);
                  setSelectedText('');
                }}
                className="nx-glow-btn flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Explain with Dragon AI</span>
              </button>
            )}
            <button
              type="button"
              onClick={copySelection}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copiedNotice ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onNavigateInTab(selectedText);
                setSelectedText('');
              }}
              className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Search</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedText('')}
              aria-label="Dismiss selection actions"
              className="rounded-xl p-1.5 text-zinc-400 hover:text-zinc-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {/* Floating Exit Fullscreen Control */}
        {isFullscreen && (
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label="Exit fullscreen browsing"
            className="fixed right-4 bottom-4 z-50 flex h-11 items-center gap-2 rounded-full border border-emerald-400/40 bg-[#040b08]/92 px-4 text-xs font-semibold text-emerald-200 shadow-2xl backdrop-blur-xl transition-colors hover:bg-emerald-500/20"
          >
            <Minimize2 className="h-4 w-4 text-emerald-400" />
            <span>Exit Fullscreen</span>
          </button>
        )}
      </div>
    </div>
  );
}
