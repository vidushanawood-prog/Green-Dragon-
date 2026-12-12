import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import crypto from 'node:crypto';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { safeFetch, validatePublicUrl } from './server/security.ts';
import {
  getFilterCatalog,
  processPageWithNeonShield,
  type BlockedItem,
  type ExtractedPage,
} from './server/shield.ts';
import { generateAndroidProjectZip, getAndroidProjectFiles } from './server/androidGenerator.ts';
import {
  DragonSearchError,
  getGoogleSearchStatus,
  runDragonSearch,
  type SafeSearchMode,
  type SearchCategory,
} from './server/searchEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface CachedReport {
  url: string;
  title: string;
  favicon: string;
  isHttps: boolean;
  whitelisted: boolean;
  blocked: BlockedItem[];
  extracted: ExtractedPage;
  createdAt: number;
}

const reportCache = new Map<string, CachedReport>();

function pruneReportCache() {
  const cutoff = Date.now() - 10 * 60 * 1000;
  for (const [key, value] of reportCache.entries()) {
    if (value.createdAt < cutoff || reportCache.size > 120) {
      reportCache.delete(key);
    }
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseCsvParam(value: unknown, maxItems = 40): string[] {
  if (typeof value !== 'string' || !value.trim()) return [];
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, maxItems);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Health, Google Search provider status & Filter catalog metadata
  app.get('/api/status', (_req, res) => {
    res.json({
      ok: true,
      aiAvailable: Boolean(process.env.GEMINI_API_KEY?.trim()),
      searchProviders: getGoogleSearchStatus(),
      shieldCatalog: getFilterCatalog(),
    });
  });

  // Real live web proxy with NEON Shield ad/tracker filtering and sandboxed bridge
  app.get('/api/proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const reportId =
      typeof req.query.rid === 'string' && req.query.rid.length <= 64
        ? req.query.rid
        : crypto.randomUUID();
    const shieldEnabled = req.query.shield !== '0';
    const blockAds = req.query.ads !== '0';
    const blockTrackers = req.query.trackers !== '0';
    const blockThirdParty = req.query.thirdParty !== '0';
    const blockPopups = req.query.popups !== '0';
    const desktop = req.query.desktop === '1';
    const dataSaver = req.query.dataSaver === '1';
    const whitelist = parseCsvParam(req.query.whitelist);
    const customRules = parseCsvParam(req.query.customRules);

    try {
      const { response, finalUrl } = await safeFetch(rawUrl, { desktop });
      const contentType = response.headers.get('content-type') || 'text/html; charset=utf-8';

      // Handle non-HTML responses cleanly (plain text, JSON, XML, images)
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        if (contentType.startsWith('image/')) {
          const buf = Buffer.from(await response.arrayBuffer());
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.send(buf);
          return;
        }
        if (contentType.includes('application/pdf')) {
          const buf = Buffer.from(await response.arrayBuffer());
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('Cache-Control', 'no-store');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.send(buf);
          return;
        }
        const textBody = (await response.text()).slice(0, 500_000);
        const safeEscaped = textBody
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(
          `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;padding:24px;background:#050b08;color:#d1fae5;font:14px/1.6 monospace;white-space:pre-wrap;word-break:break-word;}</style></head><body>${safeEscaped}</body></html>`
        );
        return;
      }

      const rawHtml = (await response.text()).slice(0, 4_000_000);
      const processed = processPageWithNeonShield(rawHtml, finalUrl, {
        enabled: shieldEnabled,
        blockAds,
        blockTrackers,
        blockThirdParty,
        blockPopups,
        dataSaver,
        whitelist,
        customRules,
      });

      pruneReportCache();
      reportCache.set(reportId, {
        url: finalUrl,
        title: processed.title,
        favicon: processed.favicon,
        isHttps: finalUrl.startsWith('https://'),
        whitelisted: processed.whitelisted,
        blocked: processed.blocked,
        extracted: processed.extracted,
        createdAt: Date.now(),
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('Referrer-Policy', 'no-referrer');
      res.send(processed.html);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reach website.';
      const safeMsg = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const safeUrl = rawUrl.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      res.status(502).setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#030806;color:#e4ece8;font-family:system-ui,-apple-system,sans-serif;padding:24px;box-sizing:border-box}
  .card{max-width:480px;width:100%;background:#0a1510;border:1px solid rgba(16,185,129,0.25);border-radius:20px;padding:28px}
  h1{margin:0 0 8px;font-size:20px;color:#ecfdf5}
  p{margin:0 0 14px;font-size:14px;line-height:1.6;color:#94a3b8}
  code{display:block;padding:10px 12px;border-radius:10px;background:#030806;color:#6ee7b7;font-size:12px;overflow-wrap:anywhere;margin-bottom:18px}
  button{background:#10b981;color:#02100a;border:0;border-radius:10px;padding:10px 18px;font-weight:600;font-size:14px;cursor:pointer}
</style>
</head>
<body>
  <div class="card">
    <h1>Connection interrupted</h1>
    <p>${safeMsg}</p>
    <code>${safeUrl}</code>
    <button onclick="window.location.reload()">Try Again</button>
  </div>
</body>
</html>`);
    }
  });

  // Retrieve exact NEON Shield report + Reading Mode extract for a loaded request
  app.get('/api/shield-report/:rid', (req, res) => {
    const entry = reportCache.get(req.params.rid);
    if (!entry) {
      res.status(404).json({ error: 'Report not available yet.' });
      return;
    }
    res.json(entry);
  });

  // Direct page metadata + readable content extraction (also used by Reading Mode / AI if needed)
  app.get('/api/page-extract', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    const desktop = req.query.desktop === '1';
    try {
      const { response, finalUrl } = await safeFetch(rawUrl, { desktop });
      const rawHtml = (await response.text()).slice(0, 3_000_000);
      const processed = processPageWithNeonShield(rawHtml, finalUrl, {
        enabled: true,
        blockAds: true,
        blockTrackers: true,
        blockThirdParty: true,
        blockPopups: true,
        dataSaver: false,
        whitelist: [],
        customRules: [],
      });
      res.json({
        url: finalUrl,
        isHttps: finalUrl.startsWith('https://'),
        title: processed.title,
        favicon: processed.favicon,
        blocked: processed.blocked,
        extracted: processed.extracted,
      });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Failed to load webpage content.',
      });
    }
  });

  // Search suggestions: DuckDuckGo removed and unofficial Google autocomplete endpoints are not used.
  // Client-side suggestions are served from the user's local search history, bookmarks, and browsing history.
  app.get('/api/search-suggest', (_req, res) => {
    res.json({
      suggestions: [],
      provider: 'local-history-only',
      supported: false,
    });
  });

  // Official Google-backed GREEN DRAGON Search endpoint (Web, Images, Videos, News + Safe Search + Pagination)
  app.get('/api/search', async (req, res) => {
    const rawQuery = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!rawQuery || rawQuery.length > 200) {
      res.status(400).json({ error: 'Please enter a search query (1–200 characters).' });
      return;
    }

    const rawCat = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : 'web';
    const category: SearchCategory =
      rawCat === 'images' || rawCat === 'videos' || rawCat === 'news' ? rawCat : 'web';

    const rawSafe = typeof req.query.safe === 'string' ? req.query.safe.toLowerCase() : 'moderate';
    const safeSearch: SafeSearchMode =
      rawSafe === 'off' || rawSafe === 'strict' ? rawSafe : 'moderate';

    const rawPage = Number(req.query.page || 1);
    const page = Number.isFinite(rawPage) ? Math.min(5, Math.max(1, Math.floor(rawPage))) : 1;

    try {
      const payload = await runDragonSearch({
        query: rawQuery,
        category,
        safeSearch,
        page,
        ai: getGeminiClient(),
      });
      res.json(payload);
    } catch (err) {
      if (err instanceof DragonSearchError) {
        res.status(err.statusCode).json({
          error: err.message,
          code: err.code,
          providerAttempted: err.providerAttempted,
          providerStatus: err.providerStatus,
          setupSteps: err.setupSteps,
        });
        return;
      }
      res.status(502).json({
        error: err instanceof Error ? err.message : 'GREEN DRAGON Search encountered an upstream Google API error.',
        code: 'GOOGLE_UPSTREAM_ERROR',
        providerAttempted: 'Google Search API',
        providerStatus: getGoogleSearchStatus(),
      });
    }
  });

  // Real streaming file download proxy with SSRF protection
  app.get('/api/download', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url : '';
    try {
      await validatePublicUrl(rawUrl);
      const { response, finalUrl } = await safeFetch(rawUrl, {
        accept: '*/*',
        timeoutMs: 25000,
      });
      if (!response.ok) {
        res.status(response.status).json({ error: `Remote server returned HTTP ${response.status}.` });
        return;
      }

      const contentLengthHeader = response.headers.get('content-length');
      const maxBytes = 25 * 1024 * 1024;
      if (contentLengthHeader && Number(contentLengthHeader) > maxBytes) {
        res.status(413).json({ error: 'File exceeds the 25 MB browser proxy download limit.' });
        return;
      }

      const parsedFinal = new URL(finalUrl);
      const rawName = path.basename(parsedFinal.pathname) || 'download';
      const safeFilename = rawName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'download';

      const contentType = response.headers.get('content-type') || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"`);
      if (contentLengthHeader) {
        res.setHeader('Content-Length', contentLengthHeader);
      }

      const arrayBuf = await response.arrayBuffer();
      if (arrayBuf.byteLength > maxBytes) {
        res.status(413).end();
        return;
      }
      res.send(Buffer.from(arrayBuf));
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Download failed.',
      });
    }
  });

  // Optional Server-Side GREEN DRAGON AI Assistant (Gemini 4 Hydrogen via @google/genai)
  app.post('/api/ai/assist', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GREEN DRAGON AI is optional and currently unavailable because no server Gemini API key is configured. Core browsing remains fully active.',
      });
      return;
    }

    const body = req.body as {
      mode?: string;
      prompt?: string;
      pageTitle?: string;
      pageUrl?: string;
      pageContent?: string;
      selectedText?: string;
      targetLanguage?: string;
      tabsContext?: Array<{ title?: string; url?: string; content?: string }>;
      comparedTabs?: Array<{ title?: string; url?: string; excerpt?: string; content?: string }>;
    };

    const mode = body.mode || 'ask';
    const pageTitle = String(body.pageTitle || '').slice(0, 240);
    const pageUrl = String(body.pageUrl || '').slice(0, 600);
    const pageContent = String(body.pageContent || '').slice(0, 14000);
    const selectedText = String(body.selectedText || '').slice(0, 2000);
    const userPrompt = String(body.prompt || '').slice(0, 1500);
    const targetLanguage = String(body.targetLanguage || 'Spanish').slice(0, 60);
    const rawTabs = Array.isArray(body.tabsContext)
      ? body.tabsContext
      : Array.isArray(body.comparedTabs)
        ? body.comparedTabs
        : [];
    const tabsContext = rawTabs.slice(0, 4).map((t, i) => ({
      index: i + 1,
      title: String(t.title || `Tab ${i + 1}`).slice(0, 180),
      url: String(t.url || '').slice(0, 400),
      content: String(t.content || ('excerpt' in t ? t.excerpt : '') || '').slice(0, 4500),
    }));

    const instruction =
      'You are GREEN DRAGON AI, a sharp, accurate browsing and research assistant built into the GREEN DRAGON browser. Base your answer strictly on the provided webpage or tab context when referencing open pages. Use clear headings and bullet points where helpful.';
    let contents = '';

    switch (mode) {
      case 'summarize':
        contents = `Summarize the following webpage in 4-6 crisp bullet points plus a 1-sentence bottom line.\n\nTitle: ${pageTitle}\nURL: ${pageUrl}\n\nContent:\n${pageContent}`;
        break;
      case 'explain':
        contents = `Explain the following selected passage clearly in plain language, noting its context from the webpage if relevant.\n\nPage: ${pageTitle} (${pageUrl})\nSelected text:\n"${selectedText || userPrompt}"\n\nSurrounding context:\n${pageContent.slice(0, 4000)}`;
        break;
      case 'translate':
        contents = `Translate the following webpage summary and key content faithfully into ${targetLanguage}. Preserve structure and meaning.\n\nTitle: ${pageTitle}\n\nContent:\n${pageContent.slice(0, 9000)}`;
        break;
      case 'reading_assist':
        contents = `Provide reading assistance for this webpage: list 3 key takeaways, define any complex terms used in the text, and suggest 3 thoughtful follow-up questions.\n\nTitle: ${pageTitle}\nURL: ${pageUrl}\n\nContent:\n${pageContent}`;
        break;
      case 'compare_tabs': {
        if (tabsContext.length < 2) {
          res.status(400).json({ error: 'Open at least 2 websites in separate tabs to compare them.' });
          return;
        }
        const formattedTabs = tabsContext
          .map(
            (t) =>
              `--- TAB ${t.index}: ${t.title} (${t.url}) ---\n${t.content || '(No extracted text available)'}`
          )
          .join('\n\n');
        contents = `Compare the following ${tabsContext.length} open browser tabs clearly. Highlight similarities, key differences, strengths/gaps, and synthesize a concise recommendation.${userPrompt ? `\n\nFocus question: ${userPrompt}` : ''}\n\n${formattedTabs}`;
        break;
      }
      case 'research':
        contents = `Act as a structured research assistant for the topic "${userPrompt || pageTitle}". Provide:\n1. Concise overview\n2. Key facts or dimensions to evaluate\n3. Four high-signal web search queries to investigate further.${pageContent ? `\n\nActive page context (${pageUrl}):\n${pageContent.slice(0, 5000)}` : ''}`;
        break;
      case 'smart_search':
        contents = `Given the user's browsing intent "${userPrompt}", provide a brief, helpful direct answer and suggest 4 precise web search queries they can run immediately.`;
        break;
      default:
        contents = pageContent
          ? `Answer the user's question using the webpage context below.\n\nTitle: ${pageTitle}\nURL: ${pageUrl}\n\nWebpage content:\n${pageContent}\n\nUser question: ${userPrompt}`
          : `User question: ${userPrompt}`;
        break;
    }

    if (!contents.trim()) {
      res.status(400).json({ error: 'Please provide a question or open a webpage first.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: instruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      res.json({
        reply: response.text ?? 'No response generated.',
        model: 'gemini-4-hydrogen',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'GREEN DRAGON AI request failed.';
      res.status(502).json({ error: message });
    }
  });

  // Android Native Kotlin / Jetpack Compose Gradle project inspector & ZIP export
  app.get('/api/android-files', (_req, res) => {
    res.json({ files: getAndroidProjectFiles() });
  });

  app.get('/api/android-project.zip', async (_req, res) => {
    try {
      const zipBuffer = await generateAndroidProjectZip();
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="green-dragon-android-gradle-project.zip"');
      res.send(zipBuffer);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to build Android project archive.',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GREEN DRAGON server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GREEN DRAGON server:', err);
  process.exit(1);
});
