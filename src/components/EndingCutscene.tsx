import React, { useEffect, useRef, useState } from 'react';
import { Award, Home, LayoutGrid, Shield, Sparkles, Star } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { drawDot, drawMero, drawMiv, drawRafif } from '../engine/characters';
import { SaveProgress } from '../types/game';
import { computeTotalStars, hasHardFinalCrown } from '../utils/storage';

interface EndingCutsceneProps {
  progress: SaveProgress;
  onGoToWorlds: () => void;
  onGoToMenu: () => void;
}

interface EndingPanelMeta {
  title: string;
  caption: string;
}

const ENDING_PANELS: EndingPanelMeta[] = [
  {
    title: 'تطهير النواة',
    caption: 'أعاد دوت البارتكل الأرجواني إلى قلب المعبد، فاجتاحت موجة النور العوالم الأربعة.',
  },
  {
    title: 'عودة الأصدقاء',
    caption: 'اجتمع دوت ومِيف ورَفيف ومِيرو تحت شمس وادي ميرفا الصافية من جديد.',
  },
  {
    title: 'الصفحة النقية',
    caption: 'لم تعد الصفحة فارغة... لقد كتب دوت ألوانه الخاصة بمساعدة أصدقائه.',
  },
  {
    title: 'شاشة النصر',
    caption: 'عمّ السلام أرجاء عالم ميرفا بفضل شجاعتك وإتقانك.',
  },
];

export const EndingCutscene: React.FC<EndingCutsceneProps> = ({
  progress,
  onGoToWorlds,
  onGoToMenu,
}) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const totalStars = computeTotalStars(progress);
  const hardCrown = hasHardFinalCrown(progress);

  useEffect(() => {
    soundEngine.playGrandEndingFanfare();
    return () => soundEngine.stopMusic();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (panelIdx >= ENDING_PANELS.length - 1) return;
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.key === 'Tab' ||
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta'
      ) {
        return;
      }
      e.preventDefault();
      if (e.key === 'Escape') {
        setPanelIdx(ENDING_PANELS.length - 1);
      } else {
        setPanelIdx((p) => Math.min(ENDING_PANELS.length - 1, p + 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panelIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;
    const panelStart = performance.now();

    const draw = (now: number) => {
      if (now - lastDraw < 28) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const localT = (now - panelStart) / 1000;
      const globalT = now / 1000;
      ctx.clearRect(0, 0, w, h);

      const cx = w * 0.5;
      const floorY = h * 0.74;

      // Celebratory sunlit sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      if (panelIdx === 0) {
        sky.addColorStop(0, '#071F17');
        sky.addColorStop(0.6, '#0F4D3A');
        sky.addColorStop(1, '#1E1B4B');
      } else if (panelIdx === 1) {
        sky.addColorStop(0, '#0B3629');
        sky.addColorStop(0.55, '#0F5C44');
        sky.addColorStop(1, '#134E4A');
      } else {
        sky.addColorStop(0, '#09090B');
        sky.addColorStop(0.55, '#0B3629');
        sky.addColorStop(1, '#1E1B4B');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // 4-World spectrum horizon beacons
      const accents = ['#00B87C', '#E60026', '#2563EB', '#FFB800'];
      for (let i = 0; i < 4; i++) {
        const bx = cx - 210 + i * 140;
        const by = h * 0.24 + Math.sin(globalT * 2 + i) * 8;
        ctx.fillStyle = `${accents[i]}33`;
        ctx.beginPath();
        ctx.arc(bx, by, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = accents[i];
        ctx.fillRect(bx - 8, by - 8, 16, 16);
      }

      // Ground
      ctx.fillStyle = '#0B3629';
      ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = '#00B87C';
      ctx.fillRect(0, floorY, w, 8);

      // Floating celebration particles
      for (let i = 0; i < 24; i++) {
        const px = ((i * 97 + globalT * (24 + (i % 5) * 6)) % (w + 40)) - 20;
        const py = h * 0.14 + ((i * 61 + Math.sin(globalT * 2 + i) * 28) % (h * 0.56));
        ctx.fillStyle = accents[i % 4];
        ctx.fillRect(px, py, 5, 5);
      }

      if (panelIdx === 0) {
        // Panel 1: Purifying the Core
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4;
        ctx.strokeRect(cx - 115, floorY - 170, 18, 170);
        ctx.strokeRect(cx + 97, floorY - 170, 18, 170);
        ctx.fillStyle = '#00B87C';
        ctx.fillRect(cx - 135, floorY - 190, 270, 20);

        const waveR = ((localT * 240) % 520) + 40;
        accents.forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.globalAlpha = Math.max(0.1, 0.75 - waveR / 620);
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(cx, floorY - 95, Math.max(12, waveR - i * 32), 0, Math.PI * 2);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;

        const py = floorY - 102 + Math.sin(globalT * 3) * 6;
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(cx - 14, py - 14, 28, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 6, py - 6, 12, 12);

        drawDot(ctx, {
          x: cx - 72,
          y: floorY - 56,
          w: 38,
          h: 56,
          facing: 1,
          awakened: true,
          purpleScarf: true,
          resolvedEyes: true,
          time: globalT,
        });
      } else if (panelIdx === 1) {
        // Panel 2: Return of the Friends
        const hop1 = Math.abs(Math.sin(globalT * 4.2)) * 18;
        const hop2 = Math.abs(Math.sin(globalT * 3.8 + 1)) * 16;
        drawDot(ctx, {
          x: cx - 105,
          y: floorY - 58 - hop1,
          w: 40,
          h: 58,
          facing: 1,
          awakened: true,
          purpleScarf: true,
          resolvedEyes: true,
          time: globalT,
        });
        drawMiv(ctx, cx - 10, floorY - hop2 * 0.5, 1.05, globalT, true);
        drawRafif(ctx, cx + 60, floorY - 105 - hop1 * 0.6, 1.05, globalT);
        drawMero(ctx, cx + 125, floorY - hop2, 1.05, globalT);
      } else if (panelIdx === 2) {
        // Panel 3: Heroic close-up of smiling awakened Dot
        ctx.fillStyle = 'rgba(255, 184, 0, 0.16)';
        ctx.beginPath();
        ctx.arc(cx, floorY - 76, 120 + Math.sin(globalT * 3) * 8, 0, Math.PI * 2);
        ctx.fill();
        drawDot(ctx, {
          x: cx - 34,
          y: floorY - 112,
          w: 68,
          h: 108,
          facing: 1,
          awakened: true,
          purpleScarf: true,
          resolvedEyes: true,
          time: globalT,
        });
        drawMiv(ctx, cx - 115, floorY - 50, 0.8, globalT, true);
        drawRafif(ctx, cx + 100, floorY - 120, 0.85, globalT);
        drawMero(ctx, cx + 125, floorY - 12, 0.85, globalT);
      } else {
        // Panel 4 backdrop: Heroes gathered symmetrically on both sides of the Victory Card
        drawDot(ctx, {
          x: cx - 340,
          y: floorY - 54,
          w: 36,
          h: 54,
          facing: 1,
          awakened: true,
          purpleScarf: true,
          resolvedEyes: true,
          time: globalT,
        });
        drawMiv(ctx, cx - 270, floorY - 4, 0.85, globalT, true);
        drawRafif(ctx, cx + 275, floorY - 95, 0.88, globalT);
        drawMero(ctx, cx + 335, floorY - 4, 0.88, globalT);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [panelIdx]);

  const current = ENDING_PANELS[panelIdx];
  const isVictoryScreen = panelIdx === ENDING_PANELS.length - 1;

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#09090B]"
      data-testid="ending-cutscene"
      onClick={() => {
        if (!isVictoryScreen) {
          setPanelIdx((p) => Math.min(ENDING_PANELS.length - 1, p + 1));
        }
      }}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {!isVictoryScreen && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setPanelIdx(ENDING_PANELS.length - 1);
          }}
          className="absolute top-4 left-4 z-20 cursor-pointer rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-800"
        >
          تخطي
        </button>
      )}

      {isVictoryScreen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4">
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-[#FFB800]/45 bg-[#121216]/95 p-7 text-center shadow-2xl">
            <span className="text-xs font-extrabold tracking-wide text-[#00B87C]">
              النهاية الكبرى
            </span>
            <h1 className="mt-1 text-3xl font-black text-white">
              أتممت <span dir="ltr" className="inline-block">MIVRA Quest</span>!
            </h1>
            <p className="mt-1 text-xs text-zinc-400">{current.caption}</p>

            {/* Total Stars Earned X / 96 */}
            <div className="mt-5 flex w-full items-center justify-center gap-3 rounded-2xl border border-[#FFB800]/30 bg-zinc-900 py-3.5 px-4">
              <Star className="h-7 w-7 fill-[#FFB800] text-[#FFB800]" />
              <div className="text-right">
                <div className="text-[11px] font-bold text-zinc-400">مجموع نجوم ميرفا</div>
                <div className="font-mono-num text-2xl font-black text-white" dir="ltr">
                  {totalStars} <span className="text-base text-[#FFB800]">/ 96</span>
                </div>
              </div>
            </div>

            {/* Unlock Rewards: Boss Rush & Purple Particle Scarf */}
            <div className="mt-3 grid w-full grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#A855F7]/45 bg-[#A855F7]/15 px-3 py-2 text-xs font-extrabold text-[#E9D5FF]">
                <Sparkles className="h-4 w-4 text-[#A855F7]" />
                <span>وشاح البارتكل الأرجواني</span>
              </div>
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#00B87C]/45 bg-[#00B87C]/15 px-3 py-2 text-xs font-extrabold text-[#6EE7B7]">
                <Shield className="h-4 w-4 text-[#00B87C]" />
                <span>ساحة الزعماء (Boss Rush)</span>
              </div>
            </div>

            {hardCrown && (
              <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#FFB800]/50 bg-[#FFB800]/15 px-3.5 py-2 text-xs font-black text-[#FFB800]">
                <Award className="h-4 w-4" />
                <span>تاج الإتقان الذهبي — أنهيت المواجهة الأخيرة بالمستوى الصعب!</span>
              </div>
            )}

            <div className="mt-5 flex w-full flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                data-start="true"
                onClick={onGoToWorlds}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#00B87C] py-3 text-sm font-black text-[#09090B] hover:opacity-95"
              >
                <LayoutGrid className="h-4 w-4" />
                <span>صفحة المراحل</span>
              </button>
              <button
                type="button"
                onClick={onGoToMenu}
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-zinc-900 py-3 text-sm font-bold text-white hover:bg-zinc-800"
              >
                <Home className="h-4 w-4" />
                <span>القائمة الرئيسية</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center bg-gradient-to-t from-[#09090B] via-[#09090B]/90 to-transparent px-6 pt-10 pb-5 text-center">
          <span className="text-xs font-extrabold tracking-wide text-[#FFB800]">
            {panelIdx + 1} / {ENDING_PANELS.length} · {current.title}
          </span>
          <p className="mt-1.5 max-w-2xl text-base font-bold leading-relaxed text-white sm:text-lg">
            {current.caption}
          </p>
          <span className="mt-2 text-[11px] font-bold text-zinc-400">
            اضغط أو المس الشاشة للمتابعة · <span dir="ltr">Esc</span> للتخطي
          </span>

          <div className="mt-2.5 flex items-center gap-2">
            {ENDING_PANELS.map((p, idx) => (
              <span
                key={p.title}
                className={`h-2 rounded-full transition-all ${
                  idx === panelIdx ? 'w-6 bg-[#FFB800]' : idx < panelIdx ? 'w-2 bg-white/70' : 'w-2 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
