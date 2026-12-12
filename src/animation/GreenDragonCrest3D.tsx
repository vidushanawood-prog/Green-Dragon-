import { motion } from 'motion/react';
import type { AnimationIntensity, AppIconStyle } from '../types/browser';

interface GreenDragonCrest3DProps {
  intensity: AnimationIntensity;
  iconStyle?: AppIconStyle;
  isPrivate?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function GreenDragonCrest3D({
  intensity,
  iconStyle = 'dragon-eye',
  isPrivate = false,
  size = 'md',
}: GreenDragonCrest3DProps) {
  const dims =
    size === 'lg'
      ? 'h-32 w-32 sm:h-36 sm:w-36'
      : size === 'sm'
        ? 'h-16 w-16'
        : 'h-24 w-24 sm:h-28 sm:w-28';

  const animated = intensity !== 'off';
  const strokePrimary = isPrivate ? '#d4d4d8' : '#4ade80';
  const strokeAccent = isPrivate ? '#a1a1aa' : '#bef264';

  return (
    <motion.div
      animate={animated ? { y: [0, -5, 0] } : undefined}
      transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
      className={`relative flex shrink-0 items-center justify-center ${dims}`}
    >
      {/* Ambient Emerald Rim Glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-1 rounded-full blur-2xl ${
          isPrivate ? 'bg-zinc-400/15' : 'bg-emerald-400/30'
        }`}
      />

      {/* Outer Orbital Energy Ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-full border ${
          animated ? 'nx-orb-spin' : ''
        } ${isPrivate ? 'border-zinc-500/35' : 'border-emerald-400/45'}`}
        style={{
          borderTopColor: strokeAccent,
          borderBottomColor: 'transparent',
          transform: 'rotateX(62deg)',
        }}
      />

      {/* Inner Counter-Rotating Ring */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-2.5 rounded-full border ${
          animated ? 'nx-orb-spin-reverse' : ''
        } ${isPrivate ? 'border-zinc-500/25' : 'border-lime-400/30'}`}
        style={{
          borderLeftColor: strokePrimary,
          borderRightColor: 'transparent',
        }}
      />

      {/* Sculpted Metallic Emerald Dragon Crest SVG */}
      <div className="relative flex h-[78%] w-[78%] items-center justify-center rounded-3xl border border-emerald-400/45 bg-gradient-to-br from-[#0e2d1f] via-[#04110b] to-black shadow-[inset_0_1px_1px_rgba(209,250,229,0.4),0_12px_30px_rgba(0,0,0,0.85),0_0_28px_rgba(16,185,129,0.4)]">
        <svg viewBox="0 0 80 80" className="h-[78%] w-[78%]" aria-hidden="true">
          <defs>
            <linearGradient id="gdChrome" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="48%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#e2e8f0" />
            </linearGradient>
            <linearGradient id="gdEmerald" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#bef264" />
              <stop offset="50%" stopColor="#22c55e" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>

          {iconStyle === 'dragon-eye' && (
            <>
              {/* Armored Dragon Brow Crest */}
              <path
                d="M10 38 C20 18, 60 18, 70 38 C60 60, 20 60, 10 38 Z"
                fill="rgba(4, 24, 16, 0.9)"
                stroke="url(#gdChrome)"
                strokeWidth="2.4"
              />
              {/* Glowing Emerald Iris */}
              <ellipse
                cx="40"
                cy="39"
                rx="16"
                ry="13"
                fill="url(#gdEmerald)"
                opacity="0.92"
              />
              {/* Vertical Slit Dragon Pupil */}
              <path
                d="M40 26 C44 34, 44 44, 40 52 C36 44, 36 34, 40 26 Z"
                fill="#020705"
              />
              {/* Specular Eye Glint */}
              <ellipse cx="32" cy="34" rx="3.2" ry="4.5" fill="#ecfdf5" opacity="0.88" />
              {/* Swept Horn Finials */}
              <path
                d="M15 26 L26 20 L21 31 Z M65 26 L54 20 L59 31 Z"
                fill="url(#gdEmerald)"
              />
            </>
          )}

          {iconStyle === 'emerald-crest' && (
            <>
              {/* Swept Dragon Wings & Horned Shield */}
              <path
                d="M40 8 L64 20 L58 52 L40 72 L22 52 L16 20 Z"
                fill="rgba(3, 20, 13, 0.92)"
                stroke="url(#gdChrome)"
                strokeWidth="2.4"
              />
              <path
                d="M40 16 L54 25 L48 48 L40 60 L32 48 L26 25 Z"
                fill="url(#gdEmerald)"
                opacity="0.9"
              />
              <path
                d="M40 26 L44 40 L40 50 L36 40 Z"
                fill="#020705"
              />
            </>
          )}

          {iconStyle === 'obsidian-fang' && (
            <>
              {/* Twin Crossed Dragon Fangs */}
              <path
                d="M16 18 L36 40 L18 64 L28 40 Z"
                fill="url(#gdChrome)"
              />
              <path
                d="M64 18 L44 40 L62 64 L52 40 Z"
                fill="url(#gdEmerald)"
              />
              <circle cx="40" cy="40" r="7" fill="url(#gdEmerald)" />
              <path d="M40 34 L42.5 40 L40 46 L37.5 40 Z" fill="#020705" />
            </>
          )}
        </svg>
      </div>
    </motion.div>
  );
}
