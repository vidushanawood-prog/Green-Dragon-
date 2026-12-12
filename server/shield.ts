import * as cheerio from 'cheerio';

export interface BlockedItem {
  domain: string;
  url: string;
  category: 'ad' | 'tracker' | 'social' | 'popup' | 'custom';
  resourceType: 'script' | 'iframe' | 'image' | 'link' | 'element';
  rule: string;
}

export interface ShieldOptions {
  enabled: boolean;
  blockAds: boolean;
  blockTrackers: boolean;
  blockThirdParty: boolean;
  blockPopups: boolean;
  dataSaver: boolean;
  whitelist: string[];
  customRules: string[];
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

export interface ProcessedPageResult {
  html: string;
  title: string;
  favicon: string;
  blocked: BlockedItem[];
  whitelisted: boolean;
  extracted: ExtractedPage;
}

const AD_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'adservice.google.com',
  'pagead2.googlesyndication.com',
  'tpc.googlesyndication.com',
  'amazon-adsystem.com',
  'adnxs.com',
  'criteo.com',
  'criteo.net',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'taboola.com',
  'outbrain.com',
  'mgid.com',
  'revcontent.com',
  'adsafeprotected.com',
  'moatads.com',
  'casalemedia.com',
  'advertising.com',
  'bidswitch.net',
  'smartadserver.com',
  'yieldmo.com',
  'sharethrough.com',
  'mediavine.com',
  'adthrive.com',
  'popads.net',
  'propellerads.com',
  'zedo.com',
];

const TRACKER_DOMAINS = [
  'google-analytics.com',
  'googletagmanager.com',
  'analytics.google.com',
  'scorecardresearch.com',
  'quantserve.com',
  'hotjar.com',
  'fullstory.com',
  'mixpanel.com',
  'segment.io',
  'segment.com',
  'amplitude.com',
  'clarity.ms',
  'newrelic.com',
  'nr-data.net',
  'omtrdc.net',
  'demdex.net',
  'krxd.net',
  'bluekai.com',
  'exelator.com',
  'rlcdn.com',
  'tapad.com',
  'chartbeat.com',
  'chartbeat.net',
  'parsely.com',
  'snowplowanalytics.com',
  'bugsnag.com',
  'sentry.io',
  'kissmetrics.com',
  'crazyegg.com',
  'mouseflow.com',
  'heapanalytics.com',
];

const SOCIAL_TRACKERS = [
  'connect.facebook.net',
  'pixel.facebook.com',
  'ads.twitter.com',
  'analytics.twitter.com',
  'snap.licdn.com',
  'px.ads.linkedin.com',
  'analytics.tiktok.com',
  'ct.pinterest.com',
  'bat.bing.com',
];

const AD_SELECTORS = [
  'ins.adsbygoogle',
  '[id^="google_ads_iframe"]',
  '[id*="div-gpt-ad"]',
  '[class*="sponsored-ad"]',
  '[data-ad-slot]',
  '[data-google-query-id]',
];

function getBaseDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  return parts.slice(-2).join('.');
}

function matchDomainList(hostname: string, list: string[]): string | null {
  const lower = hostname.toLowerCase();
  for (const domain of list) {
    if (lower === domain || lower.endsWith('.' + domain)) {
      return domain;
    }
  }
  return null;
}

function resolveSafeUrl(raw: string | undefined, baseUrl: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.toLowerCase().startsWith('javascript:') ||
    trimmed.toLowerCase().startsWith('data:')
  ) {
    return null;
  }
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

export function getFilterCatalog() {
  return {
    easyListAds: AD_DOMAINS.length,
    easyPrivacyTrackers: TRACKER_DOMAINS.length,
    socialTrackers: SOCIAL_TRACKERS.length,
    cosmeticRules: AD_SELECTORS.length,
    totalBuiltInRules:
      AD_DOMAINS.length + TRACKER_DOMAINS.length + SOCIAL_TRACKERS.length + AD_SELECTORS.length,
  };
}

export function processPageWithNeonShield(
  rawHtml: string,
  finalUrl: string,
  options: ShieldOptions
): ProcessedPageResult {
  const pageUrl = new URL(finalUrl);
  const pageHost = pageUrl.hostname.toLowerCase();
  const pageBaseDomain = getBaseDomain(pageHost);
  const whitelisted = options.whitelist.some((entry) => {
    const clean = entry.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    return clean && (pageHost === clean || pageHost.endsWith('.' + clean));
  });

  const activeShield = options.enabled && !whitelisted;
  const normalizedCustomRules = options.customRules
    .map((r) => r.trim().toLowerCase())
    .filter((r) => r.length >= 3);

  const $ = cheerio.load(rawHtml);
  const blocked: BlockedItem[] = [];

  const checkUrlBlocked = (
    targetUrl: string,
    resourceType: BlockedItem['resourceType']
  ): BlockedItem | null => {
    if (!activeShield) return null;
    let parsed: URL;
    try {
      parsed = new URL(targetUrl);
    } catch {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    const fullLower = targetUrl.toLowerCase();

    for (const rule of normalizedCustomRules) {
      if (host.includes(rule) || fullLower.includes(rule)) {
        return {
          domain: host,
          url: targetUrl,
          category: 'custom',
          resourceType,
          rule: `custom:${rule}`,
        };
      }
    }

    if (options.blockAds) {
      const adMatch = matchDomainList(host, AD_DOMAINS);
      if (adMatch) {
        return {
          domain: host,
          url: targetUrl,
          category: 'ad',
          resourceType,
          rule: `easylist:${adMatch}`,
        };
      }
    }

    if (options.blockTrackers) {
      const trackerMatch = matchDomainList(host, TRACKER_DOMAINS);
      if (trackerMatch) {
        return {
          domain: host,
          url: targetUrl,
          category: 'tracker',
          resourceType,
          rule: `easyprivacy:${trackerMatch}`,
        };
      }
      const socialMatch = matchDomainList(host, SOCIAL_TRACKERS);
      if (socialMatch) {
        return {
          domain: host,
          url: targetUrl,
          category: 'social',
          resourceType,
          rule: `social-shield:${socialMatch}`,
        };
      }
    }

    if (
      options.blockThirdParty &&
      resourceType === 'script' &&
      getBaseDomain(host) !== pageBaseDomain &&
      (fullLower.includes('track') ||
        fullLower.includes('pixel') ||
        fullLower.includes('telemetry') ||
        fullLower.includes('beacon') ||
        fullLower.includes('adserver'))
    ) {
      return {
        domain: host,
        url: targetUrl,
        category: 'tracker',
        resourceType,
        rule: 'third-party-heuristic',
      };
    }

    return null;
  };

  // Extract clean reader content BEFORE stripping/mutating DOM for proxy output
  const extracted = extractReadableContent($, finalUrl);

  // Remove restrictive CSP / X-Frame meta tags so proxied rendering works cleanly
  $('meta[http-equiv="Content-Security-Policy"], meta[http-equiv="X-Frame-Options"]').remove();

  // Inspect scripts
  $('script').each((_, el) => {
    const src = $(el).attr('src');
    if (src) {
      const resolved = resolveSafeUrl(src, finalUrl);
      if (resolved) {
        const hit = checkUrlBlocked(resolved, 'script');
        if (hit) {
          blocked.push(hit);
          $(el).remove();
          return;
        }
        $(el).attr('src', resolved);
      }
    } else if (activeShield) {
      const inlineText = $(el).html() || '';
      if (
        (options.blockTrackers &&
          (inlineText.includes('googletagmanager.com') ||
            inlineText.includes('google-analytics.com') ||
            inlineText.includes('fbq(') ||
            inlineText.includes('hotjar'))) ||
        (options.blockAds &&
          (inlineText.includes('adsbygoogle') || inlineText.includes('googletag.cmd')))
      ) {
        blocked.push({
          domain: pageHost,
          url: `${finalUrl}#inline-script`,
          category: inlineText.includes('ads') ? 'ad' : 'tracker',
          resourceType: 'script',
          rule: 'inline-ad-tracker-filter',
        });
        $(el).remove();
      }
    }
  });

  // Inspect iframes
  $('iframe').each((_, el) => {
    const src = $(el).attr('src');
    if (src) {
      const resolved = resolveSafeUrl(src, finalUrl);
      if (resolved) {
        const hit = checkUrlBlocked(resolved, 'iframe');
        if (hit) {
          blocked.push(hit);
          $(el).remove();
          return;
        }
        $(el).attr('src', resolved);
      }
    }
  });

  // Inspect images & tracking pixels
  $('img').each((_, el) => {
    const src = $(el).attr('src') || $(el).attr('data-src');
    const resolved = resolveSafeUrl(src, finalUrl);
    if (resolved) {
      const hit = checkUrlBlocked(resolved, 'image');
      if (hit) {
        blocked.push(hit);
        $(el).remove();
        return;
      }
      const w = Number($(el).attr('width'));
      const h = Number($(el).attr('height'));
      if (activeShield && options.blockTrackers && w === 1 && h === 1) {
        try {
          const imgHost = new URL(resolved).hostname;
          if (getBaseDomain(imgHost) !== pageBaseDomain) {
            blocked.push({
              domain: imgHost,
              url: resolved,
              category: 'tracker',
              resourceType: 'image',
              rule: '1x1-tracking-pixel',
            });
            $(el).remove();
            return;
          }
        } catch {
          // ignore
        }
      }
      $(el).attr('src', resolved);
      if (options.dataSaver) {
        $(el).attr('loading', 'lazy');
      }
    }
    const srcset = $(el).attr('srcset');
    if (srcset) {
      const rewritten = srcset
        .split(',')
        .map((entry) => {
          const parts = entry.trim().split(/\s+/);
          const abs = resolveSafeUrl(parts[0], finalUrl);
          return abs ? [abs, ...parts.slice(1)].join(' ') : entry;
        })
        .join(', ');
      $(el).attr('srcset', rewritten);
    }
  });

  // Rewrite stylesheet & icon links
  $('link').each((_, el) => {
    const href = $(el).attr('href');
    const resolved = resolveSafeUrl(href, finalUrl);
    if (resolved) {
      const hit = checkUrlBlocked(resolved, 'link');
      if (hit) {
        blocked.push(hit);
        $(el).remove();
        return;
      }
      $(el).attr('href', resolved);
    }
  });

  // Rewrite video/audio sources
  $('video, audio, source').each((_, el) => {
    const src = $(el).attr('src');
    const resolved = resolveSafeUrl(src, finalUrl);
    if (resolved) {
      $(el).attr('src', resolved);
    }
    const poster = $(el).attr('poster');
    const resolvedPoster = resolveSafeUrl(poster, finalUrl);
    if (resolvedPoster) {
      $(el).attr('poster', resolvedPoster);
    }
  });

  // Cosmetic ad containers
  if (activeShield && options.blockAds) {
    for (const selector of AD_SELECTORS) {
      const matched = $(selector);
      if (matched.length > 0) {
        blocked.push({
          domain: pageHost,
          url: `${finalUrl}#${selector}`,
          category: 'ad',
          resourceType: 'element',
          rule: `cosmetic:${selector}`,
        });
        matched.remove();
      }
    }
  }

  // Rewrite anchors & neutralize forced popup tabs when pop-up shield is active
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href');
    const resolved = resolveSafeUrl(href, finalUrl);
    if (resolved) {
      $(el).attr('href', resolved);
      if (activeShield && options.blockPopups && $(el).attr('target') === '_blank') {
        $(el).removeAttr('target');
      }
    }
  });

  // Ensure <head> exists and insert <base> + NEON X bridge script
  if ($('head').length === 0) {
    $('html').prepend('<head></head>');
  }
  $('base').remove();
  $('head').prepend(`<base href="${escapeHtmlAttr(finalUrl)}" />`);

  const bridgeScript = buildBridgeScript(finalUrl, activeShield && options.blockPopups);
  $('head').append(`<script data-neonx-bridge="true">${bridgeScript}</script>`);

  const title = extracted.title || pageHost;
  const favicon =
    extracted.favicon || `https://www.google.com/s2/favicons?domain=${encodeURIComponent(pageHost)}&sz=64`;

  return {
    html: $.html(),
    title,
    favicon,
    blocked,
    whitelisted,
    extracted,
  };
}

function escapeHtmlAttr(str: string): string {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function extractReadableContent($: cheerio.CheerioAPI, finalUrl: string): ExtractedPage {
  const pageUrl = new URL(finalUrl);
  const rawTitle =
    $('meta[property="og:title"]').attr('content') ||
    $('title').first().text() ||
    $('h1').first().text() ||
    pageUrl.hostname;
  const title = rawTitle.replace(/\s+/g, ' ').trim();

  const description = (
    $('meta[name="description"]').attr('content') ||
    $('meta[property="og:description"]').attr('content') ||
    ''
  )
    .replace(/\s+/g, ' ')
    .trim();

  const siteName = (
    $('meta[property="og:site_name"]').attr('content') || pageUrl.hostname.replace(/^www\./, '')
  ).trim();

  const iconHref =
    $('link[rel="icon"]').attr('href') ||
    $('link[rel="shortcut icon"]').attr('href') ||
    $('link[rel="apple-touch-icon"]').attr('href');
  const favicon =
    resolveSafeUrl(iconHref, finalUrl) ||
    `${pageUrl.origin}/favicon.ico`;

  const ogImage = resolveSafeUrl($('meta[property="og:image"]').attr('content'), finalUrl) || '';

  // Clone body content for clean readable extraction without mutating proxy HTML
  const rootSelector =
    $('article').length > 0
      ? $('article').first()
      : $('main').length > 0
        ? $('main').first()
        : $('body');

  const blocks: ReaderBlock[] = [];
  const seen = new Set<string>();

  rootSelector.find('h2, h3, p, blockquote, li').each((_, el) => {
    if (blocks.length >= 120) return;
    if ($(el).closest('nav, footer, header, aside, script, style, noscript').length > 0) return;
    const tag = (el as { tagName?: string }).tagName?.toLowerCase() as ReaderBlock['type'];
    const text = $(el).text().replace(/\s+/g, ' ').trim();
    if (!text) return;
    if ((tag === 'p' || tag === 'li') && text.length < 28) return;
    if (seen.has(text)) return;
    seen.add(text);
    blocks.push({ type: tag, text });
  });

  // Fallback if article/main had very little text
  if (blocks.length < 3) {
    $('p, h2, h3').each((_, el) => {
      if (blocks.length >= 60) return;
      const tag = (el as { tagName?: string }).tagName?.toLowerCase() as ReaderBlock['type'];
      const text = $(el).text().replace(/\s+/g, ' ').trim();
      if (text.length < 25 || seen.has(text)) return;
      seen.add(text);
      blocks.push({ type: tag === 'h2' || tag === 'h3' ? tag : 'p', text });
    });
  }

  const plainText = [title, description, ...blocks.map((b) => b.text)]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 18000);

  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  const readingMinutes = Math.max(1, Math.ceil(wordCount / 220));

  return {
    title,
    description,
    siteName,
    favicon,
    leadImage: ogImage,
    blocks,
    plainText,
    wordCount,
    readingMinutes,
  };
}

function buildBridgeScript(finalUrl: string, blockPopups: boolean): string {
  const safeBase = JSON.stringify(finalUrl).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');
  return `
(function() {
  var BASE_URL = ${safeBase};
  var BLOCK_POPUPS = ${blockPopups ? 'true' : 'false'};
  if (BLOCK_POPUPS) {
    var origOpen = window.open;
    window.open = function(u) {
      if (u && typeof u === 'string') {
        try {
          var abs = new URL(u, BASE_URL).toString();
          window.parent.postMessage({ type: 'NEONX_POPUP_BLOCKED', url: abs }, '*');
        } catch (e) {}
      }
      return null;
    };
  }

  function post(payload) {
    try { window.parent.postMessage(payload, '*'); } catch (e) {}
  }

  document.addEventListener('click', function(e) {
    var el = e.target;
    while (el && el.tagName !== 'A') el = el.parentElement;
    if (!el || !el.getAttribute('href')) return;
    var href = el.getAttribute('href');
    if (href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.toLowerCase().startsWith('javascript:')) return;
    try {
      var resolved = new URL(href, BASE_URL).toString();
      if (resolved.startsWith('http://') || resolved.startsWith('https://')) {
        e.preventDefault();
        if (el.hasAttribute('download') || /\\.(pdf|zip|apk|mp3|mp4|png|jpg|jpeg|webp|csv|json|tar|gz)$/i.test(resolved.split('?')[0])) {
          post({ type: 'NEONX_DOWNLOAD', url: resolved });
        } else {
          post({ type: 'NEONX_NAVIGATE', url: resolved });
        }
      }
    } catch (err) {}
  }, true);

  document.addEventListener('submit', function(e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'GET').toUpperCase();
    if (method === 'GET') {
      try {
        e.preventDefault();
        var action = form.getAttribute('action') || BASE_URL;
        var url = new URL(action, BASE_URL);
        var fd = new FormData(form);
        fd.forEach(function(val, key) {
          if (typeof val === 'string') url.searchParams.set(key, val);
        });
        post({ type: 'NEONX_NAVIGATE', url: url.toString() });
      } catch (err) {}
    }
  }, true);

  var selTimer = null;
  document.addEventListener('selectionchange', function() {
    clearTimeout(selTimer);
    selTimer = setTimeout(function() {
      var text = (window.getSelection ? window.getSelection().toString() : '').trim();
      post({ type: 'NEONX_SELECTION', text: text.slice(0, 1200) });
    }, 180);
  });

  window.addEventListener('load', function() {
    var videos = document.querySelectorAll('video').length;
    var audios = document.querySelectorAll('audio').length;
    post({
      type: 'NEONX_PAGE_READY',
      title: document.title || '',
      hasVideo: videos > 0,
      hasAudio: audios > 0,
      mediaCount: videos + audios
    });
  });

  window.addEventListener('message', function(e) {
    if (!e.data || typeof e.data !== 'object') return;
    if (e.data.type === 'NEONX_FIND') {
      var q = String(e.data.query || '').trim();
      if (!q) {
        post({ type: 'NEONX_FIND_RESULT', count: 0 });
        return;
      }
      var bodyText = (document.body && document.body.innerText) || '';
      var re = new RegExp(q.replace(/[.*+?^\${}()|[\\]\\\\]/g, '\\\\$&'), 'gi');
      var matches = bodyText.match(re);
      if (window.find) {
        try { window.find(q, false, Boolean(e.data.backwards), true, false, false, false); } catch (err) {}
      }
      post({ type: 'NEONX_FIND_RESULT', count: matches ? matches.length : 0 });
    } else if (e.data.type === 'NEONX_PRINT') {
      try { window.print(); } catch (err) {}
    }
  });
})();
`.trim();
}
