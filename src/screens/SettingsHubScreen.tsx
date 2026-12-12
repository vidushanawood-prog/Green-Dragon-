import {
  BookOpenCheck,
  ChevronRight,
  Compass,
  Info,
  Lock,
  Palette,
  Search,
  Shield,
  Sliders,
  Sparkles,
} from 'lucide-react';
import type { ScreenId } from '../types/browser';

interface SettingsHubScreenProps {
  activeEngineName: string;
  themePresetLabel: string;
  animationIntensity: string;
  shieldEnabled: boolean;
  activeProfileName?: string;
  languageLabel?: string;
  onNavigateScreen: (screen: ScreenId) => void;
}

export function SettingsHubScreen({
  activeEngineName,
  themePresetLabel,
  animationIntensity,
  shieldEnabled,
  activeProfileName = 'Personal',
  languageLabel = 'English',
  onNavigateScreen,
}: SettingsHubScreenProps) {
  const sections: Array<{
    id: ScreenId;
    title: string;
    subtitle: string;
    meta: string;
    icon: typeof Search;
  }> = [
    {
      id: 'command-center',
      title: 'GREEN DRAGON Command Center',
      subtitle: 'Quick toggles for Shield, Battery Saver, Data Saver, Split-Screen, and Storage',
      meta: 'Dashboard',
      icon: Compass,
    },
    {
      id: 'theme-studio',
      title: 'GREEN DRAGON Theme Studio & Language',
      subtitle: `Living Dragon wallpaper, accent colors, homepage widgets, accessibility & ${languageLabel}`,
      meta: `${themePresetLabel} · ${languageLabel}`,
      icon: Palette,
    },
    {
      id: 'animation-settings',
      title: 'Dragon Motion & Performance',
      subtitle: 'Dragon quality, intensity, battery saver, pause when inactive, and 3D tabs',
      meta: animationIntensity,
      icon: Sparkles,
    },
    {
      id: 'productivity',
      title: 'Reading List, Notes, Profiles & Diagnostics',
      subtitle: 'Offline saved pages, personal notes, isolated profiles, and storage meter',
      meta: activeProfileName,
      icon: BookOpenCheck,
    },
    {
      id: 'search-engines',
      title: 'Search Engine Manager',
      subtitle: 'Default search provider and custom %s query engines',
      meta: activeEngineName,
      icon: Search,
    },
    {
      id: 'permissions',
      title: 'Website Permissions',
      subtitle: 'Per-site camera, microphone, location, pop-ups, and cookies',
      meta: 'Per-domain',
      icon: Lock,
    },
    {
      id: 'privacy-settings',
      title: 'Privacy, Encrypted Sync & Vault',
      subtitle: 'Cookie rules, AES-256-GCM .gdvault sync export, backup, and VPN/Autofill notes',
      meta: shieldEnabled ? 'Shield On' : 'Shield Paused',
      icon: Sliders,
    },
    {
      id: 'shield',
      title: 'GREEN DRAGON Shield Dashboard',
      subtitle: 'Real ad & tracker statistics, suspicious URL check, custom rules, and allowlist',
      meta: 'Live stats',
      icon: Shield,
    },
    {
      id: 'about',
      title: 'About GREEN DRAGON & Android Studio Export',
      subtitle: 'Native Kotlin/Jetpack Compose source explorer and downloadable Gradle ZIP',
      meta: 'com.greendragon.browser',
      icon: Info,
    },
  ];

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-4xl">
        <h1 className="font-display text-2xl font-bold text-zinc-50 sm:text-3xl">
          Browser Settings
        </h1>
        <p className="mt-1 text-xs text-zinc-400">
          Customize every aspect of GREEN DRAGON — Ultimate Android Edition
        </p>

        <div className="nx-holo-card mt-6 divide-y divide-emerald-500/12 overflow-hidden rounded-3xl">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => onNavigateScreen(sec.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-emerald-500/10"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-emerald-400/25 bg-emerald-500/12 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.16)]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-zinc-100">{sec.title}</p>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">{sec.subtitle}</p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="hidden font-mono text-xs capitalize text-emerald-300 sm:inline">
                    {sec.meta}
                  </span>
                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
