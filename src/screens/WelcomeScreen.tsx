import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Globe, Shield, Sparkles } from 'lucide-react';
import { GreenDragonCrest3D } from '../animation/GreenDragonCrest3D';
import { LiveDragonBackdrop } from '../animation/LiveDragonBackdrop';
import type { AnimationSettings, ThemeSettings } from '../types/browser';

interface WelcomeScreenProps {
  theme: ThemeSettings;
  animation: AnimationSettings;
  onComplete: () => void;
}

const STEPS = [
  {
    title: 'Awaken the Living Web',
    subtitle: 'GREEN DRAGON — Ultimate Android Browser',
    description:
      'A next-generation emerald browser featuring a living animated dragon atmosphere, smooth split-screen browsing, 3D tab orchestration, and a dedicated Command Center.',
    icon: Globe,
  },
  {
    title: 'GREEN DRAGON Shield',
    subtitle: 'Real Request & Tracker Protection',
    description:
      'Built-in ad and tracker filtering inspects live webpages as they load, flags suspicious HTTP or phishing URLs, and tracks real blocked domains with per-site controls.',
    icon: Shield,
  },
  {
    title: 'GREEN DRAGON AI & Offline Vault',
    subtitle: 'Compare Tabs, Research & Save Offline',
    description:
      'Summarize articles, compare open tabs, save offline pages and notes, encrypt sync bundles with AES-256-GCM, or export the native Android Studio Kotlin project.',
    icon: Sparkles,
  },
];

export function WelcomeScreen({ theme, animation, onComplete }: WelcomeScreenProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const current = STEPS[stepIndex];
  const Icon = current.icon;

  return (
    <div className="relative z-10 flex min-h-full w-full flex-col items-center justify-center overflow-hidden px-6 py-10">
      <LiveDragonBackdrop theme={theme} animation={animation} />

      <div className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center text-center">
        <GreenDragonCrest3D
          size="lg"
          iconStyle={theme.appIconStyle}
          intensity={animation.intensity}
        />

        <div className="mt-5 w-full rounded-3xl border border-emerald-400/25 bg-black/65 p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
          <AnimatePresence mode="wait">
            <motion.div
              key={stepIndex}
              initial={animation.intensity === 'off' ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={animation.intensity === 'off' ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="space-y-3"
            >
              <div className="inline-flex items-center gap-2 text-xs font-medium text-lime-300">
                <Icon className="h-4 w-4 text-emerald-400" />
                <span>{current.subtitle}</span>
              </div>
              <h1
                className="font-display text-3xl font-extrabold tracking-tight text-zinc-50 sm:text-4xl"
                style={{ textWrap: 'balance' }}
              >
                {current.title}
              </h1>
              <p className="mx-auto max-w-md text-sm leading-relaxed text-zinc-300 sm:text-base">
                {current.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Step Indicator Controls */}
          <div className="mt-6 flex items-center justify-center gap-2">
            {STEPS.map((s, idx) => (
              <button
                key={s.title}
                type="button"
                onClick={() => setStepIndex(idx)}
                aria-label={`Step ${idx + 1}: ${s.title}`}
                className={`h-2 rounded-full transition-all ${
                  idx === stepIndex
                    ? 'w-9 bg-gradient-to-r from-emerald-400 to-lime-400 shadow-[0_0_12px_rgba(74,222,128,0.7)]'
                    : 'w-2 bg-zinc-700 hover:bg-zinc-500'
                }`}
              />
            ))}
          </div>

          <div className="mt-6 flex w-full items-center gap-3">
            {stepIndex < STEPS.length - 1 ? (
              <>
                <button
                  type="button"
                  onClick={onComplete}
                  className="flex-1 rounded-2xl border border-emerald-400/25 bg-black/50 px-5 py-3 text-sm font-medium text-zinc-200 transition-colors hover:bg-emerald-500/15"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={() => setStepIndex((i) => i + 1)}
                  className="nx-glow-btn flex flex-[2] items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onComplete}
                className="nx-glow-btn flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold"
              >
                <span>Launch GREEN DRAGON</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
