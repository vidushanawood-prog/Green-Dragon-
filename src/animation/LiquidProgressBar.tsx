import type { LoadingStyle } from '../types/browser';

interface LiquidProgressBarProps {
  loading: boolean;
  isPrivate?: boolean;
  styleMode?: LoadingStyle;
}

export function LiquidProgressBar({
  loading,
  isPrivate = false,
  styleMode = 'dragon-pulse',
}: LiquidProgressBarProps) {
  if (!loading) return null;

  const heightClass =
    styleMode === 'minimal-line'
      ? 'h-[2px]'
      : styleMode === 'emerald-beam'
        ? 'h-[3px]'
        : 'h-[3.5px]';

  const barGradient = isPrivate
    ? 'bg-gradient-to-r from-transparent via-zinc-200 to-emerald-300'
    : styleMode === 'minimal-line'
      ? 'bg-emerald-400'
      : styleMode === 'emerald-beam'
        ? 'bg-gradient-to-r from-transparent via-emerald-400 to-teal-300 shadow-[0_0_12px_rgba(16,185,129,0.8)]'
        : 'bg-gradient-to-r from-transparent via-emerald-400 via-60% to-lime-300 shadow-[0_0_16px_rgba(132,204,22,0.85)]';

  return (
    <div
      role="progressbar"
      aria-label="Loading webpage"
      className={`relative w-full overflow-hidden bg-emerald-950/75 ${heightClass}`}
    >
      <div className={`nx-loading-beam h-full w-2/5 rounded-full ${barGradient}`} />
    </div>
  );
}
