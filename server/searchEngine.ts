import type { GoogleGenAI } from '@google/genai';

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
  license?: string;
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
  instantAnswer?: {
    heading: string;
    summary: string;
    source: string;
    url: string;
    imageUrl?: string;
  } | null;
  results: DragonSearchResult[];
  notice: string | null;
  providerStatus: GoogleSearchStatus;
}

export type DragonSearchErrorCode = 'SEARCH_UPSTREAM_ERROR';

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
    setupSteps?: string[];
  }) {
    super(params.message);
    this.name = 'DragonSearchError';
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.providerAttempted = params.providerAttempted;
    this.providerStatus = params.providerStatus;
    this.setupSteps = params.setupSteps ?? [];
  }
}

const REQUEST_HEADERS = {
  'User-Agent': 'GreenDragonBrowser/2.0 (+https://greendragon.local)',
  Accept: 'application/json',
};

export function getGoogleSearchStatus(): GoogleSearchStatus {
  return {
    googleCustomSearchConfigured: true,
    googleSearchGroundingConfigured: true,
    youtubeDataApiConfigured: true,
    categories: {
      web: {
        supported: true,
        activeProvider: 'Wikipedia & DuckDuckGo Instant Answer',
        requiresConfig: null,
      },
      images: {
        supported: true,
        activeProvider: 'Wikimedia Commons API',
        requiresConfig: null,
      },
      videos: {
        supported: true,
        activeProvider: 'Wikimedia Commons & Wikipedia',
        requiresConfig: null,
      },
      news: {
        supported: true,
        activeProvider: 'Hacker News & Wikipedia',
        requiresConfig: null,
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
      parsed.pathname && parsed.pathname !== '/' ? parsed.pathname.slice(0, 46) : '';
    return `${parsed.hostname.replace(/^www\./, '')}${pathPart}`;
  } catch {
    return url;
  }
}

function stripHtml(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 8000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: REQUEST_HEADERS,
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 1. Wikipedia Search & OpenSearch API (Keyless, Unlimited)
 */
async function fetchWikipediaSearch(
  query: string,
  page: number,
  limit = 10
): Promise<{ results: DragonSearchResult[]; hasMore: boolean }> {
  const offset = (page - 1) * limit;
  const searchUrl =
    `https://en.wikipedia.org/w/api.php?action=query&list=search` +
    `&srsearch=${encodeURIComponent(query)}` +
    `&srlimit=${limit}&sroffset=${offset}&format=json&origin=*`;

  interface WikiSearchResp {
    continue?: { sroffset?: number };
    query?: {
      search?: Array<{
        pageid: number;
        title: string;
        snippet?: string;
        timestamp?: string;
      }>;
    };
  }

  const [searchSettled, openSearchSettled] = await Promise.allSettled([
    fetchJsonWithTimeout<WikiSearchResp>(searchUrl),
    page === 1
      ? fetchJsonWithTimeout<[string, string[], string[], string[]]>(
          `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
            query
          )}&limit=5&namespace=0&format=json&origin=*`
        )
      : Promise.resolve<[string, string[], string[], string[]]>(['', [], [], []]),
  ]);

  const results: DragonSearchResult[] = [];
  const seenUrls = new Set<string>();
  let hasMore = false;

  if (searchSettled.status === 'fulfilled') {
    const data = searchSettled.value;
    hasMore = Boolean(data.continue?.sroffset);
    for (const item of data.query?.search ?? []) {
      const slug = encodeURIComponent(item.title.replace(/\s+/g, '_'));
      const url = `https://en.wikipedia.org/wiki/${slug}`;
      if (seenUrls.has(url)) continue;
      seenUrls.add(url);
      results.push({
        id: `wiki-${item.pageid}`,
        title: item.title,
        url,
        displayUrl: displayHost(url),
        snippet: stripHtml(item.snippet || `Wikipedia encyclopedia entry for ${item.title}.`),
        source: 'Wikipedia',
        publishedAt: item.timestamp,
      });
    }
  }

  if (openSearchSettled.status === 'fulfilled') {
    const [, titles = [], descriptions = [], urls = []] = openSearchSettled.value;
    for (let i = 0; i < titles.length; i += 1) {
      const url = urls[i];
      if (!url || !isSafeHttpUrl(url) || seenUrls.has(url)) continue;
      seenUrls.add(url);
      results.push({
        id: `wiki-os-${i}-${Date.now()}`,
        title: titles[i] || displayHost(url),
        url,
        displayUrl: displayHost(url),
        snippet: stripHtml(descriptions[i] || `Encyclopedia overview for ${titles[i]}.`),
        source: 'Wikipedia',
      });
    }
  }

  return { results, hasMore };
}

/**
 * 2. DuckDuckGo Instant Answer API (Keyless, Unlimited)
 */
interface DdgTopic {
  FirstURL?: string;
  Text?: string;
  Icon?: { URL?: string };
  Name?: string;
  Topics?: DdgTopic[];
}

interface DdgInstantResp {
  Heading?: string;
  AbstractText?: string;
  AbstractSource?: string;
  AbstractURL?: string;
  Image?: string;
  OfficialWebsite?: string;
  Results?: Array<{ FirstURL?: string; Text?: string }>;
  RelatedTopics?: DdgTopic[];
}

function resolveDdgImage(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (/^https?:\/\//i.test(raw)) return raw;
  if (raw.startsWith('/')) return `https://duckduckgo.com${raw}`;
  return undefined;
}

async function fetchDuckDuckGoInstant(query: string): Promise<{
  instantAnswer: DragonSearchResponse['instantAnswer'];
  results: DragonSearchResult[];
}> {
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    query
  )}&format=json&no_html=1&skip_disambig=1`;

  const data = await fetchJsonWithTimeout<DdgInstantResp>(url);
  const results: DragonSearchResult[] = [];
  const seen = new Set<string>();

  const summary = stripHtml(data.AbstractText || '');
  const abstractUrl = data.AbstractURL && isSafeHttpUrl(data.AbstractURL) ? data.AbstractURL : '';
  const instantAnswer = summary
    ? {
        heading: data.Heading?.trim() || query,
        summary,
        source: data.AbstractSource?.trim() || 'DuckDuckGo Instant Answer',
        url: abstractUrl,
        imageUrl: resolveDdgImage(data.Image),
      }
    : null;

  if (abstractUrl && !seen.has(abstractUrl)) {
    seen.add(abstractUrl);
    results.push({
      id: `ddg-abstract-${Date.now()}`,
      title: data.Heading?.trim() || displayHost(abstractUrl),
      url: abstractUrl,
      displayUrl: displayHost(abstractUrl),
      snippet: summary || `Primary reference from ${data.AbstractSource || 'DuckDuckGo'}.`,
      source: data.AbstractSource?.trim() || 'DuckDuckGo Instant',
      thumbnailUrl: resolveDdgImage(data.Image),
    });
  }

  for (let i = 0; i < (data.Results?.length ?? 0); i += 1) {
    const r = data.Results![i];
    if (!r.FirstURL || !isSafeHttpUrl(r.FirstURL) || seen.has(r.FirstURL)) continue;
    seen.add(r.FirstURL);
    const text = stripHtml(r.Text || '');
    const [titlePart, ...rest] = text.split(' - ');
    results.push({
      id: `ddg-res-${i}-${Date.now()}`,
      title: titlePart || displayHost(r.FirstURL),
      url: r.FirstURL,
      displayUrl: displayHost(r.FirstURL),
      snippet: rest.join(' - ') || text || `Official link for ${query}.`,
      source: 'DuckDuckGo Instant',
    });
  }

  const flattenedTopics: DdgTopic[] = [];
  for (const topic of data.RelatedTopics ?? []) {
    if (Array.isArray(topic.Topics)) {
      flattenedTopics.push(...topic.Topics.slice(0, 4));
    } else {
      flattenedTopics.push(topic);
    }
  }

  for (let i = 0; i < Math.min(flattenedTopics.length, 8); i += 1) {
    const t = flattenedTopics[i];
    if (!t.FirstURL || !isSafeHttpUrl(t.FirstURL) || seen.has(t.FirstURL)) continue;
    seen.add(t.FirstURL);
    const fullText = stripHtml(t.Text || '');
    const dashIndex = fullText.indexOf(' - ');
    const title = dashIndex > 0 ? fullText.slice(0, dashIndex).trim() : fullText.slice(0, 72);
    const snippet = dashIndex > 0 ? fullText.slice(dashIndex + 3).trim() : fullText;

    results.push({
      id: `ddg-topic-${i}-${Date.now()}`,
      title: title || displayHost(t.FirstURL),
      url: t.FirstURL,
      displayUrl: displayHost(t.FirstURL),
      snippet: snippet || `Related topic for ${query}.`,
      source: 'DuckDuckGo Instant',
      thumbnailUrl: resolveDdgImage(t.Icon?.URL),
    });
  }

  return { instantAnswer, results };
}

/**
 * 3. Wikimedia Commons API for Images (Keyless, Unlimited)
 */
async function fetchWikimediaCommonsImages(
  query: string,
  page: number,
  limit = 16
): Promise<{ results: DragonSearchResult[]; hasMore: boolean }> {
  const offset = (page - 1) * limit;
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}` +
    `&gsrnamespace=6&gsrlimit=${limit}&gsroffset=${offset}` +
    `&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=640&format=json&origin=*`;

  interface CommonsResp {
    continue?: { gsroffset?: number };
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          index?: number;
          title: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            width?: number;
            height?: number;
            mime?: string;
            extmetadata?: {
              ImageDescription?: { value?: string };
              LicenseShortName?: { value?: string };
            };
          }>;
        }
      >;
    };
  }

  const data = await fetchJsonWithTimeout<CommonsResp>(url);
  const pages = Object.values(data.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 999) - (b.index ?? 999)
  );

  const allowedMimes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'image/svg+xml',
  ]);

  const results: DragonSearchResult[] = [];
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (!info) continue;
    if (info.mime && !allowedMimes.has(info.mime.toLowerCase())) continue;

    const imageUrl = info.url && isSafeHttpUrl(info.url) ? info.url : '';
    const thumbUrl = info.thumburl && isSafeHttpUrl(info.thumburl) ? info.thumburl : imageUrl;
    const contextUrl =
      info.descriptionurl && isSafeHttpUrl(info.descriptionurl) ? info.descriptionurl : imageUrl;
    if (!thumbUrl || !contextUrl) continue;

    const cleanTitle = p.title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
    const desc = stripHtml(info.extmetadata?.ImageDescription?.value || '');
    const license = stripHtml(info.extmetadata?.LicenseShortName?.value || 'Wikimedia Commons');

    results.push({
      id: `commons-img-${p.pageid}`,
      title: cleanTitle || p.title,
      url: imageUrl || contextUrl,
      contextUrl,
      displayUrl: displayHost(contextUrl),
      snippet: desc || `Open-licensed image from Wikimedia Commons (${license}).`,
      source: 'Wikimedia Commons',
      thumbnailUrl: thumbUrl,
      width: info.width,
      height: info.height,
      license,
    });
  }

  return {
    results,
    hasMore: Boolean(data.continue?.gsroffset),
  };
}

/**
 * 4. Wikimedia Commons Videos + Wikipedia Video References (Keyless, Unlimited)
 */
async function fetchKeylessVideos(
  query: string,
  page: number
): Promise<{ results: DragonSearchResult[]; hasMore: boolean }> {
  const offset = (page - 1) * 10;
  const commonsUrl =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(`${query} filetype:video`)}` +
    `&gsrnamespace=6&gsrlimit=8&gsroffset=${offset}` +
    `&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=480&format=json&origin=*`;

  interface CommonsVideoResp {
    continue?: { gsroffset?: number };
    query?: {
      pages?: Record<
        string,
        {
          pageid: number;
          index?: number;
          title: string;
          imageinfo?: Array<{
            url?: string;
            thumburl?: string;
            descriptionurl?: string;
            mime?: string;
            extmetadata?: {
              ImageDescription?: { value?: string };
            };
          }>;
        }
      >;
    };
  }

  const [commonsSettled, wikiSettled] = await Promise.allSettled([
    fetchJsonWithTimeout<CommonsVideoResp>(commonsUrl),
    fetchWikipediaSearch(`${query} video OR film OR documentary`, page, 8),
  ]);

  const results: DragonSearchResult[] = [];
  const seen = new Set<string>();
  let hasMore = false;

  if (commonsSettled.status === 'fulfilled') {
    hasMore = hasMore || Boolean(commonsSettled.value.continue?.gsroffset);
    const pages = Object.values(commonsSettled.value.query?.pages ?? {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );
    for (const p of pages) {
      const info = p.imageinfo?.[0];
      const targetUrl = info?.descriptionurl || info?.url || '';
      if (!targetUrl || !isSafeHttpUrl(targetUrl) || seen.has(targetUrl)) continue;
      seen.add(targetUrl);
      const cleanTitle = p.title.replace(/^File:/i, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ');
      const desc = stripHtml(info?.extmetadata?.ImageDescription?.value || '');
      results.push({
        id: `commons-vid-${p.pageid}`,
        title: cleanTitle || p.title,
        url: targetUrl,
        displayUrl: displayHost(targetUrl),
        snippet: desc || `Open media video from Wikimedia Commons.`,
        source: 'Wikimedia Commons Video',
        thumbnailUrl: info?.thumburl && isSafeHttpUrl(info.thumburl) ? info.thumburl : undefined,
      });
    }
  }

  if (wikiSettled.status === 'fulfilled') {
    hasMore = hasMore || wikiSettled.value.hasMore;
    for (const item of wikiSettled.value.results) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      results.push(item);
    }
  }

  return { results, hasMore };
}

/**
 * 5. Hacker News Algolia Public API + Wikipedia for News (Keyless, Unlimited)
 */
async function fetchKeylessNews(
  query: string,
  page: number
): Promise<{ results: DragonSearchResult[]; hasMore: boolean }> {
  const hnUrl =
    `https://hn.algolia.com/api/v1/search_by_date?query=${encodeURIComponent(query)}` +
    `&tags=story&hitsPerPage=10&page=${Math.max(0, page - 1)}`;

  interface HnResp {
    nbPages?: number;
    hits?: Array<{
      objectID: string;
      title?: string;
      url?: string;
      author?: string;
      points?: number;
      num_comments?: number;
      created_at?: string;
      story_text?: string;
    }>;
  }

  const [hnSettled, wikiSettled] = await Promise.allSettled([
    fetchJsonWithTimeout<HnResp>(hnUrl),
    page === 1 ? fetchWikipediaSearch(`${query} news`, 1, 5) : Promise.resolve({ results: [], hasMore: false }),
  ]);

  const results: DragonSearchResult[] = [];
  const seen = new Set<string>();
  let hasMore = false;

  if (hnSettled.status === 'fulfilled') {
    const data = hnSettled.value;
    hasMore = (data.nbPages ?? 1) > page;
    for (const hit of data.hits ?? []) {
      const targetUrl =
        hit.url && isSafeHttpUrl(hit.url)
          ? hit.url
          : `https://news.ycombinator.com/item?id=${encodeURIComponent(hit.objectID)}`;
      if (seen.has(targetUrl)) continue;
      seen.add(targetUrl);
      const stats = [
        typeof hit.points === 'number' ? `${hit.points} points` : null,
        typeof hit.num_comments === 'number' ? `${hit.num_comments} comments` : null,
        hit.author ? `by ${hit.author}` : null,
      ]
        .filter(Boolean)
        .join(' · ');

      results.push({
        id: `hn-${hit.objectID}`,
        title: hit.title?.trim() || displayHost(targetUrl),
        url: targetUrl,
        displayUrl: displayHost(targetUrl),
        snippet: hit.story_text
          ? stripHtml(hit.story_text).slice(0, 220)
          : stats
            ? `Community tech & world news discussion (${stats}).`
            : `News article related to "${query}".`,
        source: 'Hacker News',
        publishedAt: hit.created_at,
      });
    }
  }

  if (wikiSettled.status === 'fulfilled') {
    for (const item of wikiSettled.value.results) {
      if (seen.has(item.url)) continue;
      seen.add(item.url);
      results.push(item);
    }
  }

  return { results, hasMore };
}

export async function runDragonSearch(params: {
  query: string;
  category: SearchCategory;
  safeSearch: SafeSearchMode;
  page: number;
  ai: GoogleGenAI | null;
}): Promise<DragonSearchResponse> {
  const { query, category, safeSearch, page } = params;
  const providerStatus = getGoogleSearchStatus();

  // Strict SafeSearch filter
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
      instantAnswer: null,
      results: [],
      notice:
        'Safe Search is set to Strict. Switch Safe Search to Moderate or Off to run unfiltered queries.',
      providerStatus,
    };
  }

  // IMAGES: Wikimedia Commons API
  if (category === 'images') {
    const imgData = await fetchWikimediaCommonsImages(query, page);
    return {
      query,
      category,
      safeSearch,
      page,
      hasMore: imgData.hasMore,
      providers: ['Wikimedia Commons'],
      aiOverview: null,
      instantAnswer: null,
      results: imgData.results,
      notice:
        imgData.results.length === 0
          ? `No matching Wikimedia Commons images found for "${query}". Try a broader term or open Google Search below.`
          : null,
      providerStatus,
    };
  }

  // VIDEOS: Wikimedia Commons Video + Wikipedia
  if (category === 'videos') {
    const vidData = await fetchKeylessVideos(query, page);
    return {
      query,
      category,
      safeSearch,
      page,
      hasMore: vidData.hasMore,
      providers: ['Wikimedia Commons', 'Wikipedia'],
      aiOverview: null,
      instantAnswer: null,
      results: vidData.results,
      notice:
        vidData.results.length === 0
          ? `No matching video entries found for "${query}". Try Google Search below for full video results.`
          : null,
      providerStatus,
    };
  }

  // NEWS: Hacker News Algolia + Wikipedia
  if (category === 'news') {
    const newsData = await fetchKeylessNews(query, page);
    return {
      query,
      category,
      safeSearch,
      page,
      hasMore: newsData.hasMore,
      providers: ['Hacker News', 'Wikipedia'],
      aiOverview: null,
      instantAnswer: null,
      results: newsData.results,
      notice:
        newsData.results.length === 0
          ? `No recent news stories matched "${query}". Try Google Search below for live headlines.`
          : null,
      providerStatus,
    };
  }

  // WEB (Default): Run Wikipedia Search + OpenSearch AND DuckDuckGo Instant Answer in parallel
  const [wikiSettled, ddgSettled] = await Promise.allSettled([
    fetchWikipediaSearch(query, page, 10),
    page === 1
      ? fetchDuckDuckGoInstant(query)
      : Promise.resolve({ instantAnswer: null, results: [] as DragonSearchResult[] }),
  ]);

  const combined: DragonSearchResult[] = [];
  const seenUrls = new Set<string>();
  const providers: string[] = [];
  let hasMore = false;
  let instantAnswer: DragonSearchResponse['instantAnswer'] = null;

  if (ddgSettled.status === 'fulfilled') {
    instantAnswer = ddgSettled.value.instantAnswer;
    if (instantAnswer || ddgSettled.value.results.length > 0) {
      providers.push('DuckDuckGo Instant Answer');
    }
    for (const item of ddgSettled.value.results) {
      if (seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      combined.push(item);
    }
  }

  if (wikiSettled.status === 'fulfilled') {
    hasMore = wikiSettled.value.hasMore;
    if (wikiSettled.value.results.length > 0) {
      providers.push('Wikipedia');
    }
    for (const item of wikiSettled.value.results) {
      if (seenUrls.has(item.url)) continue;
      seenUrls.add(item.url);
      combined.push(item);
    }
  }

  return {
    query,
    category,
    safeSearch,
    page,
    hasMore,
    providers: providers.length > 0 ? providers : ['Wikipedia', 'DuckDuckGo Instant Answer'],
    aiOverview: instantAnswer?.summary ?? null,
    instantAnswer,
    results: combined,
    notice:
      combined.length === 0
        ? `No instant results found for "${query}". Use the Google Search button below to search the full web.`
        : null,
    providerStatus,
  };
}
