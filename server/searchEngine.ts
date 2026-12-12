import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export type SearchCategory = 'web' | 'images' | 'videos' | 'news';
export type SafeSearchMode = 'off' | 'moderate' | 'strict';

export interface DragonSearchResult {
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

export interface DragonSearchResponse {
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
  providerStatus: GoogleSearchStatus;
}

export type DragonSearchErrorCode =
  | 'GOOGLE_CONFIG_REQUIRED'
  | 'GOOGLE_QUOTA_EXHAUSTED'
  | 'GOOGLE_AUTH_ERROR'
  | 'GOOGLE_UPSTREAM_ERROR';

export class DragonSearchError extends Error {
  statusCode: number;
  code: DragonSearchErrorCode;
  providerAttempted: string;
  providerStatus: GoogleSearchStatus;
  setupSteps: string[];

  constructor(params: {
    message: string;
    statusCode: number;
    code: DragonSearchErrorCode;
    providerAttempted: string;
    providerStatus: GoogleSearchStatus;
    setupSteps: string[];
  }) {
    super(params.message);
    this.name = 'DragonSearchError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.providerAttempted = params.providerAttempted;
    this.providerStatus = params.providerStatus;
    this.setupSteps = params.setupSteps;
  }
}

function getEnvConfig() {
  const cseApiKey = process.env.GOOGLE_CSE_API_KEY?.trim() || '';
  const cseCx = process.env.GOOGLE_CSE_CX?.trim() || '';
  const youtubeApiKey = process.env.GOOGLE_YOUTUBE_API_KEY?.trim() || '';
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || '';
  return {
    cseApiKey,
    cseCx,
    youtubeApiKey,
    geminiApiKey,
    hasCse: Boolean(cseApiKey && cseCx),
    hasYoutube: Boolean(youtubeApiKey),
    hasGemini: Boolean(geminiApiKey),
  };
}

export function getGoogleSearchStatus(): GoogleSearchStatus {
  const cfg = getEnvConfig();
  return {
    googleCustomSearchConfigured: cfg.hasCse,
    googleSearchGroundingConfigured: cfg.hasGemini,
    youtubeDataApiConfigured: cfg.hasYoutube,
    categories: {
      web: {
        supported: cfg.hasCse || cfg.hasGemini,
        activeProvider: cfg.hasCse
          ? 'Google Programmable Search JSON API'
          : cfg.hasGemini
            ? 'Google Search Grounding (Gemini API)'
            : null,
        requiresConfig:
          cfg.hasCse || cfg.hasGemini
            ? null
            : 'Configure GOOGLE_CSE_API_KEY + GOOGLE_CSE_CX or GEMINI_API_KEY in server Secrets.',
      },
      images: {
        supported: cfg.hasCse || cfg.hasGemini,
        activeProvider: cfg.hasCse
          ? 'Google Programmable Search Images API'
          : cfg.hasGemini
            ? 'Google Search Grounding (Gemini API)'
            : null,
        requiresConfig:
          cfg.hasCse || cfg.hasGemini
            ? null
            : 'Configure GEMINI_API_KEY in Settings > Secrets for live Google Search Grounding.',
      },
      videos: {
        supported: cfg.hasYoutube || cfg.hasCse || cfg.hasGemini,
        activeProvider: cfg.hasYoutube
          ? 'YouTube Data API v3 (Google)'
          : cfg.hasCse
            ? 'Google Programmable Search JSON API'
            : cfg.hasGemini
              ? 'Google Search Grounding (Gemini API)'
              : null,
        requiresConfig:
          cfg.hasYoutube || cfg.hasCse || cfg.hasGemini
            ? null
            : 'Configure GOOGLE_YOUTUBE_API_KEY, GOOGLE_CSE_API_KEY + GOOGLE_CSE_CX, or GEMINI_API_KEY in server Secrets.',
      },
      news: {
        supported: cfg.hasCse || cfg.hasGemini,
        activeProvider: cfg.hasCse
          ? 'Google Programmable Search JSON API'
          : cfg.hasGemini
            ? 'Google Search Grounding (Gemini API)'
            : null,
        requiresConfig:
          cfg.hasCse || cfg.hasGemini
            ? null
            : 'Configure GOOGLE_CSE_API_KEY + GOOGLE_CSE_CX or GEMINI_API_KEY in server Secrets.',
      },
    },
  };
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function displayHost(url: string): string {
  try {
    const parsed = new URL(url);
    const pathPart =
      parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.slice(0, 44) : '';
    return `${parsed.hostname.replace(/^www\./, '')}${pathPart}`;
  } catch {
    return url;
  }
}

function classifyGoogleError(
  err: unknown,
  providerAttempted: string,
  status: GoogleSearchStatus
): DragonSearchError {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Google Search request failed.');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return new DragonSearchError({
      message:
        'Live web search has temporarily reached its Gemini API quota or rate limit. Please wait a moment and try again, or verify your Gemini API plan and billing in Settings > Secrets.',
      statusCode: 429,
      code: 'GOOGLE_QUOTA_EXHAUSTED',
      providerAttempted,
      providerStatus: status,
      setupSteps: [
        'Wait 30–60 seconds and click Retry Search if you hit a per-minute rate limit.',
        'Open Settings > Secrets to check or switch to a billing-enabled GEMINI_API_KEY for higher Google Search Grounding quota.',
      ],
    });
  }

  if (
    lower.includes('403') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('invalid api key') ||
    lower.includes('401')
  ) {
    return new DragonSearchError({
      message:
        'Your server Gemini API key could not be authorized for Google Search Grounding. Please verify GEMINI_API_KEY in Settings > Secrets.',
      statusCode: 403,
      code: 'GOOGLE_AUTH_ERROR',
      providerAttempted,
      providerStatus: status,
      setupSteps: [
        'Open Settings > Secrets and verify that GEMINI_API_KEY is valid and active.',
      ],
    });
  }

  return new DragonSearchError({
    message:
      'Live web search is temporarily unavailable. Please try your query again in a moment.',
    statusCode: 502,
    code: 'GOOGLE_UPSTREAM_ERROR',
    providerAttempted,
    providerStatus: status,
    setupSteps: [
      'Click Retry Search to try again, or check your GEMINI_API_KEY status in Settings > Secrets.',
    ],
  });
}

/**
 * Official Google Programmable Search Engine (Custom Search JSON API v1)
 * https://developers.google.com/custom-search/v1/overview
 */
async function fetchGoogleCustomSearch(params: {
  apiKey: string;
  cx: string;
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  providerStatus: GoogleSearchStatus;
}): Promise<DragonSearchResponse> {
  const { apiKey, cx, query, category, safeSearch, page, providerStatus } = params;
  const start = (page - 1) * 10 + 1;
  const effectiveQuery =
    category === 'news'
      ? `${query} news`
      : category === 'videos'
        ? `${query} video`
        : query;

  const url = new URL('https://www.googleapis.com/customsearch/v1');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('cx', cx);
  url.searchParams.set('q', effectiveQuery);
  url.searchParams.set('num', '10');
  url.searchParams.set('start', String(start));
  url.searchParams.set('safe', safeSearch === 'off' ? 'off' : 'active');
  if (category === 'images') {
    url.searchParams.set('searchType', 'image');
  }
  if (category === 'news') {
    url.searchParams.set('sort', 'date');
  }

  const providerLabel =
    category === 'images'
      ? 'Google Programmable Search Images API'
      : 'Google Programmable Search JSON API';

  const resp = await fetch(url.toString(), {
    signal: AbortSignal.timeout(9000),
    headers: { 'User-Agent': 'GreenDragon-Browser/3.0' },
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw classifyGoogleError(
      new Error(`HTTP ${resp.status}: ${errText}`),
      providerLabel,
      providerStatus
    );
  }

  const data = (await resp.json()) as {
    queries?: { nextPage?: Array<{ startIndex?: number }> };
    items?: Array<{
      title?: string;
      link?: string;
      displayLink?: string;
      snippet?: string;
      image?: {
        contextLink?: string;
        thumbnailLink?: string;
        width?: number;
        height?: number;
      };
      pagemap?: {
        cse_thumbnail?: Array<{ src?: string }>;
        metatags?: Array<Record<string, string>>;
      };
    }>;
  };

  const results: DragonSearchResult[] = [];
  for (let i = 0; i < (data.items?.length ?? 0); i += 1) {
    const item = data.items![i];
    const targetUrl =
      category === 'images' && item.image?.contextLink && isSafeHttpUrl(item.image.contextLink)
        ? item.image.contextLink
        : item.link || '';
    if (!isSafeHttpUrl(targetUrl)) continue;

    const thumbCandidate =
      category === 'images'
        ? item.image?.thumbnailLink || item.link
        : item.pagemap?.cse_thumbnail?.[0]?.src;
    const thumbnailUrl =
      thumbCandidate && isSafeHttpUrl(thumbCandidate) ? thumbCandidate : undefined;

    const metatag = item.pagemap?.metatags?.[0];
    const publishedAt =
      metatag?.['article:published_time'] ||
      metatag?.['og:updated_time'] ||
      metatag?.['pubdate'];

    results.push({
      id: `gcse-${page}-${i}`,
      title: item.title?.trim() || displayHost(targetUrl),
      url: targetUrl,
      displayUrl: item.displayLink || displayHost(targetUrl),
      snippet: item.snippet?.trim() || 'Result returned by Google Programmable Search.',
      source: 'Google Search',
      publishedAt,
      thumbnailUrl,
      width: item.image?.width,
      height: item.image?.height,
      contextUrl: item.image?.contextLink,
    });
  }

  return {
    query,
    category,
    safeSearch,
    page,
    hasMore: Boolean(data.queries?.nextPage?.length) && page < 5,
    providers: [providerLabel],
    executedQueries: [effectiveQuery],
    aiOverview: null,
    results,
    notice:
      results.length === 0
        ? `Google Programmable Search returned no matching ${category} results for "${query}".`
        : null,
    providerStatus,
  };
}

/**
 * Official YouTube Data API v3 (Google Video Search)
 * https://developers.google.com/youtube/v3/docs/search/list
 */
async function fetchYouTubeVideoSearch(params: {
  apiKey: string;
  query: string;
  safeSearch: SafeSearchMode;
  page: number;
  providerStatus: GoogleSearchStatus;
}): Promise<DragonSearchResponse> {
  const { apiKey, query, safeSearch, page, providerStatus } = params;
  const providerLabel = 'YouTube Data API v3 (Google)';

  const url = new URL('https://www.googleapis.com/youtube/v3/search');
  url.searchParams.set('key', apiKey);
  url.searchParams.set('part', 'snippet');
  url.searchParams.set('type', 'video');
  url.searchParams.set('maxResults', '12');
  url.searchParams.set('q', query);
  url.searchParams.set(
    'safeSearch',
    safeSearch === 'strict' ? 'strict' : safeSearch === 'off' ? 'none' : 'moderate'
  );

  const resp = await fetch(url.toString(), {
    signal: AbortSignal.timeout(9000),
    headers: { 'User-Agent': 'GreenDragon-Browser/3.0' },
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw classifyGoogleError(
      new Error(`HTTP ${resp.status}: ${errText}`),
      providerLabel,
      providerStatus
    );
  }

  const data = (await resp.json()) as {
    items?: Array<{
      id?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        channelTitle?: string;
        publishedAt?: string;
        thumbnails?: { high?: { url?: string }; medium?: { url?: string } };
      };
    }>;
  };

  const results: DragonSearchResult[] = [];
  for (const item of data.items ?? []) {
    const videoId = item.id?.videoId;
    if (!videoId) continue;
    const videoUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
    const thumb = item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url;
    results.push({
      id: `yt-${videoId}`,
      title: item.snippet?.title?.trim() || 'YouTube Video',
      url: videoUrl,
      displayUrl: `youtube.com/watch?v=${videoId}`,
      snippet:
        item.snippet?.description?.trim() ||
        `Video published by ${item.snippet?.channelTitle || 'YouTube creator'}.`,
      source: item.snippet?.channelTitle ? `YouTube · ${item.snippet.channelTitle}` : 'YouTube (Google)',
      publishedAt: item.snippet?.publishedAt,
      thumbnailUrl: thumb && isSafeHttpUrl(thumb) ? thumb : undefined,
      channelTitle: item.snippet?.channelTitle,
    });
  }

  return {
    query,
    category: 'videos',
    safeSearch,
    page,
    hasMore: false,
    providers: [providerLabel],
    executedQueries: [query],
    aiOverview: null,
    results,
    notice: results.length === 0 ? `No YouTube videos matched "${query}".` : null,
    providerStatus,
  };
}

/**
 * Official Google Search Grounding via @google/genai SDK (Gemini API)
 */
async function fetchGeminiGoogleSearchGrounding(params: {
  ai: GoogleGenAI;
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  providerStatus: GoogleSearchStatus;
}): Promise<DragonSearchResponse> {
  const { ai, query, category, safeSearch, page, providerStatus } = params;
  const providerLabel = 'Google Search Grounding (Gemini API)';

  if (page > 1) {
    return {
      query,
      category,
      safeSearch,
      page,
      hasMore: false,
      providers: [providerLabel],
      aiOverview: null,
      results: [],
      notice:
        'Google Search Grounding returns a single grounded result set per query. Add GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX in server Secrets to enable multi-page pagination.',
      providerStatus,
    };
  }

  const safeClause =
    safeSearch === 'strict'
      ? 'Strictly exclude adult, graphic, or unsafe websites.'
      : safeSearch === 'moderate'
        ? 'Prefer reputable, family-safe websites.'
        : '';

  const promptByCategory: Record<SearchCategory, string> = {
    web: `Search the live web using Google Search for "${query}". Return a concise 2-3 sentence factual overview grounded in the most authoritative, relevant web sources. ${safeClause}`,
    images: `Search the live web using Google Search for high-quality image galleries, official photography pages, and visual references for "${query}". Summarize the best visual sources in 2-3 concise sentences. ${safeClause}`,
    news: `Search the live web using Google Search for the latest verified news articles about "${query}". Summarize the top recent developments in 2-3 clear sentences grounded in current news sources. ${safeClause}`,
    videos: `Search the live web using Google Search for official videos, talks, tutorials, or public video pages about "${query}". Summarize the best matching video sources in 2-3 concise sentences. ${safeClause}`,
  };

  let response;
  let lastError: unknown = null;
  const candidateModels: Array<{ model: string; useThinkingLow: boolean }> = [
    { model: 'gemini-4-hydrogen', useThinkingLow: true },
    { model: 'gemini-3.5-flash-lite', useThinkingLow: false },
  ];

  for (const candidate of candidateModels) {
    try {
      response = await ai.models.generateContent({
        model: candidate.model,
        contents: promptByCategory[category],
        config: {
          tools: [{ googleSearch: {} }],
          ...(candidate.useThinkingLow
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      lastError = null;
      break;
    } catch (err) {
      lastError = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      // Only fall through to Flash-Lite on transient quota/availability errors
      if (!msg.includes('429') && !msg.includes('resource_exhausted') && !msg.includes('503')) {
        break;
      }
    }
  }

  if (!response) {
    throw classifyGoogleError(lastError, providerLabel, providerStatus);
  }

  const groundingMetadata = (
    response.candidates?.[0] as
      | {
          groundingMetadata?: {
            webSearchQueries?: string[];
            groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
            groundingSupports?: Array<{
              segment?: { text?: string };
              groundingChunkIndices?: number[];
            }>;
          };
        }
      | undefined
  )?.groundingMetadata;

  const chunks = groundingMetadata?.groundingChunks ?? [];
  const supports = groundingMetadata?.groundingSupports ?? [];
  const executedQueries = groundingMetadata?.webSearchQueries ?? [query];

  // Map each grounding chunk index to its real grounded support text from Google Search
  const snippetByChunkIndex = new Map<number, string>();
  for (const sup of supports) {
    const segText = sup.segment?.text?.trim();
    if (!segText || !Array.isArray(sup.groundingChunkIndices)) continue;
    for (const idx of sup.groundingChunkIndices) {
      if (!snippetByChunkIndex.has(idx)) {
        snippetByChunkIndex.set(idx, segText);
      }
    }
  }

  const results: DragonSearchResult[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < chunks.length; i += 1) {
    const web = chunks[i]?.web;
    if (!web?.uri || !isSafeHttpUrl(web.uri)) continue;
    if (seen.has(web.uri)) continue;
    seen.add(web.uri);

    results.push({
      id: `google-ground-${i}-${Date.now()}`,
      title: web.title?.trim() || displayHost(web.uri),
      url: web.uri,
      displayUrl: displayHost(web.uri),
      snippet:
        snippetByChunkIndex.get(i) ||
        `Grounded live web source for "${query}".`,
      source: 'Google Search Grounding',
    });
  }

  return {
    query,
    category,
    safeSearch,
    page: 1,
    hasMore: false,
    providers: [providerLabel],
    executedQueries,
    aiOverview: response.text?.trim() || null,
    results,
    notice:
      results.length === 0
        ? `Google Search Grounding returned a summary but no external links for "${query}". Try a more specific search term.`
        : null,
    providerStatus,
  };
}

export async function runDragonSearch(params: {
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  ai: GoogleGenAI | null;
}): Promise<DragonSearchResponse> {
  const { query, category, safeSearch, page, ai } = params;
  const cfg = getEnvConfig();
  const providerStatus = getGoogleSearchStatus();

  // Strict SafeSearch pre-filter before calling Google APIs
  const strictBlockedPattern = /\b(nsfw|porn|xxx|explicit|hentai)\b/i;
  if (safeSearch === 'strict' && strictBlockedPattern.test(query)) {
    return {
      query,
      category,
      safeSearch,
      page,
      hasMore: false,
      providers: ['GREEN DRAGON SafeSearch'],
      aiOverview: null,
      results: [],
      notice:
        'Safe Search is set to Strict. Switch Safe Search to Moderate or Off to run unfiltered queries.',
      providerStatus,
    };
  }

  // 1. Primary Real-Time Web Search via Gemini API + Google Search Grounding (all categories)
  if (category === 'images' && cfg.hasCse) {
    return fetchGoogleCustomSearch({
      apiKey: cfg.cseApiKey,
      cx: cfg.cseCx,
      query,
      category: 'images',
      safeSearch,
      page,
      providerStatus,
    });
  }

  if (ai) {
    return fetchGeminiGoogleSearchGrounding({
      ai,
      query,
      category,
      safeSearch,
      page,
      providerStatus,
    });
  }

  // 2. Video Search: YouTube Data API v3 -> Google Programmable Search -> Google Search Grounding
  if (category === 'videos') {
    if (cfg.hasYoutube) {
      return fetchYouTubeVideoSearch({
        apiKey: cfg.youtubeApiKey,
        query,
        safeSearch,
        page,
        providerStatus,
      });
    }
    if (cfg.hasCse) {
      return fetchGoogleCustomSearch({
        apiKey: cfg.cseApiKey,
        cx: cfg.cseCx,
        query,
        category: 'videos',
        safeSearch,
        page,
        providerStatus,
      });
    }
    if (ai) {
      return fetchGeminiGoogleSearchGrounding({
        ai,
        query,
        category: 'videos',
        safeSearch,
        page,
        providerStatus,
      });
    }
  }

  // 3. Web & News Search: Google Programmable Search JSON API (full pagination) -> Google Search Grounding (Gemini API)
  if (cfg.hasCse) {
    return fetchGoogleCustomSearch({
      apiKey: cfg.cseApiKey,
      cx: cfg.cseCx,
      query,
      category,
      safeSearch,
      page,
      providerStatus,
    });
  }

  if (ai) {
    return fetchGeminiGoogleSearchGrounding({
      ai,
      query,
      category,
      safeSearch,
      page,
      providerStatus,
    });
  }

  // 4. Neither Google Programmable Search nor Gemini Google Search Grounding is configured
  throw new DragonSearchError({
    message:
      'No authorized Google Search provider is configured on the server. GREEN DRAGON will not silently fall back to DuckDuckGo or other third-party engines.',
    statusCode: 503,
    code: 'GOOGLE_CONFIG_REQUIRED',
    providerAttempted: 'Google Search API',
    providerStatus,
    setupSteps: [
      'Set GEMINI_API_KEY in Settings > Secrets to enable official Google Search Grounding (Web, News, Videos).',
      'Optionally set GOOGLE_CSE_API_KEY and GOOGLE_CSE_CX in Settings > Secrets for full paginated Google Web, Images, and News search.',
      'Optionally set GOOGLE_YOUTUBE_API_KEY in Settings > Secrets for dedicated YouTube Data API v3 video results.',
    ],
  });
}
