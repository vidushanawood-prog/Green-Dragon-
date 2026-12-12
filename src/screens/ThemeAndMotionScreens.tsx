import { ArrowLeft, Check, Eye, Globe, ImageUp, Sparkles, Volume2 } from 'lucide-react';
import { WALLPAPER_PRESETS } from '../assets/wallpapers';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import type {
  AccentColorId,
  AnimationIntensity,
  AnimationSettings,
  AppIconStyle,
  DragonQuality,
  InterfaceLayout,
  LanguageCode,
  LoadingStyle,
  SearchBarStyle,
  ThemePresetId,
  ThemeSettings,
} from '../types/browser';

interface ThemeStudioScreenProps {
  theme: ThemeSettings;
  animation: AnimationSettings;
  onUpdateTheme: (next: ThemeSettings) => void;
  onUpdateAnimation: (next: AnimationSettings) => void;
  onBack: () => void;
}

const THEME_PRESETS: Array<{
  id: ThemePresetId;
  name: string;
  desc: string;
  swatch: string;
}> = [
  {
    id: 'amoled-green',
    name: 'Dragon AMOLED Black',
    desc: 'Pure #000000 OLED canvas with glowing emerald scales',
    swatch: 'from-black via-emerald-950 to-emerald-500',
  },
  {
    id: 'deep-emerald',
    name: 'Deep Emerald Glass',
    desc: 'Forest obsidian surfaces with electric lime highlights',
    swatch: 'from-[#030b08] via-emerald-900 to-lime-400',
  },
  {
    id: 'cyber-jade',
    name: 'Cyber Jade',
    desc: 'Architectural jade surfaces with bioluminescent teal',
    swatch: 'from-[#020908] via-teal-950 to-teal-400',
  },
  {
    id: 'silver-obsidian',
    name: 'Silver Obsidian',
    desc: 'Brushed graphite glass with metallic emerald edges',
    swatch: 'from-[#050707] via-zinc-900 to-emerald-400',
  },
];

const ACCENT_OPTIONS: Array<{ id: AccentColorId; label: string; dot: string }> = [
  { id: 'emerald', label: 'Dragon Emerald', dot: 'bg-emerald-500' },
  { id: 'jade', label: 'Imperial Jade', dot: 'bg-teal-400' },
  { id: 'mint', label: 'Electric Mint', dot: 'bg-emerald-300' },
  { id: 'forest-gold', label: 'Forest Gold', dot: 'bg-lime-400' },
  { id: 'silver', label: 'Titanium Silver', dot: 'bg-slate-300' },
];

export function ThemeStudioScreen({
  theme,
  animation,
  onUpdateTheme,
  onUpdateAnimation,
  onBack,
}: ThemeStudioScreenProps) {
  const handleCustomWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateTheme({
        ...theme,
        customWallpaperUrl: String(reader.result || ''),
        wallpaperId: 'custom',
      });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 py-6 pb-24 sm:px-8 lg:pb-12">
      <div className="mx-auto max-w-5xl space-y-7">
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
              GREEN DRAGON Theme Studio
            </h1>
            <p className="text-xs text-zinc-400">
              Customize living dragon wallpaper, search bar style, app emblem, loading animation, audio feedback, and accessibility
            </p>
          </div>
        </div>

        {/* Living Dragon & Home Wallpapers */}
        <section>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Living Dragon & Home Wallpapers
              </h2>
              <p className="text-xs text-zinc-400">
                Choose the signature Living Dragon Eye, real-time 3D Emerald Dragon, or upload your own wallpaper
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/25 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/12">
              <ImageUp className="h-3.5 w-3.5" />
              <span>Custom Image</span>
              <input type="file" accept="image/*" onChange={handleCustomWallpaper} className="hidden" />
            </label>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {WALLPAPER_PRESETS.map((wp) => {
              const active = theme.wallpaperId === wp.id && !theme.customWallpaperUrl;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() =>
                    onUpdateTheme({ ...theme, wallpaperId: wp.id, customWallpaperUrl: '' })
                  }
                  className={`group overflow-hidden rounded-2xl border text-left transition-all ${
                    active ? 'border-emerald-400 ring-2 ring-emerald-400/50' : 'border-emerald-500/15'
                  }`}
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-black">
                    {wp.src ? (
                      <img
                        src={wp.src}
                        alt={wp.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : wp.kind === 'dragon-3d-live' ? (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#02120a] via-emerald-950 to-black text-center">
                        <Sparkles className="h-7 w-7 text-lime-300" />
                        <span className="mt-1.5 text-xs font-semibold text-emerald-200">
                          Real-Time 3D Articulated Dragon
                        </span>
                      </div>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-black text-xs text-zinc-600">
                        Pure AMOLED Black
                      </div>
                    )}
                    {(wp.kind === 'dragon-eye-live' || wp.kind === 'dragon-3d-live') && (
                      <span className="absolute top-2 right-2 rounded-md border border-lime-300/40 bg-black/75 px-2 py-0.5 text-[10px] font-bold text-lime-300">
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="bg-[#07120d] p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-zinc-100">{wp.name}</p>
                      {active && <Check className="h-3.5 w-3.5 text-lime-300" />}
                    </div>
                    <p className="mt-0.5 text-[11px] text-zinc-400">{wp.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Live Dragon Performance & Intensity Controls */}
          <div className="nx-holo-card mt-4 grid grid-cols-1 gap-5 rounded-2xl p-5 sm:grid-cols-2">
            <div>
              <span className="text-xs font-semibold text-zinc-200">Dragon Graphics Quality</span>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(['low', 'medium', 'high'] as DragonQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onUpdateAnimation({ ...animation, dragonQuality: q })}
                    className={`rounded-xl py-2 text-xs font-semibold capitalize transition-colors ${
                      animation.dragonQuality === q
                        ? 'bg-emerald-500 text-black'
                        : 'border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <div className="mt-4">
                <div className="flex items-center justify-between text-xs text-zinc-300">
                  <span>Dragon Animation Intensity</span>
                  <span className="font-mono text-emerald-300">{animation.dragonIntensity}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={animation.dragonIntensity}
                  onChange={(e) =>
                    onUpdateAnimation({ ...animation, dragonIntensity: Number(e.target.value) })
                  }
                  className="mt-2 w-full accent-emerald-500"
                />
              </div>
            </div>

            <div className="divide-y divide-emerald-500/12">
              {[
                {
                  key: 'batterySaver' as const,
                  title: 'Battery Saver Mode',
                  desc: 'Reduces particle density and frame rate for longer mobile battery life.',
                },
                {
                  key: 'pauseWhenInactive' as const,
                  title: 'Pause Animation When Inactive',
                  desc: 'Halts dragon shaders when app tab loses visibility or webpages open.',
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3 py-2.5 first:pt-0">
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">{item.title}</p>
                    <p className="text-[11px] text-zinc-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={animation[item.key]}
                    onClick={() =>
                      onUpdateAnimation({ ...animation, [item.key]: !animation[item.key] })
                    }
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      animation[item.key] ? 'bg-emerald-500' : 'bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`block h-4 w-4 rounded-full bg-black transition-transform ${
                        animation[item.key] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Color Presets */}
        <section>
          <h2 className="font-display text-base font-semibold text-zinc-100">Color Architecture</h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {THEME_PRESETS.map((preset) => {
              const active = theme.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onUpdateTheme({ ...theme, preset: preset.id })}
                  className={`nx-glass flex flex-col rounded-2xl p-4 text-left transition-all ${
                    active ? 'ring-2 ring-emerald-400' : 'hover:border-emerald-400/35'
                  }`}
                >
                  <div className={`h-14 w-full rounded-xl bg-gradient-to-br ${preset.swatch}`} />
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-100">{preset.name}</span>
                    {active && <Check className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{preset.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Accent Color Selector */}
          <div className="nx-glass mt-4 rounded-2xl p-4">
            <span className="text-xs font-semibold text-zinc-200">Accent Highlight Color</span>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {ACCENT_OPTIONS.map((opt) => {
                const active = (theme.accentColor || 'emerald') === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateTheme({ ...theme, accentColor: opt.id })}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : 'border-emerald-500/15 bg-black/40 text-zinc-300 hover:border-emerald-400/40'
                    }`}
                  >
                    <span className={`h-3 w-3 rounded-full ${opt.dot}`} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Homepage Widgets & Multi-Language Selector */}
        <section className="nx-glass grid grid-cols-1 gap-5 rounded-2xl p-5 sm:grid-cols-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-zinc-100">
              Homepage Customization
            </h2>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Choose which widgets appear over the Living Dragon homepage.
            </p>
            <div className="mt-3 divide-y divide-emerald-500/10">
              {[
                {
                  key: 'showClockWidget' as const,
                  title: 'Clock & Date Strip',
                  desc: 'Minimal localized time, date, and quick Search jump.',
                },
                {
                  key: 'showRecentSites' as const,
                  title: 'Recently Visited Sites',
                  desc: 'Shows your latest visited websites for one-tap return.',
                },
                {
                  key: 'showHomeWidgets' as const,
                  title: 'Shield & AI Cards',
                  desc: 'Inline GREEN DRAGON Shield status and AI prompt card.',
                },
              ].map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">{item.title}</p>
                    <p className="text-[11px] text-zinc-400">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={theme[item.key]}
                    onClick={() => onUpdateTheme({ ...theme, [item.key]: !theme[item.key] })}
                    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                      theme[item.key] ? 'bg-emerald-500' : 'bg-zinc-700'
                    }`}
                  >
                    <span
                      className={`block h-4 w-4 rounded-full bg-black transition-transform ${
                        theme[item.key] ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-emerald-400" />
              <h2 className="font-display text-sm font-semibold text-zinc-100">
                Interface Language
              </h2>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              Global multi-language pack for homepage, search, and localized clock/date.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {SUPPORTED_LANGUAGES.map((lang) => {
                const active = (theme.language || 'en') === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() =>
                      onUpdateTheme({ ...theme, language: lang.code as LanguageCode })
                    }
                    className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                        : 'border-emerald-500/15 bg-black/40 text-zinc-300 hover:border-emerald-400/40'
                    }`}
                  >
                    <span className="font-medium">{lang.nativeLabel}</span>
                    <span className="font-mono text-[10px] uppercase text-zinc-400">
                      {lang.code}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Interface Styles (Search Bar, Layout, App Icon, Loading Bar) */}
        <section className="nx-glass grid grid-cols-1 gap-5 rounded-2xl p-5 sm:grid-cols-2">
          <div>
            <span className="text-xs font-semibold text-zinc-200">Search Bar Style</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'holographic-pill', label: 'Holo Pill' },
                  { id: 'cyber-blade', label: 'Cyber Blade' },
                  { id: 'minimal-obsidian', label: 'Minimal' },
                ] as Array<{ id: SearchBarStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTheme({ ...theme, searchBarStyle: opt.id })}
                  className={`rounded-xl px-2 py-2 text-xs font-medium ${
                    theme.searchBarStyle === opt.id
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-500/20 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-zinc-200">App Emblem Style</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dragon-eye', label: 'Dragon Eye' },
                  { id: 'emerald-crest', label: 'Emerald Crest' },
                  { id: 'obsidian-fang', label: 'Obsidian Fang' },
                ] as Array<{ id: AppIconStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTheme({ ...theme, appIconStyle: opt.id })}
                  className={`rounded-xl px-2 py-2 text-xs font-medium ${
                    theme.appIconStyle === opt.id
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-500/20 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-zinc-200">Loading Indicator Style</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'dragon-pulse', label: 'Dragon Pulse' },
                  { id: 'emerald-beam', label: 'Emerald Beam' },
                  { id: 'minimal-line', label: 'Minimal Line' },
                ] as Array<{ id: LoadingStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTheme({ ...theme, loadingStyle: opt.id })}
                  className={`rounded-xl px-2 py-2 text-xs font-medium ${
                    theme.loadingStyle === opt.id
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-500/20 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-zinc-200">Interface Layout Density</span>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'compact', label: 'Compact' },
                  { id: 'command-focus', label: 'Command' },
                ] as Array<{ id: InterfaceLayout; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateTheme({ ...theme, interfaceLayout: opt.id })}
                  className={`rounded-xl px-2 py-2 text-xs font-medium ${
                    theme.interfaceLayout === opt.id
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-500/20 text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Accessibility, Audio & Reader Typography */}
        <section className="nx-glass rounded-2xl p-5">
          <h2 className="font-display text-base font-semibold text-zinc-100">
            Accessibility, Audio & Reader Typography
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs text-zinc-300">
                <span>Reader Text Size</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {Math.round(theme.fontSizeScale * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.85}
                max={1.25}
                step={0.05}
                value={theme.fontSizeScale}
                onChange={(e) =>
                  onUpdateTheme({ ...theme, fontSizeScale: Number(e.target.value) })
                }
                className="mt-2.5 w-full accent-emerald-500"
              />

              <div className="mt-4">
                <span className="text-xs text-zinc-300">Reading Mode Font Family</span>
                <div className="mt-2 flex gap-2">
                  {(['sans', 'serif', 'mono'] as const).map((font) => (
                    <button
                      key={font}
                      type="button"
                      onClick={() => onUpdateTheme({ ...theme, readerFont: font })}
                      className={`flex-1 rounded-xl px-3 py-2 text-xs font-medium capitalize transition-colors ${
                        theme.readerFont === font
                          ? 'bg-emerald-500 text-black'
                          : 'border border-emerald-500/20 text-zinc-300 hover:bg-emerald-500/10'
                      }`}
                    >
                      {font}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="divide-y divide-emerald-500/12">
              <div className="flex items-center justify-between gap-3 pb-3">
                <div className="flex items-center gap-2.5">
                  <Eye className="h-4 w-4 text-emerald-400" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">High-Contrast Accessibility</p>
                    <p className="text-[11px] text-zinc-400">
                      Strengthens borders, focus outlines, and text legibility.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme.highContrast}
                  onClick={() => onUpdateTheme({ ...theme, highContrast: !theme.highContrast })}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    theme.highContrast ? 'bg-emerald-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-black transition-transform ${
                      theme.highContrast ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3">
                <div className="flex items-center gap-2.5">
                  <Volume2 className="h-4 w-4 text-lime-400" />
                  <div>
                    <p className="text-xs font-semibold text-zinc-100">Subtle UI Sound Effects</p>
                    <p className="text-[11px] text-zinc-400">
                      Optional soft emerald harmonic chime on navigation and shield toggles.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={theme.soundEffects}
                  onClick={() => onUpdateTheme({ ...theme, soundEffects: !theme.soundEffects })}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    theme.soundEffects ? 'bg-emerald-500' : 'bg-zinc-700'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-black transition-transform ${
                      theme.soundEffects ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

interface AnimationSettingsScreenProps {
  animation: AnimationSettings;
  onUpdateAnimation: (next: AnimationSettings) => void;
  onBack: () => void;
}

const INTENSITIES: Array<{ id: AnimationIntensity; label: string; desc: string }> = [
  { id: 'off', label: 'Off', desc: 'Instant transitions, zero particles, lowest battery use' },
  { id: 'subtle', label: 'Subtle', desc: 'Gentle fades and low-density emerald ambience' },
  { id: 'balanced', label: 'Balanced', desc: 'Smooth 60fps liquid transitions and 3D hover depth' },
  { id: 'extreme', label: 'Extreme', desc: 'Full emerald particle links and 3D deck choreography' },
];

export function AnimationSettingsScreen({
  animation,
  onUpdateAnimation,
  onBack,
}: AnimationSettingsScreenProps) {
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
              Dragon Motion & Performance
            </h1>
            <p className="text-xs text-zinc-400">
              GPU-composited motion controls · Live Dragon effects always pause over active websites
            </p>
          </div>
        </div>

        <section className="mt-6">
          <h2 className="font-display text-base font-semibold text-zinc-100">
            Animation Intensity
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {INTENSITIES.map((opt) => {
              const active = animation.intensity === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateAnimation({ ...animation, intensity: opt.id })}
                  className={`nx-glass rounded-2xl p-4 text-left transition-all ${
                    active ? 'ring-2 ring-emerald-400' : 'hover:border-emerald-400/35'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-zinc-100">{opt.label}</span>
                    {active && <Check className="h-4 w-4 text-emerald-400" />}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="nx-glass mt-6 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-zinc-100">Living Dragon Quality Preset</p>
              <p className="text-xs text-zinc-400">
                Adjust resolution, ember count, and 3D detail for Android battery balance.
              </p>
            </div>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as DragonQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onUpdateAnimation({ ...animation, dragonQuality: q })}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold capitalize ${
                    animation.dragonQuality === q
                      ? 'bg-emerald-500 text-black'
                      : 'border border-emerald-500/20 text-zinc-300'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4">
            <div className="flex items-center justify-between text-xs text-zinc-300">
              <span>Dragon Animation Intensity</span>
              <span className="font-mono text-emerald-300">{animation.dragonIntensity}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={animation.dragonIntensity}
              onChange={(e) =>
                onUpdateAnimation({ ...animation, dragonIntensity: Number(e.target.value) })
              }
              className="mt-2 w-full accent-emerald-500"
            />
          </div>
        </section>

        <section className="nx-glass mt-6 divide-y divide-emerald-500/10 rounded-2xl px-5">
          {[
            {
              key: 'batterySaver' as const,
              title: 'Battery-Saving Mode',
              desc: 'Lowers dragon animation frame rate and dims continuous glow effects.',
            },
            {
              key: 'pauseWhenInactive' as const,
              title: 'Pause Animation When Inactive',
              desc: 'Automatically suspends dragon canvas and WebGL loops when hidden.',
            },
            {
              key: 'particleBackground' as const,
              title: 'Dynamic Emerald Particle Field',
              desc: 'Ambient emerald embers on Dashboard and tool screens (auto-paused on webpages).',
            },
            {
              key: 'tab3DTransitions' as const,
              title: '3D Perspective Tab Deck',
              desc: 'Tilted spatial card transitions inside the 3D Tab Manager.',
            },
            {
              key: 'respectReducedMotion' as const,
              title: 'Respect System Reduced Motion',
              desc: 'Automatically disable continuous animations when OS reduced-motion is enabled.',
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
                aria-checked={animation[row.key]}
                onClick={() =>
                  onUpdateAnimation({ ...animation, [row.key]: !animation[row.key] })
                }
                className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${
                  animation[row.key] ? 'bg-emerald-500' : 'bg-zinc-700'
                }`}
              >
                <span
                  className={`block h-5 w-5 rounded-full bg-black transition-transform ${
                    animation[row.key] ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
