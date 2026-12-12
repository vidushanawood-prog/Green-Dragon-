interface AiCoreOrb3DProps {
  size?: 'sm' | 'md' | 'lg';
  thinking?: boolean;
  disabled?: boolean;
}

export function AiCoreOrb3D({
  size = 'md',
  thinking = false,
  disabled = false,
}: AiCoreOrb3DProps) {
  const dimClass =
    size === 'sm' ? 'h-10 w-10' : size === 'lg' ? 'h-24 w-24' : 'h-14 w-14';
  const coreClass =
    size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-14 w-14' : 'h-9 w-9';

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${dimClass}`}
      aria-hidden="true"
    >
      {/* Ambient emerald energy halo */}
      <div
        className={`absolute inset-0 rounded-full blur-md transition-opacity duration-300 ${
          disabled
            ? 'bg-zinc-600/10 opacity-30'
            : thinking
              ? 'bg-lime-400/45 opacity-100'
              : 'bg-emerald-400/30 opacity-85'
        }`}
      />

      {/* Outer tilted gyroscopic dragon ring */}
      <div
        className={`absolute inset-0 rounded-full border ${
          disabled ? 'border-zinc-700/60' : 'border-emerald-400/60 nx-orb-spin'
        }`}
        style={{
          borderTopColor: disabled ? undefined : '#bef264',
          borderRightColor: disabled ? undefined : 'rgba(16,185,129,0.2)',
          animationDuration: thinking ? '2.4s' : '8s',
        }}
      />

      {/* Inner counter-rotating orbital ring */}
      <div
        className={`absolute inset-1.5 rounded-full border ${
          disabled ? 'border-zinc-700/40' : 'border-lime-400/40 nx-orb-spin-reverse'
        }`}
        style={{
          borderBottomColor: disabled ? undefined : '#34d399',
          borderLeftColor: disabled ? undefined : 'transparent',
          animationDuration: thinking ? '1.8s' : '5.5s',
        }}
      />

      {/* 3D Emerald Dragon Eye AI Core */}
      <div
        className={`relative flex items-center justify-center rounded-full border shadow-inner transition-all duration-300 ${coreClass} ${
          disabled
            ? 'border-zinc-700 bg-zinc-900'
            : 'border-emerald-200/60 bg-[radial-gradient(circle_at_32%_28%,#d9f99d_0%,#22c55e_38%,#064e3b_76%,#020806_100%)] shadow-[0_0_22px_rgba(74,222,128,0.65)]'
        }`}
      >
        {/* Vertical Slit Dragon Pupil inside the AI Core */}
        {!disabled && (
          <span
            className={`block rounded-full bg-[#020806] transition-all duration-300 ${
              thinking ? 'h-[72%] w-[16%]' : 'h-[68%] w-[22%]'
            }`}
          />
        )}
        {/* Top-left specular highlight */}
        <span className="pointer-events-none absolute left-[22%] top-[18%] h-[22%] w-[22%] rounded-full bg-white/80 blur-[0.6px]" />
      </div>
    </div>
  );
}
