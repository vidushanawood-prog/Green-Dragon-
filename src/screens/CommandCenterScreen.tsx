import {
  BatteryCharging,
  Bookmark,
  BookOpenCheck,
  Columns2,
  Cpu,
  Download,
  EyeOff,
  HardDrive,
  History,
  Layers,
  Lock,
  Palette,
  QrCode,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
} from 'lucide-react';
import { GreenDragonCrest3D } from '../animation/GreenDragonCrest3D';
import { AnimatedCounter } from '../animation/AnimatedCounter';
import type {
  AnimationSettings,
  BrowserProfile,
  BrowserTab,
  NeonVaultState,
  ScreenId,
  ThemeSettings,
} from '../types/browser';
import { formatBytes, measureVaultStorageBytes } from '../vault/storage';

interface CommandCenterScreenProps {
  vault: NeonVaultState;
  tabs: BrowserTab[];
  activeTab: BrowserTab;
  activeProfile: BrowserProfile;
  splitScreenActive: boolean;
  onNavigateScreen: (screen: ScreenId) => void;
  onOpenQrTools: () => void;
  onToggleShield: () => void;
  onToggleBatterySaver: () => void;
  onToggleDataSaver: () => void;
  onToggleAiEnabled: () => void;
  onToggleSplitScreen: () => void;
  onNewPrivateTab: () => void;
  theme: ThemeSettings;
  animation: AnimationSettings;
}

export function CommandCenterScreen({
  vault,
  tabs,
  activeTab,
  activeProfile,
  splitScreenActive,
  onNavigateScreen,
  onOpenQrTools,
  onToggleShield,
  onToggleBatterySaver,
  onToggleDataSaver,
  onToggleAiEnabled,
  onToggleSplitScreen,
  onNewPrivateTab,
  theme,
  animation,
}: CommandCenterScreenProps) {
  const storage = measureVaultStorageBytes(vault);
  const privateCount = tabs.filter((t) => t.isPrivate).length;
  const activeDownloadCount = vault.downloads.filter(
    (d) => d.status === 'downloading' || d.status === 'queued'
  ).length;

  const tiles: Array<{
    id: string;
    label: string;
    meta: string;
    icon: typeof Layers;
    accent?: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'tabs',
      label: '3D Tabs & Groups',
      meta: `${tabs.length} open · ${vault.tabGroups.length} groups`,
      icon: Layers,
      accent: true,
      onClick: () => onNavigateScreen('tabs'),
    },
    {
      id: 'shield',
      label: 'GREEN DRAGON Shield',
      meta: vault.shield.enabled
        ? `${vault.shieldLog.length} blocked`
        : 'Shield paused',
      icon: ShieldCheck,
      accent: true,
      onClick: () => onNavigateScreen('shield'),
    },
    {
      id: 'ai',
      label: 'GREEN DRAGON AI',
      meta: vault.privacy.aiEnabled ? 'Ready · Compare & Research' : 'Disabled',
      icon: Sparkles,
      accent: true,
      onClick: () => onNavigateScreen('ai'),
    },
    {
      id: 'productivity',
      label: 'Reading & Notes',
      meta: `${vault.offlinePages.length} offline · ${vault.notes.length} notes`,
      icon: BookOpenCheck,
      onClick: () => onNavigateScreen('productivity'),
    },
    {
      id: 'bookmarks',
      label: 'Bookmarks',
      meta: `${vault.bookmarks.length} saved sites`,
      icon: Bookmark,
      onClick: () => onNavigateScreen('bookmarks'),
    },
    {
      id: 'history',
      label: 'History',
      meta: `${vault.history.length} recent visits`,
      icon: History,
      onClick: () => onNavigateScreen('history'),
    },
    {
      id: 'downloads',
      label: 'Downloads',
      meta:
        activeDownloadCount > 0
          ? `${activeDownloadCount} active`
          : `${vault.downloads.length} files`,
      icon: Download,
      onClick: () => onNavigateScreen('downloads'),
    },
    {
      id: 'theme',
      label: 'Dragon Theme Studio',
      meta: `${animation.dragonQuality.toUpperCase()} live wallpaper`,
      icon: Palette,
      onClick: () => onNavigateScreen('theme-studio'),
    },
    {
      id: 'qr',
      label: 'QR Scanner & Creator',
      meta: 'Scan or generate QR PNG',
      icon: QrCode,
      onClick: onOpenQrTools,
    },
    {
      id: 'private',
      label: 'Private Space',
      meta: `${privateCount} private tab${privateCount === 1 ? '' : 's'}`,
      icon: EyeOff,
      onClick: () => onNavigateScreen('private'),
    },
    {
      id: 'privacy',
      label: 'Privacy & Sync Vault',
      meta: 'AES-256-GCM export/import',
      icon: Lock,
      onClick: () => onNavigateScreen('privacy-settings'),
    },
    {
      id: 'settings',
      label: 'Settings & Engine',
      meta: 'Permissions, Search, Android ZIP',
      icon: Settings,
      onClick: () => onNavigateScreen('settings'),
    },
  ];

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Hero Command Banner */}
        <section className="nx-holo-card relative overflow-hidden rounded-3xl p-5 sm:p-7">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <GreenDragonCrest3D
                size="sm"
                iconStyle={theme.appIconStyle}
                intensity={animation.batterySaver ? 'off' : animation.intensity}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold tracking-tight text-zinc-50 sm:text-3xl">
                    GREEN DRAGON Command Center
                  </h1>
                  <span className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-lime-300">
                    {activeProfile.name}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">
                  Unified hub for tabs, split-screen, offline reading, privacy controls, and live Dragon performance.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onNewPrivateTab}
                className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-black/55 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-emerald-300/45 hover:bg-emerald-500/15"
              >
                <EyeOff className="h-3.5 w-3.5 text-emerald-400" />
                <span>Private Tab</span>
              </button>
              <button
                type="button"
                onClick={onToggleSplitScreen}
                disabled={tabs.length < 2 && !activeTab.url}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all disabled:opacity-40 ${
                  splitScreenActive
                    ? 'nx-glow-btn'
                    : 'border border-emerald-400/30 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" />
                <span>{splitScreenActive ? 'Split-Screen On' : 'Split-Screen'}</span>
              </button>
            </div>
          </div>

          {/* Instant Telemetry Counters (100% real local metrics) */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-emerald-500/20 bg-black/55 p-3.5">
              <p className="text-[11px] text-zinc-400">Shield Blocked</p>
              <p className="mt-1 text-2xl font-bold text-lime-300">
                <AnimatedCounter value={vault.shieldLog.length} />
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-black/55 p-3.5">
              <p className="text-[11px] text-zinc-400">Open Tabs</p>
              <p className="mt-1 text-2xl font-bold text-emerald-300">
                <AnimatedCounter value={tabs.length} />
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-black/55 p-3.5">
              <p className="text-[11px] text-zinc-400">Offline Pages</p>
              <p className="mt-1 text-2xl font-bold text-zinc-100">
                <AnimatedCounter value={vault.offlinePages.length} />
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/20 bg-black/55 p-3.5">
              <p className="text-[11px] text-zinc-400">Vault Storage</p>
              <p className="mt-1 font-mono text-xl font-bold text-zinc-100">
                {formatBytes(storage.totalBytes)}
              </p>
            </div>
          </div>
        </section>

        {/* Instant Control Strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            {
              label: 'Dragon Shield',
              active: vault.shield.enabled,
              icon: ShieldCheck,
              onClick: onToggleShield,
              sub: vault.shield.enabled ? 'Active' : 'Paused',
            },
            {
              label: 'Battery Saver',
              active: animation.batterySaver,
              icon: BatteryCharging,
              onClick: onToggleBatterySaver,
              sub: animation.batterySaver ? 'Low-power motion' : 'Full motion',
            },
            {
              label: 'Data Saver',
              active: vault.shield.dataSaver,
              icon: Wifi,
              onClick: onToggleDataSaver,
              sub: vault.shield.dataSaver ? 'Lazy media on' : 'Standard media',
            },
            {
              label: 'Dragon AI',
              active: vault.privacy.aiEnabled,
              icon: Cpu,
              onClick: onToggleAiEnabled,
              sub: vault.privacy.aiEnabled ? 'Enabled' : 'Turned off',
            },
          ].map((ctrl) => {
            const Icon = ctrl.icon;
            return (
              <button
                key={ctrl.label}
                type="button"
                onClick={ctrl.onClick}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  ctrl.active
                    ? 'border-emerald-400/50 bg-emerald-500/15 shadow-[0_0_20px_-8px_rgba(16,185,129,0.55)]'
                    : 'border-emerald-500/15 bg-black/55 hover:border-emerald-400/30'
                }`}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-zinc-100">{ctrl.label}</p>
                  <p className="truncate text-[11px] text-zinc-400">{ctrl.sub}</p>
                </div>
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    ctrl.active
                      ? 'bg-emerald-500/25 text-lime-300'
                      : 'bg-zinc-900 text-zinc-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </button>
            );
          })}
        </section>

        {/* Primary Launchpad Grid */}
        <section>
          <h2 className="mb-3 font-display text-sm font-bold tracking-wide text-emerald-300/90 uppercase">
            Browser Modules
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {tiles.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={tile.onClick}
                  className="nx-holo-card group flex flex-col justify-between rounded-2xl p-4 text-left transition-all hover:-translate-y-0.5 hover:border-emerald-300/50"
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border ${
                        tile.accent
                          ? 'border-emerald-400/40 bg-emerald-500/18 text-lime-300'
                          : 'border-emerald-500/20 bg-black/60 text-emerald-300'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-4">
                    <p className="text-sm font-semibold text-zinc-100 group-hover:text-lime-200">
                      {tile.label}
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{tile.meta}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Storage & Profile Strip */}
        <section className="nx-holo-card grid grid-cols-1 gap-4 rounded-3xl p-5 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
              <HardDrive className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-100">Local Vault Footprint</p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Offline pages: {formatBytes(storage.offlinePagesBytes)} · Notes:{' '}
                {formatBytes(storage.notesBytes)} · History: {formatBytes(storage.historyBytes)}
              </p>
              <button
                type="button"
                onClick={() => onNavigateScreen('productivity')}
                className="mt-2 text-xs font-medium text-emerald-300 hover:underline"
              >
                Open Storage & Diagnostics
              </button>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-lime-300">
              <Users className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-zinc-100">
                Active Profile: {activeProfile.name}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                {vault.profiles.length} browser profiles configured with isolated local vaults.
              </p>
              <button
                type="button"
                onClick={() => onNavigateScreen('productivity')}
                className="mt-2 text-xs font-medium text-emerald-300 hover:underline"
              >
                Switch or create profile
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
