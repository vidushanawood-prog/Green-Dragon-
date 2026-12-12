import type {
  NeonVaultState,
  SearchEngineConfig,
  ShortcutItem,
  SuspiciousUrlWarning,
} from '../types/browser';

const VAULT_STORAGE_PREFIX = 'greendragon_vault_v2';
const LEGACY_VAULT_KEY = 'neonx_vault_v1';
const ACTIVE_PROFILE_KEY = 'greendragon_active_profile';

export const DEFAULT_SEARCH_ENGINES: SearchEngineConfig[] = [
  {
    id: 'green-dragon',
    name: 'GREEN DRAGON Search',
    searchUrlTemplate: 'greendragon://search?q=%s',
    homepage: 'greendragon://search',
  },
  {
    id: 'google',
    name: 'Google',
    searchUrlTemplate: 'https://www.google.com/search?q=%s',
    homepage: 'https://www.google.com',
  },
  {
    id: 'wikipedia',
    name: 'Wikipedia',
    searchUrlTemplate: 'https://en.wikipedia.org/w/index.php?search=%s',
    homepage: 'https://en.wikipedia.org',
  },
  {
    id: 'bing',
    name: 'Bing',
    searchUrlTemplate: 'https://www.bing.com/search?q=%s',
    homepage: 'https://www.bing.com',
  },
  {
    id: 'brave',
    name: 'Brave Search',
    searchUrlTemplate: 'https://search.brave.com/search?q=%s',
    homepage: 'https://search.brave.com',
  },
];

export const DEFAULT_SHORTCUTS: ShortcutItem[] = [
  { id: 'sc-wiki', title: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Main_Page', letter: 'W' },
  { id: 'sc-hn', title: 'Hacker News', url: 'https://news.ycombinator.com', letter: 'Y' },
  { id: 'sc-arxiv', title: 'arXiv', url: 'https://arxiv.org', letter: 'A' },
  { id: 'sc-mdn', title: 'MDN Docs', url: 'https://developer.mozilla.org/en-US/', letter: 'M' },
  { id: 'sc-gh', title: 'GitHub', url: 'https://github.com/explore', letter: 'G' },
  { id: 'sc-npr', title: 'NPR Text', url: 'https://text.npr.org', letter: 'N' },
];

export function createDefaultVaultState(profileId = 'default'): NeonVaultState {
  return {
    onboardingComplete: false,
    activeProfileId: profileId,
    profiles: [
      { id: 'default', name: 'Personal', accent: 'emerald', createdAt: Date.now() - 86400000 },
      { id: 'work', name: 'Work & Dev', accent: 'lime', createdAt: Date.now() - 43200000 },
    ],
    shortcuts: DEFAULT_SHORTCUTS,
    bookmarks: [
      {
        id: 'bm-1',
        title: 'Wikipedia — Free Encyclopedia',
        url: 'https://en.wikipedia.org/wiki/Main_Page',
        folder: 'Reference',
        createdAt: Date.now() - 86400000,
      },
      {
        id: 'bm-2',
        title: 'MDN Web Docs',
        url: 'https://developer.mozilla.org/en-US/',
        folder: 'Engineering',
        createdAt: Date.now() - 43200000,
      },
      {
        id: 'bm-3',
        title: 'Hacker News',
        url: 'https://news.ycombinator.com',
        folder: 'Reading',
        createdAt: Date.now() - 21600000,
      },
    ],
    bookmarkFolders: ['General', 'Reference', 'Engineering', 'Reading'],
    history: [],
    searchHistory: [],
    safeSearch: 'moderate',
    downloads: [],
    offlinePages: [],
    notes: [],
    tabGroups: [
      { id: 'grp-research', name: 'Research', color: 'emerald', collapsed: false },
      { id: 'grp-dev', name: 'Engineering', color: 'lime', collapsed: false },
    ],
    searchEngines: DEFAULT_SEARCH_ENGINES,
    activeSearchEngineId: 'green-dragon',
    sitePermissions: [],
    shield: {
      enabled: true,
      blockAds: true,
      blockTrackers: true,
      blockThirdParty: true,
      blockPopups: true,
      safeBrowsing: true,
      dataSaver: false,
      whitelist: [],
      customRules: [],
    },
    shieldLog: [],
    theme: {
      preset: 'amoled-green',
      accentColor: 'emerald',
      wallpaperId: 'dragon-eye-live',
      customWallpaperUrl: '',
      glowIntensity: 75,
      fontSizeScale: 1,
      readerFont: 'sans',
      searchBarStyle: 'holographic-pill',
      interfaceLayout: 'balanced',
      appIconStyle: 'dragon-eye',
      loadingStyle: 'dragon-pulse',
      soundEffects: false,
      highContrast: false,
      showClockWidget: true,
      showRecentSites: true,
      showHomeWidgets: true,
      language: 'en',
    },
    animation: {
      intensity: 'balanced',
      dragonQuality: 'high',
      dragonIntensity: 80,
      batterySaver: false,
      pauseWhenInactive: true,
      respectReducedMotion: true,
      particleBackground: true,
      tab3DTransitions: true,
    },
    privacy: {
      cookiePolicy: 'block-third-party',
      restoreSessionOnLaunch: true,
      clearHistoryOnExit: false,
      aiEnabled: true,
      suspendInactiveTabsMinutes: 15,
      syncIncludeHistory: false,
    },
    savedSessionTabs: [],
  };
}

function getStorageKey(profileId: string): string {
  return profileId === 'default'
    ? VAULT_STORAGE_PREFIX
    : `${VAULT_STORAGE_PREFIX}_${profileId}`;
}

export function getSavedActiveProfileId(): string {
  try {
    return window.localStorage.getItem(ACTIVE_PROFILE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export function loadVaultState(profileId?: string): NeonVaultState {
  const targetProfile = profileId || getSavedActiveProfileId();
  const defaults = createDefaultVaultState(targetProfile);
  try {
    const key = getStorageKey(targetProfile);
    let raw = window.localStorage.getItem(key);
    let migratedFromLegacy = false;
    if (!raw && targetProfile === 'default') {
      raw = window.localStorage.getItem(LEGACY_VAULT_KEY);
      migratedFromLegacy = Boolean(raw);
    }
    if (!raw) return defaults;

    const parsed = JSON.parse(raw) as Partial<NeonVaultState>;
    const mergedTheme = {
      ...defaults.theme,
      ...(parsed.theme ?? {}),
    };
    // Upgrade legacy default wallpaper to the new signature Dragon Eye Live wallpaper
    if (migratedFromLegacy && (!parsed.theme?.wallpaperId || parsed.theme.wallpaperId === 'cosmic-emerald')) {
      mergedTheme.wallpaperId = 'dragon-eye-live';
    }

    const existingEngines =
      Array.isArray(parsed.searchEngines) && parsed.searchEngines.length > 0
        ? parsed.searchEngines.filter((e) => e.id !== 'duckduckgo' || Boolean(e.isCustom))
        : defaults.searchEngines;
    const hasDragonEngine = existingEngines.some((e) => e.id === 'green-dragon');
    const mergedEngines = hasDragonEngine
      ? existingEngines
      : [DEFAULT_SEARCH_ENGINES[0], ...existingEngines];

    const migratedShortcuts = Array.isArray(parsed.shortcuts)
      ? parsed.shortcuts.map((sc) =>
          sc.id === 'sc-ddg'
            ? { id: 'sc-arxiv', title: 'arXiv', url: 'https://arxiv.org', letter: 'A' }
            : sc
        )
      : defaults.shortcuts;

    const requestedActiveId =
      parsed.activeSearchEngineId === 'duckduckgo'
        ? 'green-dragon'
        : parsed.activeSearchEngineId;

    return {
      ...defaults,
      ...parsed,
      shortcuts: migratedShortcuts,
      activeProfileId: targetProfile,
      profiles:
        Array.isArray(parsed.profiles) && parsed.profiles.length > 0
          ? parsed.profiles
          : defaults.profiles,
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
      safeSearch: parsed.safeSearch ?? 'moderate',
      offlinePages: Array.isArray(parsed.offlinePages) ? parsed.offlinePages : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      shield: { ...defaults.shield, ...(parsed.shield ?? {}) },
      theme: mergedTheme,
      animation: { ...defaults.animation, ...(parsed.animation ?? {}) },
      privacy: { ...defaults.privacy, ...(parsed.privacy ?? {}) },
      searchEngines: mergedEngines,
      activeSearchEngineId:
        requestedActiveId && mergedEngines.some((e) => e.id === requestedActiveId)
          ? requestedActiveId
          : 'green-dragon',
      bookmarkFolders:
        Array.isArray(parsed.bookmarkFolders) && parsed.bookmarkFolders.length > 0
          ? parsed.bookmarkFolders
          : defaults.bookmarkFolders,
    };
  } catch {
    return defaults;
  }
}

export function saveVaultState(state: NeonVaultState): void {
  try {
    const trimmed: NeonVaultState = {
      ...state,
      history: state.history.slice(0, 400),
      searchHistory: (state.searchHistory || []).slice(0, 80),
      shieldLog: state.shieldLog.slice(0, 300),
      downloads: state.downloads.slice(0, 100),
      offlinePages: state.offlinePages.slice(0, 40),
      notes: state.notes.slice(0, 120),
    };
    window.localStorage.setItem(ACTIVE_PROFILE_KEY, trimmed.activeProfileId || 'default');
    window.localStorage.setItem(
      getStorageKey(trimmed.activeProfileId || 'default'),
      JSON.stringify(trimmed)
    );
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function isLikelyUrl(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  return !/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed);
}

export function resolveInputToUrl(input: string, engine: SearchEngineConfig): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (!/\s/.test(trimmed) && /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return engine.searchUrlTemplate.replace('%s', encodeURIComponent(trimmed));
}

export function extractHost(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
}

export function analyzeUrlSafety(url: string): SuspiciousUrlWarning | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    const reasons: string[] = [];
    let highRisk = false;

    if (parsed.protocol === 'http:') {
      reasons.push('Unencrypted HTTP connection — traffic can be observed or altered on public networks.');
    }
    if (parsed.username || parsed.password) {
      highRisk = true;
      reasons.push('URL contains embedded credentials (@), a common phishing technique.');
    }
    if (parsed.hostname.includes('xn--')) {
      highRisk = true;
      reasons.push('Internationalized punycode domain (xn--) detected — verify the real domain carefully.');
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
      highRisk = true;
      reasons.push('Direct raw IP address host instead of a verified domain name.');
    }
    if (parsed.hostname.split('.').length >= 5) {
      reasons.push('Unusually deep subdomain chain — confirm this is the site you expect.');
    }
    if (/(login|signin|verify|wallet|account|bank|secure)/i.test(parsed.pathname) && parsed.protocol === 'http:') {
      highRisk = true;
      reasons.push('Sensitive sign-in or account page served over insecure HTTP.');
    }

    if (reasons.length === 0) return null;
    return {
      level: highRisk ? 'high' : 'caution',
      reasons,
    };
  } catch {
    return null;
  }
}

export function measureVaultStorageBytes(state: NeonVaultState): {
  totalBytes: number;
  bookmarksBytes: number;
  historyBytes: number;
  offlinePagesBytes: number;
  notesBytes: number;
  shieldLogBytes: number;
} {
  const byteSize = (v: unknown) => new Blob([JSON.stringify(v)]).size;
  return {
    totalBytes: byteSize(state),
    bookmarksBytes: byteSize(state.bookmarks),
    historyBytes: byteSize(state.history),
    offlinePagesBytes: byteSize(state.offlinePages),
    notesBytes: byteSize(state.notes),
    shieldLogBytes: byteSize(state.shieldLog),
  };
}

// Optional subtle Web Audio emerald harmonic feedback (only plays when soundEffects === true)
export function playDragonChime(enabled: boolean, kind: 'tap' | 'shield' | 'navigate' = 'tap'): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const now = ctx.currentTime;
    const freq = kind === 'shield' ? 520 : kind === 'navigate' ? 420 : 340;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.25, now + 0.08);
    gain.gain.setValueAtTime(0.035, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
    window.setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // Ignore audio context restrictions
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export async function encryptVaultPayload(
  payload: Record<string, unknown>,
  passphrase: string
): Promise<string> {
  const enc = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );
  const ciphertext = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(JSON.stringify(payload)))
  );
  return JSON.stringify(
    {
      format: 'GREEN_DRAGON_SYNC_V1',
      cipher: 'AES-256-GCM',
      kdf: 'PBKDF2-SHA256-120000',
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      data: bytesToBase64(ciphertext),
      exportedAt: new Date().toISOString(),
    },
    null,
    2
  );
}

export async function decryptVaultPayload(
  rawBundle: string,
  passphrase: string
): Promise<Partial<NeonVaultState>> {
  const parsed = JSON.parse(rawBundle) as {
    format?: string;
    salt?: string;
    iv?: string;
    data?: string;
  };
  if (parsed.format !== 'GREEN_DRAGON_SYNC_V1' || !parsed.salt || !parsed.iv || !parsed.data) {
    throw new Error('File is not a valid Green Dragon encrypted sync bundle.');
  }
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  const saltBytes = base64ToBytes(parsed.salt);
  const ivBytes = base64ToBytes(parsed.iv);
  const dataBytes = base64ToBytes(parsed.data);
  const salt = saltBytes.buffer.slice(
    saltBytes.byteOffset,
    saltBytes.byteOffset + saltBytes.byteLength
  ) as ArrayBuffer;
  const iv = ivBytes.buffer.slice(
    ivBytes.byteOffset,
    ivBytes.byteOffset + ivBytes.byteLength
  ) as ArrayBuffer;
  const ciphertext = dataBytes.buffer.slice(
    dataBytes.byteOffset,
    dataBytes.byteOffset + dataBytes.byteLength
  ) as ArrayBuffer;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
  const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext);
  return JSON.parse(dec.decode(plainBuf)) as Partial<NeonVaultState>;
}
