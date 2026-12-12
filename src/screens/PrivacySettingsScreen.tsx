import { useState } from 'react';
import {
  ArrowLeft,
  CloudOff,
  Download,
  KeyRound,
  Lock,
  Puzzle,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import type { NeonVaultState, PrivacySettings } from '../types/browser';
import { decryptVaultPayload, encryptVaultPayload } from '../vault/storage';

interface PrivacySettingsScreenProps {
  privacy: PrivacySettings;
  vaultState: NeonVaultState;
  onUpdatePrivacy: (next: PrivacySettings) => void;
  onClearAllBrowsingData: () => void;
  onRestoreVaultBackup: (backup: NeonVaultState) => void;
  onBack: () => void;
}

export function PrivacySettingsScreen({
  privacy,
  vaultState,
  onUpdatePrivacy,
  onClearAllBrowsingData,
  onRestoreVaultBackup,
  onBack,
}: PrivacySettingsScreenProps) {
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [cryptoBusy, setCryptoBusy] = useState(false);

  const exportVault = () => {
    const blob = new Blob([JSON.stringify(vaultState, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = `green-dragon-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(href);
    setNotice('Exported GREEN DRAGON Vault JSON backup.');
  };

  const importVault = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as NeonVaultState;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.bookmarks)) {
          throw new Error('Invalid backup format');
        }
        onRestoreVaultBackup(parsed);
        setNotice('GREEN DRAGON Vault backup restored successfully.');
      } catch {
        setNotice('Selected file is not a valid GREEN DRAGON JSON backup.');
      }
    };
    reader.readAsText(file);
  };

  const exportEncryptedSyncBundle = async () => {
    if (passphrase.trim().length < 6) {
      setNotice('Please enter a passphrase of at least 6 characters to encrypt your sync bundle.');
      return;
    }
    setCryptoBusy(true);
    try {
      const syncPayload: Partial<NeonVaultState> = {
        bookmarks: vaultState.bookmarks,
        bookmarkFolders: vaultState.bookmarkFolders,
        shortcuts: vaultState.shortcuts,
        notes: vaultState.notes,
        offlinePages: vaultState.offlinePages,
        theme: vaultState.theme,
        animation: vaultState.animation,
        shield: vaultState.shield,
        privacy: vaultState.privacy,
        history: privacy.syncIncludeHistory ? vaultState.history : [],
      };
      const encrypted = await encryptVaultPayload(
        syncPayload as Record<string, unknown>,
        passphrase.trim()
      );
      const blob = new Blob([encrypted], { type: 'application/json' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = `green-dragon-sync-${new Date().toISOString().slice(0, 10)}.gdvault`;
      a.click();
      URL.revokeObjectURL(href);
      setNotice('Created AES-256-GCM encrypted .gdvault sync bundle.');
    } catch {
      setNotice('Web Crypto encryption is unavailable in this environment.');
    } finally {
      setCryptoBusy(false);
    }
  };

  const importEncryptedSyncBundle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (passphrase.trim().length < 6) {
      setNotice('Enter the bundle passphrase above before importing an encrypted .gdvault file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setCryptoBusy(true);
      try {
        const decrypted = await decryptVaultPayload(
          String(reader.result || ''),
          passphrase.trim()
        );
        onRestoreVaultBackup({
          ...vaultState,
          ...decrypted,
          bookmarks: Array.isArray(decrypted.bookmarks) ? decrypted.bookmarks : vaultState.bookmarks,
          notes: Array.isArray(decrypted.notes) ? decrypted.notes : vaultState.notes,
          offlinePages: Array.isArray(decrypted.offlinePages)
            ? decrypted.offlinePages
            : vaultState.offlinePages,
        });
        setNotice('Decrypted and merged encrypted .gdvault sync bundle.');
      } catch {
        setNotice('Decryption failed — check your passphrase or file integrity.');
      } finally {
        setCryptoBusy(false);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Settings"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="font-display text-2xl font-bold text-zinc-50">
              Privacy, Encrypted Sync & Vault
            </h1>
            <p className="text-xs text-zinc-400">
              Cookie isolation, AES-256-GCM encrypted sync bundles, optional AI toggle, and platform transparency
            </p>
          </div>
        </div>

        {notice && (
          <div className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-950/35 px-4 py-3 text-xs text-emerald-200">
            {notice}
          </div>
        )}

        {/* Encrypted Cross-Device Sync Bundle (Real Web Crypto AES-256-GCM) */}
        <section className="nx-holo-card mt-6 rounded-3xl p-5">
          <div className="flex items-center gap-2.5">
            <Lock className="h-5 w-5 text-lime-300" />
            <div>
              <h2 className="font-display text-base font-bold text-zinc-100">
                Encrypted Sync Vault (.gdvault)
              </h2>
              <p className="text-xs text-zinc-400">
                Real client-side PBKDF2-SHA256 + AES-256-GCM encryption for bookmarks, notes, offline pages, and theme settings.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="flex flex-1 items-center gap-2 rounded-xl border border-emerald-400/25 bg-black/60 px-3.5 py-2">
              <KeyRound className="h-4 w-4 shrink-0 text-emerald-400" />
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Sync passphrase (min 6 chars)..."
                className="w-full bg-transparent text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={cryptoBusy}
              onClick={exportEncryptedSyncBundle}
              className="nx-glow-btn flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Encrypted</span>
            </button>
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25">
              <Upload className="h-3.5 w-3.5" />
              <span>Import .gdvault</span>
              <input
                type="file"
                accept=".gdvault,.json"
                onChange={importEncryptedSyncBundle}
                className="hidden"
              />
            </label>
          </div>

          <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={privacy.syncIncludeHistory}
              onChange={(e) =>
                onUpdatePrivacy({ ...privacy, syncIncludeHistory: e.target.checked })
              }
              className="accent-emerald-400"
            />
            <span>Include browsing history in encrypted sync bundle (opt-in)</span>
          </label>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-500/15 bg-black/45 p-3 text-[11px] text-zinc-400">
            <CloudOff className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
            <span>
              GREEN DRAGON keeps your data 100% local by default and never pretends to run cloud sync without a connected server. Use encrypted <span className="font-mono text-emerald-300">.gdvault</span> files to transfer your vault across devices safely.
            </span>
          </div>
        </section>

        {/* Cookie Policy */}
        <section className="nx-glass mt-5 rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-zinc-100">Cookie Policy</h2>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'standard', label: 'Allow All' },
                { id: 'block-third-party', label: 'Block Third-Party' },
                { id: 'block-all', label: 'Strict Block All' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdatePrivacy({ ...privacy, cookiePolicy: opt.id })}
                className={`rounded-xl px-4 py-2.5 text-xs font-medium transition-colors ${
                  privacy.cookiePolicy === opt.id
                    ? 'bg-emerald-500 text-black'
                    : 'border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {/* Session, AI & Performance Toggles */}
        <section className="nx-glass mt-5 divide-y divide-emerald-500/10 rounded-2xl px-5">
          {[
            {
              key: 'restoreSessionOnLaunch' as const,
              title: 'Restore Previous Session & Crash Recovery',
              desc: 'Reopen standard tabs automatically on launch (private tabs are never restored).',
            },
            {
              key: 'aiEnabled' as const,
              title: 'Enable Optional GREEN DRAGON AI',
              desc: 'Turn off completely if you prefer a zero-AI browsing experience.',
            },
            {
              key: 'clearHistoryOnExit' as const,
              title: 'Clear History Automatically',
              desc: 'Do not persist standard history across reloads.',
            },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-4 py-4">
              <div>
                <p className="text-sm font-medium text-zinc-100">{row.title}</p>
                <p className="text-xs text-zinc-400">{row.desc}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={privacy[row.key]}
                onClick={() => onUpdatePrivacy({ ...privacy, [row.key]: !privacy[row.key] })}
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  privacy[row.key] ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-black transition-transform ${
                    privacy[row.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </section>

        {/* Plain JSON Backup & Wipe */}
        <section className="nx-glass mt-5 rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-zinc-100">
            Local Vault Backup & Browsing Data
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Export an unencrypted local JSON snapshot or wipe history, downloads, and Shield logs.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={exportVault}
              className="flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-black hover:bg-emerald-400"
            >
              <Download className="h-4 w-4" />
              <span>Export JSON Backup</span>
            </button>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/25 px-4 py-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10">
              <Upload className="h-4 w-4" />
              <span>Restore JSON</span>
              <input type="file" accept=".json" onChange={importVault} className="hidden" />
            </label>

            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="flex items-center gap-2 rounded-xl border border-red-500/30 px-4 py-2.5 text-xs font-medium text-red-300 hover:bg-red-500/15"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear Browsing Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAllBrowsingData();
                    setConfirmWipe(false);
                    setNotice('Browsing history, downloads, and Shield logs cleared.');
                  }}
                  className="rounded-xl bg-red-500 px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Confirm Wipe
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="px-3 py-2 text-xs text-zinc-400"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Honest Extensions, Autofill & VPN Architecture Notes */}
        <section className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="nx-glass rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <Puzzle className="h-4 w-4 text-emerald-400" />
              <span>Extensions & Android Autofill</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              Android System WebView does not execute desktop Chrome WebExtensions. GREEN DRAGON provides modular userscript/filter hooks, and delegates password autofill safely to Android&apos;s system Autofill Framework in the native Kotlin export instead of storing plaintext passwords.
            </p>
          </div>

          <div className="nx-glass rounded-2xl p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
              <ShieldAlert className="h-4 w-4 text-lime-400" />
              <span>Android VPN Integration</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">
              GREEN DRAGON intentionally omits any fake VPN toggle. On Android devices, connect through Android System VPN Settings or a verified WireGuard / OpenVPN provider using Android&apos;s <span className="font-mono text-emerald-300">VpnService</span> API.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
