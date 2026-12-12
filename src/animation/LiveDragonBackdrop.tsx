import { useEffect, useRef, useState } from 'react';
import { DRAGON_EYE_WALLPAPER, WALLPAPER_PRESETS } from '../assets/wallpapers';
import type { AnimationSettings, ThemeSettings } from '../types/browser';
import { LivingDragon3D } from './LivingDragon3D';

interface LiveDragonBackdropProps {
  theme: ThemeSettings;
  animation: AnimationSettings;
  isPrivate?: boolean;
  paused?: boolean;
}

interface EmberParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  hue: number;
}

interface MistBlob {
  x: number;
  y: number;
  radius: number;
  speed: number;
  alpha: number;
  phase: number;
}

interface EnergyTrail {
  x: number;
  y: number;
  angle: number;
  speed: number;
  length: number;
  alpha: number;
  phase: number;
}

export function LiveDragonBackdrop({
  theme,
  animation,
  isPrivate = false,
  paused = false,
}: LiveDragonBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLDivElement | null>(null);
  const [imgError, setImgError] = useState(false);

  const selectedPreset = WALLPAPER_PRESETS.find((w) => w.id === theme.wallpaperId);
  const isCustom = Boolean(theme.customWallpaperUrl);
  const isDragon3D = !isCustom && !isPrivate && theme.wallpaperId === 'living-dragon-3d';
  const isDragonEyeLive =
    !isCustom &&
    !isPrivate &&
    (theme.wallpaperId === 'dragon-eye-live' || !selectedPreset);
  const imageSrc = isCustom
    ? theme.customWallpaperUrl
    : selectedPreset?.src ?? DRAGON_EYE_WALLPAPER;

  const prefersReduced =
    animation.respectReducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const motionDisabled =
    paused ||
    isPrivate ||
    animation.intensity === 'off' ||
    prefersReduced ||
    animation.dragonIntensity <= 0;

  const effectiveQuality = animation.batterySaver ? 'low' : animation.dragonQuality;
  const intensityRatio = Math.max(0.15, Math.min(1, animation.dragonIntensity / 100));

  useEffect(() => {
    setImgError(false);
  }, [imageSrc]);

  // Real-time Dragon Eye glow, subtle eye-glint parallax, mist, floating emerald embers & energy trails
  useEffect(() => {
    if (!isDragonEyeLive || motionDisabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isDocHidden = document.hidden;

    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };

    const emberCount =
      effectiveQuality === 'high' ? 46 : effectiveQuality === 'medium' ? 28 : 14;
    const mistCount = effectiveQuality === 'high' ? 6 : effectiveQuality === 'medium' ? 4 : 2;
    const trailCount = effectiveQuality === 'high' ? 4 : effectiveQuality === 'medium' ? 2 : 0;

    const spawnEmber = (randomY = false): EmberParticle => ({
      x: Math.random() * Math.max(width, 320),
      y: randomY ? Math.random() * Math.max(height, 480) : Math.max(height, 480) + 12,
      vx: (Math.random() - 0.5) * 0.45,
      vy: -(0.28 + Math.random() * 0.72) * (0.6 + intensityRatio * 0.6),
      size: 1.1 + Math.random() * 2.4,
      alpha: 0.25 + Math.random() * 0.65,
      life: 0,
      maxLife: 180 + Math.random() * 240,
      hue: Math.random() > 0.35 ? 152 : 95,
    });

    let embers: EmberParticle[] = [];
    let mists: MistBlob[] = [];
    let trails: EnergyTrail[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, effectiveQuality === 'high' ? 1.75 : 1.25);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      embers = Array.from({ length: emberCount }, () => spawnEmber(true));
      mists = Array.from({ length: mistCount }, (_, i) => ({
        x: (width / Math.max(1, mistCount)) * i + Math.random() * 120,
        y: height * (0.58 + Math.random() * 0.38),
        radius: Math.max(width, height) * (0.26 + Math.random() * 0.2),
        speed: (0.14 + Math.random() * 0.22) * (i % 2 === 0 ? 1 : -1),
        alpha: (0.045 + Math.random() * 0.05) * intensityRatio,
        phase: Math.random() * Math.PI * 2,
      }));
      trails = Array.from({ length: trailCount }, (_, i) => ({
        x: Math.random() * width,
        y: height * (0.25 + i * 0.18),
        angle: -0.25 + Math.random() * 0.5,
        speed: 0.6 + Math.random() * 0.8,
        length: 65 + Math.random() * 75,
        alpha: 0.16 + Math.random() * 0.16,
        phase: Math.random() * Math.PI * 2,
      }));
    };

    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      pointerTarget.x = Math.max(-1, Math.min(1, nx));
      pointerTarget.y = Math.max(-1, Math.min(1, ny));
    };

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
        pointerTarget.x = Math.max(-1, Math.min(1, e.gamma / 32));
        pointerTarget.y = Math.max(-1, Math.min(1, (e.beta - 45) / 32));
      }
    };

    const onVisibility = () => {
      isDocHidden = document.hidden;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    let lastTime = 0;
    const minFrameMs = animation.batterySaver ? 42 : effectiveQuality === 'low' ? 33 : 16;

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (animation.pauseWhenInactive && isDocHidden) return;
      if (now - lastTime < minFrameMs) return;
      lastTime = now;

      const t = now * 0.001;
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * 0.06;
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * 0.06;

      // Apply subtle 3D parallax + natural breathing transform to the uploaded dragon-eye layer
      if (layerRef.current) {
        const px = -pointerCurrent.x * 11 * intensityRatio;
        const py = -pointerCurrent.y * 8 * intensityRatio;
        const breathe = 1.035 + Math.sin(t * 0.75) * 0.014 * intensityRatio;
        layerRef.current.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, 0) scale(${breathe.toFixed(4)})`;
      }

      ctx.clearRect(0, 0, width, height);

      // Anchor coordinates aligned to the uploaded dragon eye focal point
      const isPortrait = height >= width;
      const eyeX = width * (isPortrait ? 0.455 : 0.472) - pointerCurrent.x * 9 * intensityRatio;
      const eyeY = height * (isPortrait ? 0.255 : 0.285) - pointerCurrent.y * 7 * intensityRatio;
      const eyePulse = 0.5 + 0.5 * Math.sin(t * 1.45);
      const glowScale = Math.min(width, height) * (isPortrait ? 0.34 : 0.28);

      // 1. Subtle animated emerald eye aura & light reflection
      const eyeAura = ctx.createRadialGradient(eyeX, eyeY, 4, eyeX, eyeY, glowScale);
      eyeAura.addColorStop(0, `rgba(110, 255, 168, ${(0.22 + eyePulse * 0.14) * intensityRatio})`);
      eyeAura.addColorStop(0.32, `rgba(16, 185, 129, ${(0.12 + eyePulse * 0.08) * intensityRatio})`);
      eyeAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = eyeAura;
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, glowScale, 0, Math.PI * 2);
      ctx.fill();

      // Micro eye-glint reflection shifting gently with gaze parallax
      const glintX = eyeX - glowScale * 0.07 + pointerCurrent.x * 5 * intensityRatio;
      const glintY = eyeY - glowScale * 0.05 + pointerCurrent.y * 4 * intensityRatio;
      const glintGrad = ctx.createRadialGradient(glintX, glintY, 1, glintX, glintY, glowScale * 0.14);
      glintGrad.addColorStop(0, `rgba(220, 252, 231, ${(0.24 + eyePulse * 0.16) * intensityRatio})`);
      glintGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      ctx.fillStyle = glintGrad;
      ctx.beginPath();
      ctx.arc(glintX, glintY, glowScale * 0.14, 0, Math.PI * 2);
      ctx.fill();

      // 2. Animated green light reflection sweep along dragon scales
      const sweepX = width * (0.5 + Math.sin(t * 0.32) * 0.32);
      const sweepY = height * (0.48 + Math.cos(t * 0.27) * 0.14);
      const scaleLight = ctx.createRadialGradient(
        sweepX,
        sweepY,
        10,
        sweepX,
        sweepY,
        Math.max(width, height) * 0.36
      );
      scaleLight.addColorStop(0, `rgba(52, 211, 153, ${0.075 * intensityRatio})`);
      scaleLight.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = scaleLight;
      ctx.fillRect(0, 0, width, height);

      // 3. Atmospheric dark-green drifting mist
      ctx.globalCompositeOperation = 'source-over';
      for (const m of mists) {
        m.x += m.speed * (0.6 + intensityRatio * 0.5);
        if (m.x > width + m.radius) m.x = -m.radius;
        if (m.x < -m.radius) m.x = width + m.radius;
        const my = m.y + Math.sin(t * 0.45 + m.phase) * 18;
        const mg = ctx.createRadialGradient(m.x, my, m.radius * 0.1, m.x, my, m.radius);
        mg.addColorStop(0, `rgba(6, 78, 59, ${m.alpha * 1.4})`);
        mg.addColorStop(0.55, `rgba(4, 47, 36, ${m.alpha * 0.7})`);
        mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(m.x, my, m.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Subtle glowing emerald energy trails
      ctx.globalCompositeOperation = 'screen';
      for (const tr of trails) {
        tr.x += Math.cos(tr.angle) * tr.speed;
        tr.y += Math.sin(tr.angle) * tr.speed + Math.sin(t * 1.1 + tr.phase) * 0.35;
        if (tr.x > width + tr.length) {
          tr.x = -tr.length;
          tr.y = height * (0.2 + Math.random() * 0.65);
        }
        const tx = tr.x - Math.cos(tr.angle) * tr.length;
        const ty = tr.y - Math.sin(tr.angle) * tr.length;
        const tg = ctx.createLinearGradient(tx, ty, tr.x, tr.y);
        tg.addColorStop(0, 'rgba(16, 185, 129, 0)');
        tg.addColorStop(0.65, `rgba(52, 211, 153, ${tr.alpha * 0.55 * intensityRatio})`);
        tg.addColorStop(1, `rgba(190, 242, 100, ${tr.alpha * intensityRatio})`);
        ctx.strokeStyle = tg;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tr.x, tr.y);
        ctx.stroke();
      }

      // 5. Floating emerald embers / particles
      if (animation.particleBackground) {
        for (let i = 0; i < embers.length; i += 1) {
          const p = embers[i];
          p.x += p.vx + Math.sin(t * 0.9 + p.life * 0.03) * 0.25;
          p.y += p.vy;
          p.life += 1;
          if (p.y < -16 || p.life > p.maxLife || p.x < -20 || p.x > width + 20) {
            embers[i] = spawnEmber(false);
            continue;
          }
          const fadeIn = Math.min(1, p.life / 35);
          const fadeOut = Math.min(1, (p.maxLife - p.life) / 45);
          const a = p.alpha * fadeIn * fadeOut * intensityRatio;

          ctx.fillStyle =
            p.hue === 95
              ? `rgba(163, 230, 53, ${a})`
              : `rgba(52, 211, 153, ${a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('deviceorientation', onOrientation);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    isDragonEyeLive,
    motionDisabled,
    effectiveQuality,
    intensityRatio,
    animation.batterySaver,
    animation.pauseWhenInactive,
    animation.particleBackground,
  ]);

  if (isPrivate) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#070a09] via-black to-black lg:left-[76px]"
      />
    );
  }

  if (isDragon3D) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black lg:left-[76px]"
      >
        <LivingDragon3D
          quality={effectiveQuality}
          intensity={animation.dragonIntensity}
          paused={motionDisabled}
          batterySaver={animation.batterySaver}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/82" />
      </div>
    );
  }

  if (theme.wallpaperId === 'pure-amoled' && !isCustom) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-black lg:left-[76px]"
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-black lg:left-[76px]"
    >
      {/* Signature Uploaded Dragon Eye Image OR Selected/Custom Wallpaper — never stretched */}
      {imageSrc && !imgError && (
        <div
          ref={layerRef}
          className={`absolute -inset-4 will-change-transform ${
            isDragonEyeLive && !motionDisabled ? '' : ''
          }`}
        >
          <img
            src={imageSrc}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover ${
              isDragonEyeLive
                ? 'object-[46%_26%] opacity-85'
                : 'object-center opacity-55'
            }`}
          />
        </div>
      )}

      {/* Living Dragon Eye Glow, Reflections, Mist & Embers Canvas */}
      {isDragonEyeLive && !motionDisabled && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 h-full w-full"
        />
      )}

      {/* Balanced Cinematic Readability Scrim — preserves dragon eye clarity while keeping all text sharp */}
      <div
        className="absolute inset-0"
        style={{
          background: isDragonEyeLive
            ? 'radial-gradient(ellipse 72% 48% at 48% 26%, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.52) 62%, rgba(0,0,0,0.92) 100%), linear-gradient(180deg, rgba(0,0,0,0.48) 0%, rgba(0,0,0,0.22) 28%, rgba(0,0,0,0.58) 65%, rgba(0,0,0,0.94) 100%)'
            : 'linear-gradient(180deg, rgba(0,0,0,0.68) 0%, rgba(0,0,0,0.44) 50%, rgba(0,0,0,0.92) 100%)',
        }}
      />
    </div>
  );
}
