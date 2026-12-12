import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileDown,
  Loader2,
  PictureInPicture2,
  RotateCcw,
  Share2,
  Trash2,
  XCircle,
} from 'lucide-react';
import type { DownloadItem } from '../types/browser';
import { formatBytes } from '../vault/storage';

interface DownloadsScreenProps {
  downloads: DownloadItem[];
  sessionFileUrls?: Record<string, string>;
  onOpenInBrowser?: (url: string) => void;
  onStartDownload: (url: string) => void;
  onCancelDownload?: (id: string) => void;
  onRemoveDownload: (id: string) => void;
  onClearDownloads: () => void;
}

export function DownloadsScreen({
  downloads,
  sessionFileUrls = {},
  onOpenInBrowser,
  onStartDownload,
  onCancelDownload,
  onRemoveDownload,
  onClearDownloads,
}: DownloadsScreenProps) {
  const [urlInput, setUrlInput] = useState('');
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const handleOpenFile = (item: DownloadItem) => {
    const blobUrl = sessionFileUrls[item.id];
    if (blobUrl) {
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = item.filename;
      a.click();
      return;
    }
    if (onOpenInBrowser) {
      onOpenInBrowser(item.url);
    }
  };

  const handleShareFile = async (item: DownloadItem) => {
    try {
      if (navigator.share) {
        await navigator.share({ title: item.filename, url: item.url });
        return;
      }
      await navigator.clipboard.writeText(item.url);
      setShareFeedback(`Copied link for ${item.filename}`);
      window.setTimeout(() => setShareFeedback(null), 2200);
    } catch {
      // User cancelled share dialog
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    const normalized = /^https?:\/\//i.test(urlInput.trim())
      ? urlInput.trim()
      : `https://${urlInput.trim()}`;
    onStartDownload(normalized);
    setUrlInput('');
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
              GREEN DRAGON Downloads
            </h1>
            <p className="mt-1 text-xs text-zinc-400">
              Real streaming file transfers verified through the GREEN DRAGON download proxy with live progress, cancel, and retry
            </p>
          </div>
          {downloads.length > 0 && (
            <button
              type="button"
              onClick={onClearDownloads}
              className="rounded-xl border border-emerald-500/20 px-3.5 py-2 text-xs text-zinc-300 hover:bg-emerald-500/10"
            >
              Clear History
            </button>
          )}
        </div>

        {/* Direct Download Input */}
        <form onSubmit={handleSubmit} className="nx-holo-card mt-6 flex flex-col gap-3 rounded-3xl p-4 sm:flex-row">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste any direct file URL (PDF, PNG, ZIP, JSON, CSV)..."
            required
            className="flex-1 rounded-xl border border-emerald-500/20 bg-black/55 px-4 py-2.5 font-mono text-xs text-zinc-100 placeholder:font-sans placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            className="nx-glow-btn flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-black"
          >
            <Download className="h-4 w-4" />
            <span>Download File</span>
          </button>
        </form>

        {shareFeedback && (
          <div className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-950/40 px-4 py-2 text-xs text-emerald-200">
            {shareFeedback}
          </div>
        )}

        {/* Downloads List */}
        {downloads.length === 0 ? (
          <div className="nx-holo-card mt-8 flex flex-col items-center rounded-3xl p-12 text-center">
            <FileDown className="h-9 w-9 text-emerald-400/70" />
            <p className="mt-3 font-display text-base font-semibold text-zinc-100">
              No downloads yet
            </p>
            <p className="mt-1 text-sm text-zinc-400">
              Click any downloadable link while browsing or enter a direct file URL above.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {downloads.map((item) => {
              const percent =
                item.totalBytes > 0
                  ? Math.min(100, Math.round((item.receivedBytes / item.totalBytes) * 100))
                  : item.status === 'completed'
                    ? 100
                    : 0;

              return (
                <div key={item.id} className="nx-holo-card rounded-3xl p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {(item.status === 'downloading' || item.status === 'queued') && (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
                        )}
                        {item.status === 'completed' && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                        {(item.status === 'failed' || item.status === 'canceled') && (
                          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                        )}
                        <p className="truncate text-sm font-semibold text-zinc-100">
                          {item.filename}
                        </p>
                      </div>
                      <p className="mt-1 truncate font-mono text-[11px] text-zinc-400">
                        {item.url}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {item.status === 'downloading' && onCancelDownload && (
                        <button
                          type="button"
                          onClick={() => onCancelDownload(item.id)}
                          aria-label={`Cancel ${item.filename}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-amber-300 hover:bg-amber-500/15"
                          title="Cancel download"
                        >
                          <XCircle className="h-4 w-4" />
                        </button>
                      )}
                      {item.status === 'completed' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenFile(item)}
                            aria-label={`Open ${item.filename}`}
                            title={sessionFileUrls[item.id] ? 'Save / Open file' : 'Open file in browser'}
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-emerald-300 hover:bg-emerald-500/15"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleShareFile(item)}
                            aria-label={`Share ${item.filename}`}
                            title="Share file link"
                            className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-300 hover:bg-emerald-500/15 hover:text-emerald-300"
                          >
                            <Share2 className="h-4 w-4" />
                          </button>
                        </>
                      )}
                      {(item.status === 'failed' || item.status === 'canceled' || item.status === 'completed') && (
                        <button
                          type="button"
                          onClick={() => onStartDownload(item.url)}
                          aria-label={`Retry ${item.filename}`}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-emerald-300 hover:bg-emerald-500/15"
                          title="Download again"
                        >
                          <RotateCcw className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveDownload(item.id)}
                        aria-label={`Remove ${item.filename}`}
                        className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-500 hover:bg-red-500/15 hover:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Animated Emerald Progress Bar */}
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-emerald-950/75 ring-1 ring-emerald-500/20">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        item.status === 'failed' || item.status === 'canceled'
                          ? 'bg-red-500'
                          : 'bg-gradient-to-r from-emerald-500 via-emerald-300 to-lime-300 shadow-[0_0_12px_rgba(74,222,128,0.65)]'
                      }`}
                      style={{ width: `${item.status === 'downloading' && percent === 0 ? 35 : percent}%` }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                    <span>
                      {item.status === 'failed'
                        ? item.error || 'Transfer failed'
                        : item.status === 'canceled'
                          ? 'Canceled by user'
                          : item.status === 'completed'
                            ? `Completed · ${formatBytes(item.receivedBytes)}`
                            : `Downloading · ${formatBytes(item.receivedBytes)}${
                                item.totalBytes > 0 ? ` / ${formatBytes(item.totalBytes)}` : ''
                              }`}
                    </span>
                    <span>{percent}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Honest Media & Native Android Capabilities Note */}
        <div className="nx-glass mt-6 flex items-start gap-3 rounded-2xl p-4 text-xs text-zinc-400">
          <PictureInPicture2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <p>
            <span className="font-semibold text-zinc-200">Media & Android Download Manager:</span>{' '}
            Standard HTML5 video/audio playback works inside loaded webpages. System-level Android DownloadManager notifications, Picture-in-Picture, and Chromecast routing are included in the native Android Studio Kotlin export under <span className="font-mono text-emerald-300">About GREEN DRAGON</span>.
          </p>
        </div>
      </div>
    </div>
  );
}
