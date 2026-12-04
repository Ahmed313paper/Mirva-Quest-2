import React, { useEffect, useRef } from 'react';

interface ParticleWipeProps {
  active: boolean;
  onCovered: () => void;
  onComplete: () => void;
}

export const ParticleWipe: React.FC<ParticleWipeProps> = ({
  active,
  onCovered,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const coveredRef = useRef(onCovered);
  const completeRef = useRef(onComplete);
  coveredRef.current = onCovered;
  completeRef.current = onComplete;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cell = Math.max(24, Math.floor(Math.min(w, h) / 14));
    const cols = Math.ceil(w / cell) + 2;
    const rows = Math.ceil(h / cell) + 2;

    const tiles: Array<{ c: number; r: number; diag: number; color: string; jitter: number }> = [];
    const maxDiag = cols + rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Diagonal aligned with MIVRA leaf split (top-right to bottom-left sweep)
        const diag = (cols - c + r) / maxDiag;
        const rnd = (c * 17 + r * 31) % 11;
        const color = rnd === 0 ? '#FFFFFF' : rnd <= 3 ? '#00B87C' : '#09090B';
        tiles.push({ c, r, diag, color, jitter: ((c * 7 + r * 13) % 10) * 0.015 });
      }
    }

    let rafId = 0;
    const start = performance.now();
    const duration = 680;
    let swapped = false;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      ctx.clearRect(0, 0, w, h);

      if (progress >= 0.48 && !swapped) {
        swapped = true;
        coveredRef.current();
      }

      for (const t of tiles) {
        // Sweep in (0..0.5) and sweep out (0.5..1.0)
        let scale = 0;
        if (progress < 0.5) {
          const local = (progress * 2 - t.diag * 0.65 - t.jitter) / 0.35;
          scale = Math.max(0, Math.min(1.08, local));
        } else {
          const local = ((progress - 0.5) * 2 - t.diag * 0.65 - t.jitter) / 0.35;
          scale = 1.08 - Math.max(0, Math.min(1.08, local));
        }
        if (scale <= 0.02) continue;

        const sz = cell * scale;
        const cx = t.c * cell + cell / 2;
        const cy = t.r * cell + cell / 2;
        ctx.fillStyle = t.color;
        ctx.fillRect(cx - sz / 2, cy - sz / 2, sz, sz);
      }

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, w, h);
        completeRef.current();
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [active]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[90] h-full w-full"
      aria-hidden="true"
    />
  );
};
