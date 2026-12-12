export const DRAGON_EYE_WALLPAPER =
  '/assets/aistudio/a0539bdcf414e100d32e5ab3e840579e_1f617974.jpg';

export const DRAGON_CREST_FALLBACK =
  '/src/assets/images/neon_x_emblem_1796994075153.jpg';

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  src: string;
  kind: 'dragon-eye-live' | 'dragon-3d-live' | 'image' | 'amoled';
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'dragon-eye-live',
    name: 'Emerald Dragon Eye (Live)',
    subtitle: 'Signature living dragon eye with parallax, glow, mist & embers',
    src: DRAGON_EYE_WALLPAPER,
    kind: 'dragon-eye-live',
  },
  {
    id: 'living-dragon-3d',
    name: 'Living 3D Emerald Dragon',
    subtitle: 'Real-time 3D animated dragon with wings, tail, breathing & trails',
    src: DRAGON_EYE_WALLPAPER,
    kind: 'dragon-3d-live',
  },
  {
    id: 'cosmic-emerald',
    name: 'Cosmic Emerald Horizon',
    subtitle: 'Planetary emerald rim & deep starfield void',
    src: '/src/assets/images/cosmic_emerald_horizon_1796995915718.jpg',
    kind: 'image',
  },
  {
    id: 'emerald-horizon',
    name: 'Dragon Scale Caustics',
    subtitle: 'Liquid obsidian glass reflections',
    src: '/src/assets/images/emerald_horizon_wallpaper_1796994076774.jpg',
    kind: 'image',
  },
  {
    id: 'obsidian-prism',
    name: 'Obsidian Sanctuary',
    subtitle: 'Refracted crystalline monoliths',
    src: '/src/assets/images/obsidian_prism_wallpaper_1796994077052.jpg',
    kind: 'image',
  },
  {
    id: 'emerald-monolith',
    name: 'Emerald Mist Spire',
    subtitle: 'Architectural mist & anodized glass',
    src: '/src/assets/images/emerald_monolith_wallpaper_1796994077883.jpg',
    kind: 'image',
  },
  {
    id: 'pure-amoled',
    name: 'Pure AMOLED Void',
    subtitle: 'Zero-luminance OLED black for maximum battery life',
    src: '',
    kind: 'amoled',
  },
];
