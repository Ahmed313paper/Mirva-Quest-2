import React, { useEffect, useRef, useState } from 'react';

interface LoadingScreenProps {
  onFinished: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ onFinished }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pct, setPct] = useState(0);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 320;
    const h = 44;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const streamParticles = Array.from({ length: 28 }, (_, i) => ({
      x: w + (i * 19) % 140,
      y: 12 + ((i * 7) % 20),
      vx: 210 + (i % 5) * 40,
      size: 4 + (i % 3) * 2,
      color: i % 5 === 0 ? '#A855F7' : i % 2 === 0 ? '#00B87C' : '#FFFFFF',
    }));

    const start = performance.now();
    const duration = 1600;
    let rafId = 0;
    let done = false;
    let lastPct = -1;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const nextPct = Math.round(p * 100);
      if (nextPct !== lastPct) {
        lastPct = nextPct;
        setPct(nextPct);
      }

      ctx.clearRect(0, 0, w, h);

      // Progress track
      const trackX = 8;
      const trackY = 16;
      const trackW = w - 16;
      const trackH = 12;

      ctx.fillStyle = '#18181B';
      ctx.fillRect(trackX, trackY, trackW, trackH);
      ctx.strokeStyle = '#27272A';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(trackX, trackY, trackW, trackH);

      // Filled emerald bar
      const fillW = trackW * p;
      ctx.fillStyle = '#00B87C';
      ctx.fillRect(trackX, trackY, fillW, trackH);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(trackX + Math.max(0, fillW - 6), trackY, Math.min(6, fillW), trackH);

      // Streaming square pixels feeding into the fill front
      const targetX = trackX + fillW;
      for (const sp of streamParticles) {
        sp.x -= sp.vx * 0.016;
        if (sp.x < targetX) {
          sp.x = w + Math.random() * 60;
          sp.y = 8 + Math.random() * 28;
        }
        if (sp.x > targetX - 2) {
          ctx.fillStyle = sp.color;
          ctx.fillRect(sp.x, sp.y, sp.size, sp.size);
        }
      }

      if (p < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!done) {
        done = true;
        finishedRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      className="fixed inset-0 flex flex-col items-center justify-center bg-[#09090B]"
      data-testid="loading-screen"
    >
      <div className="mb-4 h-24 w-24 overflow-hidden rounded-2xl shadow-xl ring-1 ring-white/15">
        <img
          src="/mivra-quest-icon.png"
          alt="MIVRA Quest"
          className="h-full w-full object-cover"
        />
      </div>
      <h1 className="font-display text-4xl font-black tracking-tight text-white">
        MIVRA <span className="text-[#00B87C]">Quest</span>
      </h1>
      <div className="mt-6 flex flex-col items-center gap-2">
        <canvas ref={canvasRef} className="h-[44px] w-[320px]" aria-hidden="true" />
        <span className="font-mono-num text-xs font-semibold text-zinc-400">{pct}%</span>
      </div>
    </div>
  );
};
