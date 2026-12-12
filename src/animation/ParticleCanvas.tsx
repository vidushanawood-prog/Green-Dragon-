import { useEffect, useRef } from 'react';
import type { AnimationIntensity } from '../types/browser';

interface ParticleCanvasProps {
  enabled: boolean;
  intensity: AnimationIntensity;
  paused?: boolean;
  isPrivate?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  hue: 'emerald' | 'lime' | 'silver';
}

export function ParticleCanvas({
  enabled,
  intensity,
  paused = false,
  isPrivate = false,
}: ParticleCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled || intensity === 'off' || paused) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const countMap: Record<AnimationIntensity, number> = {
      off: 0,
      subtle: 22,
      balanced: 44,
      extreme: 72,
    };
    const speedFactor = intensity === 'extreme' ? 0.55 : intensity === 'balanced' ? 0.35 : 0.2;
    const count = countMap[intensity];

    const particles: Particle[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vx: (Math.random() - 0.5) * speedFactor,
      vy: -(Math.random() * speedFactor + 0.08),
      r: Math.random() * 1.8 + 0.6,
      alpha: Math.random() * 0.45 + 0.14,
      hue: idx % 7 === 0 ? 'lime' : idx % 5 === 0 ? 'silver' : 'emerald',
    }));

    const render = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;

        let color = `rgba(16, 185, 129, ${p.alpha})`;
        if (isPrivate) {
          color = p.hue === 'silver' ? `rgba(203, 213, 225, ${p.alpha * 0.8})` : `rgba(52, 211, 153, ${p.alpha * 0.7})`;
        } else if (p.hue === 'lime') {
          color = `rgba(132, 204, 22, ${p.alpha})`;
        } else if (p.hue === 'silver') {
          color = `rgba(209, 250, 229, ${p.alpha * 0.8})`;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }

      if (intensity === 'extreme' || intensity === 'balanced') {
        const linkDist = intensity === 'extreme' ? 115 : 85;
        ctx.lineWidth = 0.6;
        for (let i = 0; i < particles.length; i++) {
          for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.hypot(dx, dy);
            if (dist < linkDist) {
              const opacity = (1 - dist / linkDist) * 0.12;
              ctx.strokeStyle = isPrivate
                ? `rgba(148, 163, 184, ${opacity})`
                : `rgba(16, 185, 129, ${opacity})`;
              ctx.beginPath();
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.stroke();
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled, intensity, paused, isPrivate]);

  if (!enabled || intensity === 'off' || paused) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-85"
    />
  );
}
