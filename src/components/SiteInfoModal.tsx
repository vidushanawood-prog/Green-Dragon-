import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  BookmarkPlus,
  Globe,
  Lock,
  QrCode,
  ShieldCheck,
  ShieldOff,
  Sliders,
  X,
} from 'lucide-react';
import type { BrowserTab, PrivacySettings, ShieldSettings } from '../types/browser';
import { analyzeUrlSafety, extractHost } from '../vault/storage';

interface SiteInfoModalProps {
  open: boolean;
  tab: BrowserTab;
  shield: ShieldSettings;
  privacy: PrivacySettings;
  onClose: () => void;
  onToggleWhitelistHost: (host: string) => void;
  onOpenPermissions: () => void;
  onSaveOffline: () => void;
  onOpenQrShare: () => void;
}

export function SiteInfoModal({
  open,
  tab,
  shield,
  privacy,
  onClose,
  onToggleWhitelistHost,
  onOpenPermissions,
  onSaveOffline,
  onOpenQrShare,
}: SiteInfoModalProps) {
  const host = tab.url ? extractHost(tab.url) : '';
  const warning = tab.url ? analyzeUrlSafety(tab.url) : null;
  const isWhitelisted =
    Boolean(host) && shield.whitelist.some((h) => h.toLowerCase() === host.toLowerCase());

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Website Security and Information"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="nx-holo-card w-full max-w-md rounded-3xl p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-emerald-400/15 pb-3.5">
              <div className="flex items-center gap-2.5">
                {tab.isHttps ? (
                  <Lock className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Globe className="h-4 w-4 text-amber-400" />
                )}
                <h2 className="font-display text-base font-bold text-zinc-50">
                  Website Information
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close website information"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-400 hover:bg-emerald-500/15 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tab.url ? (
              <div className="mt-4 space-y-3.5 text-xs">
                <div>
                  <p className="font-semibold text-zinc-100">{tab.title || host}</p>
                  <p className="mt-0.5 break-all font-mono text-[11px] text-emerald-300/85">
                    {tab.url}
                  </p>
                </div>

                {/* HTTPS / TLS Status */}
                <div
                  className={`rounded-2xl border p-3.5 ${
                    tab.isHttps && !warning
                      ? 'border-emerald-400/30 bg-emerald-950/35 text-emerald-100'
                      : 'border-amber-500/35 bg-amber-950/30 text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold">
                    {tab.isHttps && !warning ? (
                      <>
                        <ShieldCheck className="h-4 w-4 text-emerald-400" />
                        <span>Connection is encrypted (HTTPS)</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="h-4 w-4 text-amber-400" />
                        <span>
                          {warning?.level === 'high'
                            ? 'Suspicious Website Warning'
                            : 'Connection Caution'}
                        </span>
                      </>
                    )}
                  </div>
                  {warning ? (
                    <ul className="mt-2 space-y-1 text-[11px] opacity-90">
                      {warning.reasons.map((r) => (
                        <li key={r}>• {r}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-[11px] text-zinc-300">
                      Strict TLS validation is enforced; invalid certificates are never silently bypassed.
                    </p>
                  )}
                </div>

                {/* Real Shield & Privacy Details */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-emerald-500/15 bg-black/50 p-3">
                    <p className="text-[11px] text-zinc-400">Blocked on this page</p>
                    <p className="mt-1 font-mono text-lg font-bold tabular-nums text-lime-300">
                      {tab.blockedOnPage.length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-emerald-500/15 bg-black/50 p-3">
                    <p className="text-[11px] text-zinc-400">Cookie Policy</p>
                    <p className="mt-1 text-xs font-semibold capitalize text-emerald-200">
                      {privacy.cookiePolicy.replace(/-/g, ' ')}
                    </p>
                  </div>
                </div>

                {/* Per-Site Actions */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onToggleWhitelistHost(host)}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2.5 text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                  >
                    {isWhitelisted ? (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Enable Shield</span>
                      </>
                    ) : (
                      <>
                        <ShieldOff className="h-3.5 w-3.5 text-amber-300" />
                        <span>Allowlist Site</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPermissions();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2.5 text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                  >
                    <Sliders className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Permissions</span>
                  </button>

                  <button
                    type="button"
                    disabled={!tab.extracted}
                    onClick={() => {
                      onSaveOffline();
                      onClose();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2.5 text-xs font-medium text-zinc-100 hover:bg-emerald-500/15 disabled:opacity-40"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5 text-lime-300" />
                    <span>Save Offline</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenQrShare();
                    }}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/50 px-3 py-2.5 text-xs font-medium text-zinc-100 hover:bg-emerald-500/15"
                  >
                    <QrCode className="h-3.5 w-3.5 text-emerald-300" />
                    <span>QR Code</span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-xs text-zinc-400">
                Open any live website to inspect its HTTPS connection, Green Dragon Shield blocks, and site permissions.
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
