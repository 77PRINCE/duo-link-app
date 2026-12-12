'use client';

import { useEffect, useRef } from 'react';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  alpha: number;
  blur: number;
}

export function WinterAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let animId = 0;
    let flakes: Snowflake[] = [];

    const createFlake = (randomY: boolean): Snowflake => {
      const depth = Math.random(); // 0 = far/small, 1 = near/soft
      return {
        x: Math.random() * Math.max(1, width),
        y: randomY ? Math.random() * Math.max(1, height) : -12 - Math.random() * 40,
        radius: 1.1 + depth * 2.8,
        speedY: 0.45 + depth * 1.15,
        driftAmp: 0.25 + depth * 0.65,
        driftFreq: 0.008 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + depth * 0.56,
        blur: depth > 0.72 ? 1.5 : 0,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.max(42, Math.min(115, Math.floor((width * height) / 17000)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length < targetCount) {
        while (flakes.length < targetCount) flakes.push(createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;

    const renderFrame = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!prefersReducedMotion) {
          f.y += f.speedY;
          f.x += Math.sin(tick * f.driftFreq + f.phase) * f.driftAmp + 0.14;

          if (f.y > height + 14) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x > width + 14) {
            f.x = -10;
          } else if (f.x < -14) {
            f.x = width + 10;
          }
        }

        const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius * 1.6);
        grad.addColorStop(0, `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`);
        grad.addColorStop(0.55, `rgba(224, 242, 254, ${(f.alpha * 0.72).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(186, 230, 253, 0)');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius * 1.6, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <>
      {/* Top-Right Snow-Freeze Layer: sits strictly ABOVE main hex background (z-0) and BELOW interactive 3D wave mesh (z-10) */}
      <div className="top-right-freeze-layer" aria-hidden="true">
        <div className="top-right-freeze-crystals" />
      </div>

      {/* Smooth Continuous Snowfall from Top to Bottom */}
      <canvas ref={canvasRef} className="snowfall-canvas" aria-hidden="true" />
    </>
  );
}
