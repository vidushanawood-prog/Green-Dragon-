export type ScreenId =
  | 'welcome'
  | 'home'
  | 'search'
  | 'browser'
  | 'command-center'
  | 'tabs'
  | 'tab-groups'
  | 'ai'
  | 'shield'
  | 'bookmarks'
  | 'history'
  | 'downloads'
  | 'productivity'
  | 'private'
  | 'settings'
  | 'search-engines'
  | 'permissions'
  | 'theme-studio'
  | 'animation-settings'
  | 'privacy-settings'
  | 'about';

export type AnimationIntensity = 'off' | 'subtle' | 'balanced' | 'extreme';
export type DragonQuality = 'low' | 'medium' | 'high';
export type ThemePresetId = 'amoled-green' | 'deep-emerald' | 'cyber-jade' | 'silver-obsidian';
export type AccentColorId = 'emerald' | 'jade' | 'mint' | 'forest-gold' | 'silver';
export type LanguageCode = 'en' | 'es' | 'fr' | 'de' | 'ja' | 'hi' | 'si';
export type SearchBarStyle = 'holographic-pill' | 'cyber-blade' | 'minimal-obsidian';
export type InterfaceLayout = 'balanced' | 'compact' | 'command-focus';
export type AppIconStyle = 'dragon-eye' | 'emerald-crest' | 'obsidian-fang';
export type LoadingStyle = 'dragon-pulse' | 'emerald-beam' | 'minimal-line';
export type SearchCategory = 'web' | 'images' | 'videos' | 'news';
export type SafeSearchMode = 'off' | 'moderate' | 'strict';

export interface SearchHistoryItem {
  id: string;
  query: string;
  category: SearchCategory;
  searchedAt: number;
}

export interface CategoryProviderStatus {
  supported: boolean;
  activeProvider: string | null;
  requiresConfig: string | null;
}

export interface GoogleSearchStatus {
  googleCustomSearchConfigured: boolean;
  googleSearchGroundingConfigured: boolean;
  youtubeDataApiConfigured: boolean;
  categories: Record<SearchCategory, CategoryProviderStatus>;
}

export interface BlockedEntry {
  domain: string;
  url: string;
  category: 'ad' | 'tracker' | 'social' | 'popup' | 'custom';
  resourceType: 'script' | 'iframe' | 'image' | 'link' | 'element';
  rule: string;
  pageHost?: string;
  timestamp?: number;
}

export interface ReaderBlock {
  type: 'h2' | 'h3' | 'p' | 'blockquote' | 'li';
  text: string;
}

export interface ExtractedPage {
  title: string;
  description: string;
  siteName: string;
  favicon: string;
  leadImage: string;
  blocks: ReaderBlock[];
  plainText: string;
  wordCount: number;
  readingMinutes: number;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  favicon: string;
  isPrivate: boolean;
  groupId: string | null;
  historyStack: string[];
  historyIndex: number;
  isLoading: boolean;
  isHttps: boolean;
  isDesktopMode: boolean;
  isReaderMode: boolean;
  isSuspended: boolean;
  lastActiveAt: number;
  requestId: string;
  blockedOnPage: BlockedEntry[];
  extracted?: ExtractedPage;
  hasMedia?: boolean;
  error?: string | null;
}

export interface TabGroup {
  id: string;
  name: string;
  color: 'emerald' | 'lime' | 'teal' | 'silver' | 'amber';
  collapsed: boolean;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export interface ShortcutItem {
  id: string;
  title: string;
  url: string;
  letter: string;
}

export interface OfflinePageItem {
  id: string;
  title: string;
  url: string;
  savedAt: number;
  extracted: ExtractedPage;
  isRead: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  sourceUrl?: string;
  pinned: boolean;
  updatedAt: number;
}

export interface BrowserProfile {
  id: string;
  name: string;
  accent: 'emerald' | 'lime' | 'teal' | 'silver';
  createdAt: number;
}

export interface DownloadItem {
  id: string;
  filename: string;
  url: string;
  status: 'queued' | 'downloading' | 'paused' | 'completed' | 'failed' | 'canceled';
  receivedBytes: number;
  totalBytes: number;
  startedAt: number;
  error?: string;
}

export interface SearchEngineConfig {
  id: string;
  name: string;
  searchUrlTemplate: string; // uses %s, or 'greendragon://search?q=%s' for native GREEN DRAGON Search
  homepage: string;
  isCustom?: boolean;
}

export type PermissionValue = 'ask' | 'allow' | 'block';

export interface SitePermissionRecord {
  host: string;
  camera: PermissionValue;
  microphone: PermissionValue;
  location: PermissionValue;
  notifications: PermissionValue;
  popups: PermissionValue;
  cookies: PermissionValue;
  shieldOverride: 'default' | 'enabled' | 'whitelisted';
}

export interface ShieldSettings {
  enabled: boolean;
  blockAds: boolean;
  blockTrackers: boolean;
  blockThirdParty: boolean;
  blockPopups: boolean;
  safeBrowsing: boolean;
  dataSaver: boolean;
  whitelist: string[];
  customRules: string[];
}

export interface ThemeSettings {
  preset: ThemePresetId;
  accentColor: AccentColorId;
  wallpaperId: string;
  customWallpaperUrl: string;
  glowIntensity: number; // 0 to 100
  fontSizeScale: number; // 0.85 to 1.25
  readerFont: 'sans' | 'serif' | 'mono';
  searchBarStyle: SearchBarStyle;
  interfaceLayout: InterfaceLayout;
  appIconStyle: AppIconStyle;
  loadingStyle: LoadingStyle;
  soundEffects: boolean;
  highContrast: boolean;
  showClockWidget: boolean;
  showRecentSites: boolean;
  showHomeWidgets: boolean;
  language: LanguageCode;
}

export interface AnimationSettings {
  intensity: AnimationIntensity;
  dragonQuality: DragonQuality;
  dragonIntensity: number; // 0 to 100
  batterySaver: boolean;
  pauseWhenInactive: boolean;
  respectReducedMotion: boolean;
  particleBackground: boolean;
  tab3DTransitions: boolean;
}

export interface PrivacySettings {
  cookiePolicy: 'standard' | 'block-third-party' | 'block-all';
  restoreSessionOnLaunch: boolean;
  clearHistoryOnExit: boolean;
  aiEnabled: boolean;
  suspendInactiveTabsMinutes: number;
  syncIncludeHistory: boolean;
}

export interface SuspiciousUrlWarning {
  level: 'caution' | 'high';
  reasons: string[];
}

export interface NeonVaultState {
  onboardingComplete: boolean;
  activeProfileId: string;
  profiles: BrowserProfile[];
  shortcuts: ShortcutItem[];
  bookmarks: BookmarkItem[];
  bookmarkFolders: string[];
  history: HistoryEntry[];
  searchHistory: SearchHistoryItem[];
  safeSearch: SafeSearchMode;
  downloads: DownloadItem[];
  offlinePages: OfflinePageItem[];
  notes: NoteItem[];
  tabGroups: TabGroup[];
  searchEngines: SearchEngineConfig[];
  activeSearchEngineId: string;
  sitePermissions: SitePermissionRecord[];
  shield: ShieldSettings;
  shieldLog: BlockedEntry[];
  theme: ThemeSettings;
  animation: AnimationSettings;
  privacy: PrivacySettings;
  savedSessionTabs: Array<{
    id: string;
    title: string;
    url: string;
    groupId: string | null;
    isDesktopMode: boolean;
  }>;
}
