import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ParticleCanvas } from './animation/ParticleCanvas';
import { DesktopNavRail, MobileThumbDock, TopBrowserBar } from './components/BrowserChrome';
import { BrowserMenuSheet } from './components/BrowserMenuSheet';
import { QrScannerModal } from './components/QrScannerModal';
import { SiteInfoModal } from './components/SiteInfoModal';
import { AboutNeonXScreen } from './screens/AboutNeonXScreen';
import { BookmarksScreen } from './screens/BookmarksScreen';
import { CommandCenterScreen } from './screens/CommandCenterScreen';
import { DownloadsScreen } from './screens/DownloadsScreen';
import { DragonSearchScreen } from './screens/DragonSearchScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { NeonAiScreen } from './screens/NeonAiScreen';
import { NeonShieldScreen } from './screens/NeonShieldScreen';
import { PrivacySettingsScreen } from './screens/PrivacySettingsScreen';
import { PrivateScreen } from './screens/PrivateScreen';
import { ProductivityScreen } from './screens/ProductivityScreen';
import {
  SearchEngineManagerScreen,
  WebsitePermissionsScreen,
} from './screens/SearchAndPermissionsScreens';
import { SettingsHubScreen } from './screens/SettingsHubScreen';
import { TabGroupManager } from './screens/TabGroupManager';
import { TabManager3D } from './screens/TabManager3D';
import {
  AnimationSettingsScreen,
  ThemeStudioScreen,
} from './screens/ThemeAndMotionScreens';
import { WebViewStage } from './screens/WebViewStage';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { SUPPORTED_LANGUAGES } from './i18n/translations';
import type {
  AppIconStyle,
  BlockedEntry,
  BookmarkItem,
  BrowserProfile,
  BrowserTab,
  DownloadItem,
  ExtractedPage,
  GoogleSearchStatus,
  LoadingStyle,
  NeonVaultState,
  NoteItem,
  OfflinePageItem,
  ScreenId,
  SearchBarStyle,
  SearchCategory,
  SitePermissionRecord,
  TabGroup,
} from './types/browser';
import {
  extractHost,
  isLikelyUrl,
  loadVaultState,
  playDragonChime,
  resolveInputToUrl,
  saveVaultState,
} from './vault/storage';
import { loadGoogleCseScript } from './utils/googleCse';

function createTab(overrides: Partial<BrowserTab> = {}): BrowserTab {
  const id = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const url = overrides.url ?? '';
  return {
    id,
    title:
      overrides.title ??
      (url ? extractHost(url) : overrides.isPrivate ? 'Private Home' : 'GREEN DRAGON Home'),
    url,
    favicon: '',
    isPrivate: overrides.isPrivate ?? false,
    groupId: overrides.groupId ?? null,
    historyStack: url ? [url] : [],
    historyIndex: url ? 0 : -1,
    isLoading: Boolean(url),
    isHttps: url.startsWith('https://'),
    isDesktopMode: overrides.isDesktopMode ?? false,
    isReaderMode: false,
    isSuspended: false,
    lastActiveAt: Date.now(),
    requestId: `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    blockedOnPage: [],
    ...overrides,
  };
}

export default function App() {
  const [vault, setVault] = useState<NeonVaultState>(() => loadVaultState());
  const [tabs, setTabs] = useState<BrowserTab[]>(() => {
    const initial = loadVaultState();
    if (initial.privacy.restoreSessionOnLaunch && initial.savedSessionTabs.length > 0) {
      return initial.savedSessionTabs.map((saved) =>
        createTab({
          id: saved.id,
          title: saved.title,
          url: saved.url,
          groupId: saved.groupId,
          isDesktopMode: saved.isDesktopMode,
          isLoading: Boolean(saved.url),
        })
      );
    }
    return [createTab()];
  });

  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id ?? '');
  const [splitTabId, setSplitTabId] = useState<string | null>(null);
  const [activeScreen, setActiveScreen] = useState<ScreenId>(() =>
    vault.onboardingComplete ? (tabs[0]?.url ? 'browser' : 'home') : 'welcome'
  );
  const [recentlyClosed, setRecentlyClosed] = useState<BrowserTab[]>([]);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrMode, setQrMode] = useState<'scan' | 'generate'>('scan');
  const [siteInfoOpen, setSiteInfoOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [findBarOpen, setFindBarOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchCategory, setSearchCategory] = useState<SearchCategory>('web');
  const [searchNonce, setSearchNonce] = useState(0);
  const [sessionDownloadUrls, setSessionDownloadUrls] = useState<Record<string, string>>({});
  const [pendingExplainText, setPendingExplainText] = useState('');
  const [pendingAskPrompt, setPendingAskPrompt] = useState('');
  const [pendingTranslateTrigger, setPendingTranslateTrigger] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState(true);
  const [builtInRuleCount, setBuiltInRuleCount] = useState(76);
  const [searchProviders, setSearchProviders] = useState<GoogleSearchStatus | null>(null);

  const downloadControllersRef = useRef<Map<string, AbortController>>(new Map());

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2800);
  }, []);

  // Fetch backend status (AI availability, Google Search provider status & Shield filter rule count)
  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then(
        (data: {
          aiAvailable?: boolean;
          searchProviders?: GoogleSearchStatus;
          shieldCatalog?: { totalBuiltInRules?: number };
        }) => {
          if (typeof data.aiAvailable === 'boolean') setAiAvailable(data.aiAvailable);
          if (data.searchProviders) setSearchProviders(data.searchProviders);
          if (data.shieldCatalog?.totalBuiltInRules) {
            setBuiltInRuleCount(data.shieldCatalog.totalBuiltInRules);
          }
        }
      )
      .catch(() => {});
  }, []);

  // Pre-warm official Google Programmable Search script once per SPA session
  useEffect(() => {
    loadGoogleCseScript().catch(() => {});
  }, []);

  // Apply theme preset, accent color, language, and high-contrast attribute to root HTML element
  useEffect(() => {
    if (vault.theme.preset === 'amoled-green') {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = vault.theme.preset;
    }
    if (!vault.theme.accentColor || vault.theme.accentColor === 'emerald') {
      delete document.documentElement.dataset.accent;
    } else {
      document.documentElement.dataset.accent = vault.theme.accentColor;
    }
    if (vault.theme.highContrast) {
      document.documentElement.dataset.contrast = 'high';
    } else {
      delete document.documentElement.dataset.contrast;
    }
    document.documentElement.lang = vault.theme.language || 'en';
  }, [vault.theme.preset, vault.theme.accentColor, vault.theme.highContrast, vault.theme.language]);

  // Exit fullscreen cleanly on Escape key or native fullscreenchange exit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [isFullscreen]);

  // Persist GREEN DRAGON Vault & standard session tabs (never persist private tabs!)
  useEffect(() => {
    const standardSession = tabs
      .filter((t) => !t.isPrivate)
      .slice(0, 16)
      .map((t) => ({
        id: t.id,
        title: t.title,
        url: t.url,
        groupId: t.groupId,
        isDesktopMode: t.isDesktopMode,
      }));
    const toSave: NeonVaultState = {
      ...vault,
      history: vault.privacy.clearHistoryOnExit ? [] : vault.history,
      savedSessionTabs: vault.privacy.restoreSessionOnLaunch ? standardSession : [],
    };
    saveVaultState(toSave);
  }, [vault, tabs]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const splitTab = useMemo(() => {
    if (!splitTabId || splitTabId === activeTab?.id) return null;
    return tabs.find((t) => t.id === splitTabId) ?? null;
  }, [tabs, splitTabId, activeTab?.id]);

  const activeEngine = useMemo(
    () =>
      vault.searchEngines.find((e) => e.id === vault.activeSearchEngineId) ??
      vault.searchEngines[0],
    [vault.searchEngines, vault.activeSearchEngineId]
  );

  const activeProfile = useMemo<BrowserProfile>(
    () =>
      vault.profiles.find((p) => p.id === vault.activeProfileId) ??
      vault.profiles[0] ?? {
        id: 'default',
        name: 'Personal',
        accent: 'emerald',
        createdAt: Date.now(),
      },
    [vault.profiles, vault.activeProfileId]
  );

  const isCurrentBookmarked = useMemo(
    () => Boolean(activeTab?.url) && vault.bookmarks.some((b) => b.url === activeTab.url),
    [vault.bookmarks, activeTab?.url]
  );

  const openScreen = useCallback(
    (screen: ScreenId) => {
      playDragonChime(vault.theme.soundEffects, 'tap');
      setActiveScreen(screen);
    },
    [vault.theme.soundEffects]
  );

  const recordSearchHistory = useCallback((query: string, category: SearchCategory) => {
    const cleaned = query.trim();
    if (!cleaned) return;
    setVault((prev) => ({
      ...prev,
      searchHistory: [
        {
          id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          query: cleaned,
          category,
          searchedAt: Date.now(),
        },
        ...prev.searchHistory.filter(
          (item) => !(item.query.toLowerCase() === cleaned.toLowerCase() && item.category === category)
        ),
      ].slice(0, 80),
    }));
  }, []);

  const handleOpenSearch = useCallback(
    (query: string, category: SearchCategory = 'web') => {
      const cleaned = query.trim();
      setSearchQuery(cleaned);
      setSearchCategory(category);
      setSearchNonce((n) => n + 1);
      if (cleaned && !activeTab?.isPrivate) {
        recordSearchHistory(cleaned, category);
      }
      playDragonChime(vault.theme.soundEffects, 'navigate');
      setActiveScreen('search');
      setIsFullscreen(false);
    },
    [activeTab?.isPrivate, recordSearchHistory, vault.theme.soundEffects]
  );

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => {
      const next = !prev;
      if (next) {
        if (activeTab?.url) setActiveScreen('browser');
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
      return next;
    });
  }, [activeTab?.url]);

  const navigateTabToUrl = useCallback(
    (rawInput: string, targetTabId?: string) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;

      // Route non-URL search queries from both top address bar and home search bar
      // directly into GREEN DRAGON Search powered by Google Programmable Search
      if (
        !targetTabId &&
        !isLikelyUrl(trimmed) &&
        (activeEngine.id === 'green-dragon' || activeEngine.id === 'google')
      ) {
        handleOpenSearch(trimmed, 'web');
        return;
      }

      const resolvedUrl = resolveInputToUrl(trimmed, activeEngine);
      if (!resolvedUrl) return;
      const tabId = targetTabId ?? activeTab.id;
      const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      playDragonChime(vault.theme.soundEffects, 'navigate');
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId) return t;
          const nextStack = t.historyStack.slice(0, t.historyIndex + 1);
          nextStack.push(resolvedUrl);
          return {
            ...t,
            url: resolvedUrl,
            title: extractHost(resolvedUrl),
            historyStack: nextStack,
            historyIndex: nextStack.length - 1,
            isLoading: true,
            isHttps: resolvedUrl.startsWith('https://'),
            isSuspended: false,
            requestId: reqId,
            blockedOnPage: [],
            extracted: undefined,
            hasMedia: false,
            lastActiveAt: Date.now(),
          };
        })
      );
      setActiveScreen('browser');
      setFindBarOpen(false);
    },
    [activeEngine, activeTab?.id, handleOpenSearch, vault.theme.soundEffects]
  );

  // Pull real Shield report & extracted metadata after proxied iframe loads
  const handleIframeLoadComplete = useCallback(
    async (tabId: string, requestId: string) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === tabId && t.requestId === requestId ? { ...t, isLoading: false } : t))
      );

      try {
        const res = await fetch(`/api/shield-report/${encodeURIComponent(requestId)}`);
        if (!res.ok) return;
        const report = (await res.json()) as {
          url: string;
          title: string;
          favicon: string;
          isHttps: boolean;
          blocked: BlockedEntry[];
          extracted: ExtractedPage;
        };

        let isPrivateTab = false;
        setTabs((prev) =>
          prev.map((t) => {
            if (t.id !== tabId) return t;
            isPrivateTab = t.isPrivate;
            return {
              ...t,
              url: report.url || t.url,
              title: report.title || t.title,
              favicon: report.favicon || t.favicon,
              isHttps: report.isHttps,
              isLoading: false,
              blockedOnPage: report.blocked || [],
              extracted: report.extracted,
            };
          })
        );

        setVault((prev) => {
          const stampedBlocked: BlockedEntry[] = (report.blocked || []).map((b) => ({
            ...b,
            pageHost: extractHost(report.url),
            timestamp: Date.now(),
          }));

          const nextHistory =
            !isPrivateTab && report.url
              ? [
                  {
                    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                    title: report.title || extractHost(report.url),
                    url: report.url,
                    visitedAt: Date.now(),
                  },
                  ...prev.history.filter(
                    (h, idx) => !(idx === 0 && h.url === report.url)
                  ),
                ].slice(0, 400)
              : prev.history;

          return {
            ...prev,
            history: nextHistory,
            shieldLog: [...stampedBlocked, ...prev.shieldLog].slice(0, 300),
          };
        });
      } catch {
        // Ignore report fetch interruption
      }
    },
    []
  );

  const handlePageReadyMeta = useCallback(
    (tabId: string, meta: { title?: string; hasMedia?: boolean }) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId
            ? {
                ...t,
                title: meta.title || t.title,
                hasMedia: meta.hasMedia ?? t.hasMedia,
              }
            : t
        )
      );
    },
    []
  );

  const handlePopupBlocked = useCallback(
    (tabId: string, blockedUrl: string) => {
      const entry: BlockedEntry = {
        domain: extractHost(blockedUrl),
        url: blockedUrl,
        category: 'popup',
        resourceType: 'element',
        rule: 'green-dragon-shield:popup-blocker',
        timestamp: Date.now(),
      };
      setTabs((prev) =>
        prev.map((t) =>
          t.id === tabId ? { ...t, blockedOnPage: [...t.blockedOnPage, entry] } : t
        )
      );
      setVault((prev) => ({
        ...prev,
        shieldLog: [entry, ...prev.shieldLog].slice(0, 300),
      }));
      showToast(`GREEN DRAGON Shield blocked pop-up from ${entry.domain}`);
    },
    [showToast]
  );

  const handleGoBack = useCallback(() => {
    if (!activeTab || activeTab.historyIndex <= 0) return;
    const prevIndex = activeTab.historyIndex - 1;
    const prevUrl = activeTab.historyStack[prevIndex];
    const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: prevIndex,
              url: prevUrl,
              title: extractHost(prevUrl),
              isHttps: prevUrl.startsWith('https://'),
              isLoading: true,
              requestId: reqId,
            }
          : t
      )
    );
    setActiveScreen('browser');
  }, [activeTab]);

  const handleGoForward = useCallback(() => {
    if (!activeTab || activeTab.historyIndex >= activeTab.historyStack.length - 1) return;
    const nextIndex = activeTab.historyIndex + 1;
    const nextUrl = activeTab.historyStack[nextIndex];
    const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              historyIndex: nextIndex,
              url: nextUrl,
              title: extractHost(nextUrl),
              isHttps: nextUrl.startsWith('https://'),
              isLoading: true,
              requestId: reqId,
            }
          : t
      )
    );
    setActiveScreen('browser');
  }, [activeTab]);

  const handleReloadOrStop = useCallback(() => {
    if (!activeTab?.url) return;
    if (activeTab.isLoading) {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, isLoading: false } : t))
      );
      return;
    }
    const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? { ...t, isLoading: true, isSuspended: false, requestId: reqId }
          : t
      )
    );
  }, [activeTab]);

  const handleNewTab = useCallback((isPrivate = false, groupId: string | null = null) => {
    const next = createTab({ isPrivate, groupId });
    setTabs((prev) => [...prev, next]);
    setActiveTabId(next.id);
    setActiveScreen('home');
  }, []);

  const handleDuplicateTab = useCallback(
    (tabId: string) => {
      const source = tabs.find((t) => t.id === tabId);
      if (!source) return;
      const copy = createTab({
        url: source.url,
        title: source.title,
        isPrivate: source.isPrivate,
        groupId: source.groupId,
        isDesktopMode: source.isDesktopMode,
        isLoading: Boolean(source.url),
      });
      setTabs((prev) => [...prev, copy]);
      setActiveTabId(copy.id);
      setActiveScreen(copy.url ? 'browser' : 'home');
      showToast('Tab duplicated');
    },
    [tabs, showToast]
  );

  const handleToggleSplitScreen = useCallback(() => {
    if (splitTabId) {
      setSplitTabId(null);
      showToast('Split-Screen closed');
      return;
    }
    const candidate = tabs.find((t) => t.id !== activeTab.id && Boolean(t.url));
    if (candidate) {
      setSplitTabId(candidate.id);
      setActiveScreen('browser');
      showToast(`Split-Screen active with ${candidate.title}`);
      return;
    }
    // Create a companion tab pointing to Wikipedia or DuckDuckGo so split-screen opens immediately
    const companion = createTab({
      url: 'https://en.wikipedia.org/wiki/Main_Page',
      title: 'Wikipedia',
    });
    setTabs((prev) => [...prev, companion]);
    setSplitTabId(companion.id);
    setActiveScreen('browser');
    showToast('Split-Screen opened with companion tab');
  }, [splitTabId, tabs, activeTab?.id, showToast]);

  const handleOpenInSplitScreen = useCallback(
    (tabId: string) => {
      if (tabId === activeTab.id) {
        handleToggleSplitScreen();
        return;
      }
      setSplitTabId(tabId);
      setActiveScreen('browser');
      showToast('Split-Screen enabled');
    },
    [activeTab?.id, handleToggleSplitScreen, showToast]
  );

  const handleSwapSplitTabs = useCallback(() => {
    if (!splitTabId) return;
    const prevActive = activeTabId;
    setActiveTabId(splitTabId);
    setSplitTabId(prevActive);
  }, [activeTabId, splitTabId]);

  const handleSavePageOffline = useCallback(
    (tabToSave: BrowserTab) => {
      if (!tabToSave.url || !tabToSave.extracted) {
        showToast('Wait for the webpage to finish loading before saving offline.');
        return;
      }
      const item: OfflinePageItem = {
        id: `off-${Date.now()}`,
        title: tabToSave.title || extractHost(tabToSave.url),
        url: tabToSave.url,
        savedAt: Date.now(),
        extracted: tabToSave.extracted,
        isRead: false,
      };
      setVault((prev) => ({
        ...prev,
        offlinePages: [item, ...prev.offlinePages.filter((p) => p.url !== tabToSave.url)].slice(0, 40),
      }));
      showToast('Saved page to Offline Reading List');
    },
    [showToast]
  );

  const handleCreateNote = useCallback(
    (title: string, body: string, sourceUrl?: string) => {
      const note: NoteItem = {
        id: `note-${Date.now()}`,
        title,
        body,
        sourceUrl,
        pinned: false,
        updatedAt: Date.now(),
      };
      setVault((prev) => ({ ...prev, notes: [note, ...prev.notes] }));
      showToast('Saved to GREEN DRAGON Notes');
    },
    [showToast]
  );

  const handleSwitchProfile = useCallback(
    (profileId: string) => {
      const target = loadVaultState(profileId);
      setVault({
        ...target,
        activeProfileId: profileId,
        profiles: vault.profiles,
        onboardingComplete: true,
      });
      setSplitTabId(null);
      const fresh = createTab();
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      setActiveScreen('home');
      const profileName = vault.profiles.find((p) => p.id === profileId)?.name || 'Profile';
      showToast(`Switched to ${profileName} profile`);
    },
    [vault.profiles, showToast]
  );

  const handleCreateProfile = useCallback(
    (name: string, accent: BrowserProfile['accent']) => {
      const id = `prof-${Date.now().toString(36)}`;
      const created: BrowserProfile = { id, name, accent, createdAt: Date.now() };
      const updatedProfiles = [...vault.profiles, created];
      const nextVault = loadVaultState(id);
      setVault({
        ...nextVault,
        activeProfileId: id,
        profiles: updatedProfiles,
        onboardingComplete: true,
      });
      setSplitTabId(null);
      const fresh = createTab();
      setTabs([fresh]);
      setActiveTabId(fresh.id);
      showToast(`Created and switched to ${name}`);
    },
    [vault.profiles, showToast]
  );

  const handleOpenUrlInNewOrActiveTab = useCallback(
    (url: string, isPrivate = false) => {
      if (isPrivate) {
        const next = createTab({ isPrivate: true, url });
        setTabs((prev) => [...prev, next]);
        setActiveTabId(next.id);
        setActiveScreen('browser');
      } else {
        navigateTabToUrl(url);
      }
    },
    [navigateTabToUrl]
  );

  const handleCloseTab = useCallback(
    (id: string) => {
      const target = tabs.find((t) => t.id === id);
      if (target && !target.isPrivate && target.url) {
        setRecentlyClosed((prev) => [target, ...prev].slice(0, 12));
      }
      if (splitTabId === id) {
        setSplitTabId(null);
      }
      const remaining = tabs.filter((t) => t.id !== id);
      if (remaining.length === 0) {
        const fresh = createTab();
        setTabs([fresh]);
        setActiveTabId(fresh.id);
        setActiveScreen('home');
      } else {
        setTabs(remaining);
        if (activeTabId === id) {
          const fallback = remaining[remaining.length - 1];
          setActiveTabId(fallback.id);
          setActiveScreen(fallback.url ? 'browser' : 'home');
        }
      }
    },
    [tabs, activeTabId, splitTabId]
  );

  const handleCloseAllTabs = useCallback(
    (scope: 'all' | 'private') => {
      if (scope === 'private') {
        const remaining = tabs.filter((t) => !t.isPrivate);
        const finalTabs = remaining.length > 0 ? remaining : [createTab()];
        setTabs(finalTabs);
        if (splitTabId && !finalTabs.some((t) => t.id === splitTabId)) setSplitTabId(null);
        if (!finalTabs.some((t) => t.id === activeTabId)) {
          setActiveTabId(finalTabs[finalTabs.length - 1].id);
        }
        showToast('Closed all private tabs');
        return;
      }

      const closedStandard = tabs.filter((t) => !t.isPrivate && Boolean(t.url));
      if (closedStandard.length > 0) {
        setRecentlyClosed((prev) => [...closedStandard, ...prev].slice(0, 20));
      }
      const remainingPrivate = tabs.filter((t) => t.isPrivate);
      const fresh = createTab();
      setTabs([...remainingPrivate, fresh]);
      setActiveTabId(fresh.id);
      setSplitTabId(null);
      setActiveScreen('home');
      showToast('Closed all standard tabs');
    },
    [tabs, activeTabId, splitTabId, showToast]
  );

  const handleSelectTab = useCallback(
    (id: string) => {
      const target = tabs.find((t) => t.id === id);
      if (!target) return;
      setActiveTabId(id);
      if (splitTabId === id) {
        setSplitTabId(null);
      }
      setTabs((prev) =>
        prev.map((t) => (t.id === id ? { ...t, lastActiveAt: Date.now() } : t))
      );
      setActiveScreen(target.url ? 'browser' : 'home');
    },
    [tabs, splitTabId]
  );

  const handleToggleBookmark = useCallback(() => {
    if (!activeTab?.url) return;
    if (isCurrentBookmarked) {
      setVault((prev) => ({
        ...prev,
        bookmarks: prev.bookmarks.filter((b) => b.url !== activeTab.url),
      }));
      showToast('Bookmark removed');
    } else {
      const item: BookmarkItem = {
        id: `bm-${Date.now()}`,
        title: activeTab.title || extractHost(activeTab.url),
        url: activeTab.url,
        folder: 'General',
        createdAt: Date.now(),
      };
      setVault((prev) => ({ ...prev, bookmarks: [item, ...prev.bookmarks] }));
      showToast('Saved to GREEN DRAGON Bookmarks');
    }
  }, [activeTab, isCurrentBookmarked, showToast]);

  const handleSharePage = useCallback(async () => {
    if (!activeTab?.url) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: activeTab.title, url: activeTab.url });
      } else {
        await navigator.clipboard.writeText(activeTab.url);
        showToast('Webpage link copied to clipboard');
      }
    } catch {
      try {
        await navigator.clipboard.writeText(activeTab.url);
        showToast('Webpage link copied to clipboard');
      } catch {
        // ignore
      }
    }
  }, [activeTab, showToast]);

  const handleCancelDownload = useCallback((id: string) => {
    const ctrl = downloadControllersRef.current.get(id);
    if (ctrl) {
      ctrl.abort();
      downloadControllersRef.current.delete(id);
    }
    setVault((prev) => ({
      ...prev,
      downloads: prev.downloads.map((d) =>
        d.id === id ? { ...d, status: 'canceled' } : d
      ),
    }));
  }, []);

  // Real streaming file download via /api/download
  const handleStartDownload = useCallback(async (fileUrl: string) => {
    const id = `dl-${Date.now()}`;
    const controller = new AbortController();
    downloadControllersRef.current.set(id, controller);

    const guessedName = (() => {
      try {
        const p = new URL(fileUrl).pathname.split('/').pop();
        return p && p.includes('.') ? p : `download-${Date.now()}`;
      } catch {
        return `download-${Date.now()}`;
      }
    })();

    const initialItem: DownloadItem = {
      id,
      filename: guessedName,
      url: fileUrl,
      status: 'downloading',
      receivedBytes: 0,
      totalBytes: 0,
      startedAt: Date.now(),
    };

    setVault((prev) => ({ ...prev, downloads: [initialItem, ...prev.downloads] }));
    setActiveScreen('downloads');

    try {
      const resp = await fetch(`/api/download?url=${encodeURIComponent(fileUrl)}`, {
        signal: controller.signal,
      });
      if (!resp.ok) {
        let errMsg = `HTTP ${resp.status}`;
        try {
          const j = (await resp.json()) as { error?: string };
          if (j.error) errMsg = j.error;
        } catch {
          // ignore
        }
        throw new Error(errMsg);
      }

      const totalBytes = Number(resp.headers.get('content-length') || 0);
      const reader = resp.body?.getReader();
      const chunks: Uint8Array[] = [];
      let receivedBytes = 0;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            receivedBytes += value.byteLength;
            setVault((prev) => ({
              ...prev,
              downloads: prev.downloads.map((d) =>
                d.id === id ? { ...d, receivedBytes, totalBytes } : d
              ),
            }));
          }
        }
      } else {
        const buf = new Uint8Array(await resp.arrayBuffer());
        chunks.push(buf);
        receivedBytes = buf.byteLength;
      }

      const blobParts: BlobPart[] = chunks.map(
        (chunk) =>
          chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer
      );
      const blob = new Blob(blobParts, {
        type: resp.headers.get('content-type') || 'application/octet-stream',
      });
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = guessedName;
      link.click();
      // Keep objectUrl available during this session so Open works inside DownloadsScreen
      setSessionDownloadUrls((prev) => ({ ...prev, [id]: objectUrl }));

      setVault((prev) => ({
        ...prev,
        downloads: prev.downloads.map((d) =>
          d.id === id
            ? {
                ...d,
                status: 'completed',
                receivedBytes,
                totalBytes: totalBytes || receivedBytes,
              }
            : d
        ),
      }));
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        setVault((prev) => ({
          ...prev,
          downloads: prev.downloads.map((d) =>
            d.id === id ? { ...d, status: 'canceled' } : d
          ),
        }));
      } else {
        setVault((prev) => ({
          ...prev,
          downloads: prev.downloads.map((d) =>
            d.id === id
              ? {
                  ...d,
                  status: 'failed',
                  error: err instanceof Error ? err.message : 'Download failed',
                }
              : d
          ),
        }));
      }
    } finally {
      downloadControllersRef.current.delete(id);
    }
  }, []);

  const privateTabs = useMemo(() => tabs.filter((t) => t.isPrivate), [tabs]);
  const adsBlocked = useMemo(
    () => vault.shieldLog.filter((entry) => entry.category === 'ad').length,
    [vault.shieldLog]
  );
  const trackersBlocked = useMemo(
    () =>
      vault.shieldLog.filter(
        (entry) => entry.category === 'tracker' || entry.category === 'social'
      ).length,
    [vault.shieldLog]
  );
  const isWebPageActive = activeScreen === 'browser' && Boolean(activeTab?.url);
  const isHomeVisible =
    activeScreen === 'home' || (activeScreen === 'browser' && !activeTab?.url);

  if (activeScreen === 'welcome') {
    return (
      <div className="relative flex h-full w-full overflow-hidden bg-black">
        <WelcomeScreen
          theme={vault.theme}
          animation={vault.animation}
          onComplete={() => {
            setVault((prev) => ({ ...prev, onboardingComplete: true }));
            setActiveScreen(activeTab?.url ? 'browser' : 'home');
          }}
        />
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[var(--nx-bg)] text-[var(--nx-text)]">
      {/* Ambient Emerald Particle Field — paused on live webpages and on Home (which renders LiveDragonBackdrop) */}
      <ParticleCanvas
        enabled={vault.animation.particleBackground && !vault.animation.batterySaver}
        intensity={vault.animation.intensity}
        paused={isWebPageActive || isHomeVisible}
        isPrivate={activeTab?.isPrivate}
      />

      {/* Adaptive Desktop Left Rail + Main Vertical Browser Column */}
      <div className="relative z-10 flex h-full w-full flex-col lg:flex-row">
        <BrowserChromeLayoutWrapper
          activeScreen={activeScreen}
          activeTab={activeTab}
          tabCount={tabs.length}
          privateTabCount={privateTabs.length}
          shieldEnabled={vault.shield.enabled}
          aiEnabled={vault.privacy.aiEnabled}
          isBookmarked={isCurrentBookmarked}
          activeEngine={activeEngine}
          appIconStyle={vault.theme.appIconStyle}
          searchBarStyle={vault.theme.searchBarStyle}
          loadingStyle={vault.theme.loadingStyle}
          searchHistory={vault.searchHistory}
          bookmarks={vault.bookmarks}
          history={vault.history}
          hideChrome={isFullscreen && activeScreen === 'browser'}
          onNavigateUrl={(raw) => navigateTabToUrl(raw)}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onReloadOrStop={handleReloadOrStop}
          onToggleBookmark={handleToggleBookmark}
          onToggleReaderMode={() =>
            setTabs((prev) =>
              prev.map((t) => (t.id === activeTab.id ? { ...t, isReaderMode: !t.isReaderMode } : t))
            )
          }
          onOpenScreen={openScreen}
          onOpenSiteInfo={() => setSiteInfoOpen(true)}
          onOpenQrScanner={() => {
            setQrMode('scan');
            setQrOpen(true);
          }}
          onOpenPageMenu={() => setMenuOpen(true)}
        >
          {/* Active Screen Router */}
          {isHomeVisible && (
            <HomeScreen
              shortcuts={vault.shortcuts}
              history={vault.history}
              searchHistory={vault.searchHistory}
              searchEngines={vault.searchEngines}
              activeEngine={activeEngine}
              theme={vault.theme}
              animation={vault.animation}
              adsBlocked={adsBlocked}
              trackersBlocked={trackersBlocked}
              shieldEnabled={vault.shield.enabled}
              aiEnabled={vault.privacy.aiEnabled}
              isPrivate={activeTab.isPrivate}
              historyCount={vault.history.length}
              bookmarkCount={vault.bookmarks.length}
              downloadsCount={vault.downloads.length}
              offlineCount={vault.offlinePages.length}
              onNavigate={(raw) => navigateTabToUrl(raw)}
              onOpenSearch={handleOpenSearch}
              onSelectEngine={(id) => setVault((p) => ({ ...p, activeSearchEngineId: id }))}
              onAddShortcut={(title, url) =>
                setVault((p) => ({
                  ...p,
                  shortcuts: [
                    ...p.shortcuts,
                    {
                      id: `sc-${Date.now()}`,
                      title,
                      url,
                      letter: title.slice(0, 1).toUpperCase(),
                    },
                  ],
                }))
              }
              onRemoveShortcut={(id) =>
                setVault((p) => ({
                  ...p,
                  shortcuts: p.shortcuts.filter((s) => s.id !== id),
                }))
              }
              onToggleShield={() => {
                playDragonChime(vault.theme.soundEffects, 'shield');
                setVault((p) => ({
                  ...p,
                  shield: { ...p.shield, enabled: !p.shield.enabled },
                }));
              }}
              onAskAiFromHome={(question) => {
                setPendingAskPrompt(question);
                setActiveScreen('ai');
              }}
              onOpenScreen={openScreen}
              onOpenQrScanner={() => {
                setQrMode('scan');
                setQrOpen(true);
              }}
            />
          )}

          {activeScreen === 'search' && (
            <DragonSearchScreen
              initialQuery={searchQuery}
              initialCategory={searchCategory}
              searchNonce={searchNonce}
              safeSearch={vault.safeSearch}
              searchHistory={vault.searchHistory}
              providerStatus={searchProviders}
              language={vault.theme.language}
              isPrivate={activeTab.isPrivate}
              onChangeSafeSearch={(mode) => setVault((p) => ({ ...p, safeSearch: mode }))}
              onRecordSearch={recordSearchHistory}
              onDeleteSearchHistory={(id) =>
                setVault((p) => ({
                  ...p,
                  searchHistory: p.searchHistory.filter((item) => item.id !== id),
                }))
              }
              onClearSearchHistory={() => {
                setVault((p) => ({ ...p, searchHistory: [] }));
                showToast('Search history cleared');
              }}
              onOpenResultUrl={(url, options) => {
                if (options?.newTab) {
                  const next = createTab({ url, isPrivate: activeTab.isPrivate });
                  setTabs((prev) => [...prev, next]);
                  setActiveTabId(next.id);
                  setActiveScreen('browser');
                } else if (options?.splitScreen) {
                  const next = createTab({ url, isPrivate: activeTab.isPrivate });
                  setTabs((prev) => [...prev, next]);
                  setSplitTabId(next.id);
                  setActiveScreen('browser');
                } else {
                  navigateTabToUrl(url, activeTab.id);
                }
              }}
              onBookmarkResult={(title, url) => {
                setVault((p) => ({
                  ...p,
                  bookmarks: p.bookmarks.some((b) => b.url === url)
                    ? p.bookmarks
                    : [
                        {
                          id: `bm-${Date.now()}`,
                          title,
                          url,
                          folder: 'General',
                          createdAt: Date.now(),
                        },
                        ...p.bookmarks,
                      ],
                }));
                showToast('Bookmarked search result');
              }}
              onOpenQrScanner={() => {
                setQrMode('scan');
                setQrOpen(true);
              }}
            />
          )}

          {activeScreen === 'browser' && activeTab.url && (
            <WebViewStage
              tab={activeTab}
              splitTab={splitTab}
              shield={vault.shield}
              theme={vault.theme}
              aiEnabled={vault.privacy.aiEnabled}
              findBarOpen={findBarOpen}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
              onCloseFindBar={() => setFindBarOpen(false)}
              onNavigateInTab={(url, targetId) => navigateTabToUrl(url, targetId)}
              onIframeLoadComplete={handleIframeLoadComplete}
              onPageReadyMeta={handlePageReadyMeta}
              onPopupBlocked={handlePopupBlocked}
              onDownloadUrl={handleStartDownload}
              onExplainSelection={(text) => {
                setPendingExplainText(text);
                setActiveScreen('ai');
              }}
              onSavePageOffline={handleSavePageOffline}
              onToggleSplitScreen={handleToggleSplitScreen}
              onSwapSplitTabs={handleSwapSplitTabs}
              onToggleReaderMode={() =>
                setTabs((prev) =>
                  prev.map((t) =>
                    t.id === activeTab.id ? { ...t, isReaderMode: !t.isReaderMode } : t
                  )
                )
              }
              onToggleDesktopMode={() => {
                const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
                setTabs((prev) =>
                  prev.map((t) =>
                    t.id === activeTab.id
                      ? { ...t, isDesktopMode: !t.isDesktopMode, isLoading: true, requestId: reqId }
                      : t
                  )
                );
              }}
              onSharePage={handleSharePage}
              onReload={handleReloadOrStop}
            />
          )}

          {activeScreen === 'command-center' && (
            <CommandCenterScreen
              vault={vault}
              tabs={tabs}
              activeTab={activeTab}
              activeProfile={activeProfile}
              splitScreenActive={Boolean(splitTab)}
              onNavigateScreen={openScreen}
              onOpenQrTools={() => {
                setQrMode(activeTab.url ? 'generate' : 'scan');
                setQrOpen(true);
              }}
              onToggleShield={() => {
                playDragonChime(vault.theme.soundEffects, 'shield');
                setVault((p) => ({
                  ...p,
                  shield: { ...p.shield, enabled: !p.shield.enabled },
                }));
              }}
              onToggleBatterySaver={() =>
                setVault((p) => ({
                  ...p,
                  animation: { ...p.animation, batterySaver: !p.animation.batterySaver },
                }))
              }
              onToggleDataSaver={() =>
                setVault((p) => ({
                  ...p,
                  shield: { ...p.shield, dataSaver: !p.shield.dataSaver },
                }))
              }
              onToggleAiEnabled={() =>
                setVault((p) => ({
                  ...p,
                  privacy: { ...p.privacy, aiEnabled: !p.privacy.aiEnabled },
                }))
              }
              onToggleSplitScreen={handleToggleSplitScreen}
              onNewPrivateTab={() => handleNewTab(true)}
              theme={vault.theme}
              animation={vault.animation}
            />
          )}

          {activeScreen === 'productivity' && (
            <ProductivityScreen
              vault={vault}
              activeTab={activeTab}
              onOpenUrl={(url) => navigateTabToUrl(url)}
              onSaveCurrentPageOffline={() => handleSavePageOffline(activeTab)}
              onToggleOfflineRead={(id) =>
                setVault((p) => ({
                  ...p,
                  offlinePages: p.offlinePages.map((item) =>
                    item.id === id ? { ...item, isRead: !item.isRead } : item
                  ),
                }))
              }
              onDeleteOfflinePage={(id) =>
                setVault((p) => ({
                  ...p,
                  offlinePages: p.offlinePages.filter((item) => item.id !== id),
                }))
              }
              onCreateNote={handleCreateNote}
              onUpdateNote={(id, patch) =>
                setVault((p) => ({
                  ...p,
                  notes: p.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
                }))
              }
              onDeleteNote={(id) =>
                setVault((p) => ({
                  ...p,
                  notes: p.notes.filter((n) => n.id !== id),
                }))
              }
              onSwitchProfile={handleSwitchProfile}
              onCreateProfile={handleCreateProfile}
              onClearHistory={() => {
                setVault((p) => ({ ...p, history: [] }));
                showToast('Browsing history cleared');
              }}
              onClearShieldLog={() => {
                setVault((p) => ({ ...p, shieldLog: [] }));
                showToast('Shield log reset');
              }}
              onClearOfflinePages={() => {
                setVault((p) => ({ ...p, offlinePages: [] }));
                showToast('Offline pages cleared');
              }}
            />
          )}

          {activeScreen === 'tabs' && (
            <TabManager3D
              tabs={tabs}
              activeTabId={activeTab.id}
              splitTabId={splitTabId}
              tabGroups={vault.tabGroups}
              recentlyClosed={recentlyClosed}
              tab3DTransitions={vault.animation.tab3DTransitions}
              intensity={vault.animation.intensity}
              onSelectTab={handleSelectTab}
              onCloseTab={handleCloseTab}
              onCloseAllTabs={handleCloseAllTabs}
              onDuplicateTab={handleDuplicateTab}
              onOpenInSplitScreen={handleOpenInSplitScreen}
              onNewTab={handleNewTab}
              onRestoreClosedTab={(closed) => {
                const restored = createTab({
                  url: closed.url,
                  title: closed.title,
                  groupId: closed.groupId,
                });
                setTabs((prev) => [...prev, restored]);
                setRecentlyClosed((prev) => prev.filter((c) => c.id !== closed.id));
                setActiveTabId(restored.id);
                setActiveScreen('browser');
              }}
              onSuspendBackgroundTabs={() => {
                let suspendedCount = 0;
                setTabs((prev) =>
                  prev.map((t) => {
                    if (t.id !== activeTab.id && t.url && !t.isSuspended) {
                      suspendedCount += 1;
                      return { ...t, isSuspended: true };
                    }
                    return t;
                  })
                );
                showToast(
                  suspendedCount > 0
                    ? `Suspended ${suspendedCount} background ${suspendedCount === 1 ? 'tab' : 'tabs'} to free memory`
                    : 'No inactive background tabs to suspend'
                );
              }}
              onAssignTabGroup={(tabId, groupId) =>
                setTabs((prev) => prev.map((t) => (t.id === tabId ? { ...t, groupId } : t)))
              }
              onOpenGroupManager={() => setActiveScreen('tab-groups')}
            />
          )}

          {activeScreen === 'tab-groups' && (
            <TabGroupManager
              groups={vault.tabGroups}
              tabs={tabs}
              onCreateGroup={(name, color) => {
                const group: TabGroup = {
                  id: `grp-${Date.now()}`,
                  name,
                  color,
                  collapsed: false,
                };
                setVault((p) => ({ ...p, tabGroups: [...p.tabGroups, group] }));
              }}
              onDeleteGroup={(id) => {
                setVault((p) => ({ ...p, tabGroups: p.tabGroups.filter((g) => g.id !== id) }));
                setTabs((prev) =>
                  prev.map((t) => (t.groupId === id ? { ...t, groupId: null } : t))
                );
              }}
              onRenameGroup={(id, name) =>
                setVault((p) => ({
                  ...p,
                  tabGroups: p.tabGroups.map((g) => (g.id === id ? { ...g, name } : g)),
                }))
              }
              onOpenNewTabInGroup={(groupId) => handleNewTab(false, groupId)}
              onSelectTab={handleSelectTab}
              onBack={() => setActiveScreen('tabs')}
            />
          )}

          {activeScreen === 'ai' && (
            <NeonAiScreen
              activeTab={activeTab}
              allTabs={tabs}
              aiAvailable={aiAvailable}
              aiEnabled={vault.privacy.aiEnabled}
              pendingExplainText={pendingExplainText}
              pendingAskPrompt={pendingAskPrompt}
              pendingTranslateTrigger={pendingTranslateTrigger}
              onClearPendingExplain={() => setPendingExplainText('')}
              onClearPendingAsk={() => setPendingAskPrompt('')}
              onRunSearchQuery={(q) => navigateTabToUrl(q)}
              onToggleAiEnabled={(enabled) =>
                setVault((p) => ({ ...p, privacy: { ...p.privacy, aiEnabled: enabled } }))
              }
              onSaveAnswerToNote={handleCreateNote}
            />
          )}

          {activeScreen === 'shield' && (
            <NeonShieldScreen
              shield={vault.shield}
              shieldLog={vault.shieldLog}
              currentUrl={activeTab.url}
              builtInRuleCount={builtInRuleCount}
              onUpdateShield={(shield) => setVault((p) => ({ ...p, shield }))}
              onClearShieldLog={() => setVault((p) => ({ ...p, shieldLog: [] }))}
            />
          )}

          {activeScreen === 'bookmarks' && (
            <BookmarksScreen
              bookmarks={vault.bookmarks}
              folders={vault.bookmarkFolders}
              onOpenUrl={(url) => navigateTabToUrl(url)}
              onAddBookmark={(title, url, folder) =>
                setVault((p) => ({
                  ...p,
                  bookmarks: [
                    { id: `bm-${Date.now()}`, title, url, folder, createdAt: Date.now() },
                    ...p.bookmarks,
                  ],
                }))
              }
              onEditBookmark={(id, patch) => {
                setVault((p) => ({
                  ...p,
                  bookmarks: p.bookmarks.map((b) => (b.id === id ? { ...b, ...patch } : b)),
                }));
                showToast('Bookmark updated');
              }}
              onDeleteBookmark={(id) =>
                setVault((p) => ({
                  ...p,
                  bookmarks: p.bookmarks.filter((b) => b.id !== id),
                }))
              }
              onAddFolder={(name) =>
                setVault((p) => ({
                  ...p,
                  bookmarkFolders: p.bookmarkFolders.includes(name)
                    ? p.bookmarkFolders
                    : [...p.bookmarkFolders, name],
                }))
              }
              onImportBookmarks={(items) =>
                setVault((p) => ({
                  ...p,
                  bookmarks: [...items, ...p.bookmarks],
                  bookmarkFolders: p.bookmarkFolders.includes('Imported')
                    ? p.bookmarkFolders
                    : [...p.bookmarkFolders, 'Imported'],
                }))
              }
            />
          )}

          {activeScreen === 'history' && (
            <HistoryScreen
              history={vault.history}
              onOpenUrl={handleOpenUrlInNewOrActiveTab}
              onDeleteEntry={(id) =>
                setVault((p) => ({ ...p, history: p.history.filter((h) => h.id !== id) }))
              }
              onClearHistory={() => setVault((p) => ({ ...p, history: [] }))}
            />
          )}

          {activeScreen === 'downloads' && (
            <DownloadsScreen
              downloads={vault.downloads}
              sessionFileUrls={sessionDownloadUrls}
              onOpenInBrowser={(url) => navigateTabToUrl(url)}
              onStartDownload={handleStartDownload}
              onCancelDownload={handleCancelDownload}
              onRemoveDownload={(id) =>
                setVault((p) => ({ ...p, downloads: p.downloads.filter((d) => d.id !== id) }))
              }
              onClearDownloads={() => setVault((p) => ({ ...p, downloads: [] }))}
            />
          )}

          {activeScreen === 'private' && (
            <PrivateScreen
              privateTabs={privateTabs}
              onOpenNewPrivateTab={() => handleNewTab(true)}
              onSelectTab={handleSelectTab}
              onBurnAllPrivateTabs={() => {
                const remaining = tabs.filter((t) => !t.isPrivate);
                const finalTabs = remaining.length > 0 ? remaining : [createTab()];
                setTabs(finalTabs);
                if (splitTabId && !finalTabs.some((t) => t.id === splitTabId)) {
                  setSplitTabId(null);
                }
                if (!finalTabs.some((t) => t.id === activeTabId)) {
                  setActiveTabId(finalTabs[finalTabs.length - 1].id);
                }
                showToast('All private tabs burned');
              }}
            />
          )}

          {activeScreen === 'settings' && (
            <SettingsHubScreen
              activeEngineName={activeEngine.name}
              themePresetLabel={vault.theme.preset.replace('-', ' ')}
              animationIntensity={vault.animation.intensity}
              shieldEnabled={vault.shield.enabled}
              activeProfileName={activeProfile.name}
              languageLabel={
                SUPPORTED_LANGUAGES.find((l) => l.code === vault.theme.language)?.nativeLabel ||
                'English'
              }
              onNavigateScreen={openScreen}
            />
          )}

          {activeScreen === 'search-engines' && (
            <SearchEngineManagerScreen
              engines={vault.searchEngines}
              activeId={vault.activeSearchEngineId}
              searchProviders={searchProviders}
              onSelect={(id) => setVault((p) => ({ ...p, activeSearchEngineId: id }))}
              onAddCustom={(name, searchUrlTemplate) =>
                setVault((p) => ({
                  ...p,
                  searchEngines: [
                    ...p.searchEngines,
                    {
                      id: `custom-${Date.now()}`,
                      name,
                      searchUrlTemplate,
                      homepage: searchUrlTemplate.split('?')[0],
                      isCustom: true,
                    },
                  ],
                }))
              }
              onRemoveCustom={(id) =>
                setVault((p) => ({
                  ...p,
                  searchEngines: p.searchEngines.filter((e) => e.id !== id),
                  activeSearchEngineId:
                    p.activeSearchEngineId === id ? 'green-dragon' : p.activeSearchEngineId,
                }))
              }
              onBack={() => setActiveScreen('settings')}
            />
          )}

          {activeScreen === 'permissions' && (
            <WebsitePermissionsScreen
              permissions={vault.sitePermissions}
              currentUrl={activeTab.url}
              onUpsertPermission={(record: SitePermissionRecord) =>
                setVault((p) => {
                  const exists = p.sitePermissions.some((s) => s.host === record.host);
                  return {
                    ...p,
                    sitePermissions: exists
                      ? p.sitePermissions.map((s) => (s.host === record.host ? record : s))
                      : [record, ...p.sitePermissions],
                  };
                })
              }
              onRemovePermission={(host) =>
                setVault((p) => ({
                  ...p,
                  sitePermissions: p.sitePermissions.filter((s) => s.host !== host),
                }))
              }
              onBack={() => setActiveScreen('settings')}
            />
          )}

          {activeScreen === 'theme-studio' && (
            <ThemeStudioScreen
              theme={vault.theme}
              animation={vault.animation}
              onUpdateTheme={(theme) => setVault((p) => ({ ...p, theme }))}
              onUpdateAnimation={(animation) => setVault((p) => ({ ...p, animation }))}
              onBack={() => setActiveScreen('settings')}
            />
          )}

          {activeScreen === 'animation-settings' && (
            <AnimationSettingsScreen
              animation={vault.animation}
              onUpdateAnimation={(animation) => setVault((p) => ({ ...p, animation }))}
              onBack={() => setActiveScreen('settings')}
            />
          )}

          {activeScreen === 'privacy-settings' && (
            <PrivacySettingsScreen
              privacy={vault.privacy}
              vaultState={vault}
              onUpdatePrivacy={(privacy) => setVault((p) => ({ ...p, privacy }))}
              onClearAllBrowsingData={() =>
                setVault((p) => ({
                  ...p,
                  history: [],
                  downloads: [],
                  shieldLog: [],
                }))
              }
              onRestoreVaultBackup={(backup) => setVault(backup)}
              onBack={() => setActiveScreen('settings')}
            />
          )}

          {activeScreen === 'about' && (
            <AboutNeonXScreen
              intensity={vault.animation.intensity}
              appIconStyle={vault.theme.appIconStyle}
              onReplayOnboarding={() => setActiveScreen('welcome')}
              onBack={() => setActiveScreen('settings')}
            />
          )}
        </BrowserChromeLayoutWrapper>
      </div>

      {/* Mobile Ergonomic Bottom Thumb Dock (hidden during fullscreen browsing) */}
      {!(isFullscreen && activeScreen === 'browser') && (
        <MobileThumbDock
          activeScreen={activeScreen}
          activeTab={activeTab}
          tabCount={tabs.length}
          aiEnabled={vault.privacy.aiEnabled}
          appIconStyle={vault.theme.appIconStyle}
          onGoBack={handleGoBack}
          onGoForward={handleGoForward}
          onOpenScreen={openScreen}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {/* Modals & Sheets */}
      <QrScannerModal
        open={qrOpen}
        currentUrl={activeTab.url}
        initialMode={qrMode}
        onClose={() => setQrOpen(false)}
        onDetectedUrl={(val) => navigateTabToUrl(val)}
      />

      <SiteInfoModal
        open={siteInfoOpen}
        tab={activeTab}
        shield={vault.shield}
        privacy={vault.privacy}
        onClose={() => setSiteInfoOpen(false)}
        onToggleWhitelistHost={(host) => {
          setVault((prev) => {
            const exists = prev.shield.whitelist.some(
              (h) => h.toLowerCase() === host.toLowerCase()
            );
            return {
              ...prev,
              shield: {
                ...prev.shield,
                whitelist: exists
                  ? prev.shield.whitelist.filter((h) => h.toLowerCase() !== host.toLowerCase())
                  : [host, ...prev.shield.whitelist],
              },
            };
          });
        }}
        onOpenPermissions={() => {
          setSiteInfoOpen(false);
          setActiveScreen('permissions');
        }}
        onSaveOffline={() => {
          setSiteInfoOpen(false);
          handleSavePageOffline(activeTab);
        }}
        onOpenQrShare={() => {
          setSiteInfoOpen(false);
          setQrMode('generate');
          setQrOpen(true);
        }}
      />

      <BrowserMenuSheet
        open={menuOpen}
        activeTab={activeTab}
        isBookmarked={isCurrentBookmarked}
        aiEnabled={vault.privacy.aiEnabled}
        themePreset={vault.theme.preset}
        splitScreenActive={Boolean(splitTab)}
        isFullscreen={isFullscreen}
        onClose={() => setMenuOpen(false)}
        onOpenScreen={openScreen}
        onNewTab={handleNewTab}
        onDuplicateActiveTab={() => handleDuplicateTab(activeTab.id)}
        onToggleSplitScreen={handleToggleSplitScreen}
        onToggleFullscreen={handleToggleFullscreen}
        onSavePageOffline={() => handleSavePageOffline(activeTab)}
        onToggleBookmark={handleToggleBookmark}
        onToggleDesktopMode={() => {
          const reqId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
          setTabs((prev) =>
            prev.map((t) =>
              t.id === activeTab.id
                ? { ...t, isDesktopMode: !t.isDesktopMode, isLoading: true, requestId: reqId }
                : t
            )
          );
        }}
        onToggleReaderMode={() =>
          setTabs((prev) =>
            prev.map((t) => (t.id === activeTab.id ? { ...t, isReaderMode: !t.isReaderMode } : t))
          )
        }
        onToggleNightAmoled={() =>
          setVault((p) => ({
            ...p,
            theme: {
              ...p.theme,
              preset: p.theme.preset === 'amoled-green' ? 'deep-emerald' : 'amoled-green',
            },
          }))
        }
        onTranslateCurrentPage={() => {
          setPendingTranslateTrigger((n) => n + 1);
          setActiveScreen('ai');
        }}
        onOpenFindInPage={() => {
          setActiveScreen('browser');
          setFindBarOpen(true);
        }}
        onOpenQrTools={() => {
          setQrMode(activeTab.url ? 'generate' : 'scan');
          setQrOpen(true);
        }}
        onSharePage={handleSharePage}
      />

      {/* Subtle Toast Notice */}
      {toast && (
        <div
          role="status"
          className="nx-glass fixed bottom-18 left-1/2 z-50 -translate-x-1/2 rounded-2xl px-4 py-2.5 text-xs font-medium text-emerald-200 shadow-2xl lg:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

interface WrapperProps {
  children: React.ReactNode;
  activeScreen: ScreenId;
  activeTab: BrowserTab;
  tabCount: number;
  privateTabCount: number;
  shieldEnabled: boolean;
  aiEnabled: boolean;
  isBookmarked: boolean;
  activeEngine: NeonVaultState['searchEngines'][number];
  appIconStyle: AppIconStyle;
  searchBarStyle: SearchBarStyle;
  loadingStyle: LoadingStyle;
  searchHistory: NeonVaultState['searchHistory'];
  bookmarks: NeonVaultState['bookmarks'];
  history: NeonVaultState['history'];
  hideChrome?: boolean;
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

function BrowserChromeLayoutWrapper({ children, hideChrome = false, ...chromeProps }: WrapperProps) {
  return (
    <div className="flex h-full w-full flex-col lg:flex-row">
      {!hideChrome && (
        <DesktopNavRail
          activeScreen={chromeProps.activeScreen}
          activeTab={chromeProps.activeTab}
          tabCount={chromeProps.tabCount}
          privateTabCount={chromeProps.privateTabCount}
          aiEnabled={chromeProps.aiEnabled}
          appIconStyle={chromeProps.appIconStyle}
          onOpenScreen={chromeProps.onOpenScreen}
        />
      )}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {!hideChrome && (
          <TopBrowserBar
            activeScreen={chromeProps.activeScreen}
            activeTab={chromeProps.activeTab}
            shieldEnabled={chromeProps.shieldEnabled}
            isBookmarked={chromeProps.isBookmarked}
            activeEngine={chromeProps.activeEngine}
            searchBarStyle={chromeProps.searchBarStyle}
            loadingStyle={chromeProps.loadingStyle}
            searchHistory={chromeProps.searchHistory}
            bookmarks={chromeProps.bookmarks}
            history={chromeProps.history}
            onNavigateUrl={chromeProps.onNavigateUrl}
            onGoBack={chromeProps.onGoBack}
            onGoForward={chromeProps.onGoForward}
            onReloadOrStop={chromeProps.onReloadOrStop}
            onToggleBookmark={chromeProps.onToggleBookmark}
            onToggleReaderMode={chromeProps.onToggleReaderMode}
            onOpenScreen={chromeProps.onOpenScreen}
            onOpenSiteInfo={chromeProps.onOpenSiteInfo}
            onOpenQrScanner={chromeProps.onOpenQrScanner}
            onOpenPageMenu={chromeProps.onOpenPageMenu}
          />
        )}
        <main className="relative min-h-0 flex-1 overflow-hidden">{children}</main>
      </div>
    </div>
  );
}
