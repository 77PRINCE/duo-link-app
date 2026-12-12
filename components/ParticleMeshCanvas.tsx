'use client';

import { useEffect, useRef } from 'react';

export function ParticleMeshCanvas() {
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
    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;
    let time = 0;
    let animFrameId = 0;

    const resizeMesh = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e: MouseEvent) => {
      targetX = e.clientX / Math.max(1, width);
      targetY = e.clientY / Math.max(1, height);
    };

    resizeMesh();
    window.addEventListener('resize', resizeMesh);
    if (!prefersReducedMotion) {
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
    }

    const drawParticleMesh = () => {
      mouseX += (targetX - mouseX) * 0.08;
      mouseY += (targetY - mouseY) * 0.08;
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.48 + (mouseX - 0.5) * 48;
      const cy = height * 0.52 + (mouseY - 0.5) * 36;
      const radius = Math.min(width, height) * 0.34;
      const rings = 26;
      const cols = 38;
      const rotY = time * 0.35 + (mouseX - 0.5) * 1.4;
      const rotX = 0.35 + (mouseY - 0.5) * 0.9;

      for (let i = 1; i < rings; i++) {
        const phi = (i / rings) * Math.PI;
        for (let j = 0; j < cols; j++) {
          const theta = (j / cols) * Math.PI * 2;
          const wave =
            Math.sin(phi * 4 + time * 1.6) * Math.cos(theta * 3 - time * 1.2) * 0.16;
          const r = radius * (1 + wave);

          const x = r * Math.sin(phi) * Math.cos(theta);
          const y = r * Math.cos(phi);
          const z = r * Math.sin(phi) * Math.sin(theta);

          // Rotate Y
          const x1 = x * Math.cos(rotY) - z * Math.sin(rotY);
          const z1 = x * Math.sin(rotY) + z * Math.cos(rotY);
          // Rotate X
          const y2 = y * Math.cos(rotX) - z1 * Math.sin(rotX);
          const z2 = y * Math.sin(rotX) + z1 * Math.cos(rotX);

          const scale = 650 / (650 + z2);
          const px = cx + x1 * scale;
          const py = cy + y2 * scale;
          const depthAlpha = Math.max(
            0.08,
            Math.min(0.65, ((z2 + radius) / (2 * radius)) * 0.6)
          );

          // Cyan-to-violet gradient across vertical angle
          const t = i / rings;
          const rCol = Math.round(56 + t * (168 - 56));
          const gCol = Math.round(189 + t * (85 - 189));
          const bCol = Math.round(248 + t * (247 - 248));

          ctx.fillStyle = `rgba(${rCol},${gCol},${bCol},${depthAlpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(1.1, 2.3 * scale), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReducedMotion) {
        time += 0.016;
        animFrameId = window.requestAnimationFrame(drawParticleMesh);
      }
    };

    drawParticleMesh();

    return () => {
      window.removeEventListener('resize', resizeMesh);
      window.removeEventListener('mousemove', handleMouseMove);
      if (animFrameId) {
        window.cancelAnimationFrame(animFrameId);
      }
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      id="particle-mesh-layer"
      className="interactive-mesh-layer"
      aria-hidden="true"
    />
  );
}
