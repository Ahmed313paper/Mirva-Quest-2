import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  CHARACTER_COLORS,
  drawArmoredGuard,
  drawDot,
  drawGlitchCube,
  drawKingNull,
  drawMero,
  drawMiv,
  drawRafif,
  drawSpikeBlock,
} from '../engine/characters';

interface IntroStoryProps {
  onFinish: () => void;
}

interface StoryPanelMeta {
  title: string;
  caption: string;
  mood: 'calm' | 'ominous' | 'action' | 'resolve';
}

const STORY_PANELS: StoryPanelMeta[] = [
  {
    title: 'نواة الحماية',
    caption: 'في قلب وادي ميرفا، كان البارتكل الأرجواني يحفظ توازن القرية وألوانها.',
    mood: 'calm',
  },
  {
    title: 'دوت العادي',
    caption: 'كان لكل صديق قدرة تميّزه... إلا دوت، فكان كائناً عادياً بلا قدرة.',
    mood: 'calm',
  },
  {
    title: 'تصدّع السماء',
    caption: 'في لحظة مظلمة، انشقّت السماء وهبط الملك نيل بجيشه المشوّه.',
    mood: 'ominous',
  },
  {
    title: 'زحف الفساد',
    caption: 'زحف الفساد فوق القرية، فسرق الألوان وحوّل الأرض إلى مكعبات جامدة.',
    mood: 'ominous',
  },
  {
    title: 'اقتحام الوادي',
    caption: 'اقتحم نيل أرض الأصدقاء، فوقف الأربعة معاً لحماية النواة.',
    mood: 'action',
  },
  {
    title: 'سرقة البارتكل الأرجواني',
    caption: 'انتزع نيل البارتكل الأرجواني لتشغيل سلاح الدماء، فانكسر درع العالم.',
    mood: 'ominous',
  },
  {
    title: 'قرار الكبح',
    caption: 'أدرك الرفاق الثلاثة أن إيقاف النبضة الأولى يتطلب حبسها بقدراتهم معاً.',
    mood: 'action',
  },
  {
    title: 'النقطة العمياء',
    caption: 'دفعوه خارج الحاجز؛ لأنه بلا طاقة يرصدها السلاح... والوحيد القادر على النجاة.',
    mood: 'action',
  },
  {
    title: 'تشتّت النبضة وأسر الرفاق',
    caption: 'نجا العالم وتبددت النبضة، فأُسر الرفاق وبقيت أرواحهم المضيئة ترافق دوت.',
    mood: 'ominous',
  },
  {
    title: 'القسم وبداية الرحلة',
    caption: 'أقسم دوت أن يحرر العالم وأرواح أصدقائه... وهنا بدأت الرحلة.',
    mood: 'resolve',
  },
];

function drawVillageHut(
  ctx: CanvasRenderingContext2D,
  hx: number,
  floorY: number,
  w: number,
  h: number,
  ruined: boolean
) {
  ctx.save();
  // Hut body
  ctx.fillStyle = ruined ? '#27272A' : '#E4E4E7';
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2;
  ctx.fillRect(hx - w / 2, floorY - h, w, h);
  ctx.strokeRect(hx - w / 2, floorY - h, w, h);

  // Domed emerald/corrupt roof
  ctx.fillStyle = ruined ? '#3F3F46' : '#00B87C';
  ctx.beginPath();
  ctx.arc(hx, floorY - h, w * 0.56, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Doorway
  ctx.fillStyle = '#09090B';
  ctx.beginPath();
  ctx.arc(hx, floorY - 18, w * 0.16, Math.PI, 0);
  ctx.lineTo(hx + w * 0.16, floorY);
  ctx.lineTo(hx - w * 0.16, floorY);
  ctx.closePath();
  ctx.fill();

  if (ruined) {
    // Cracks across hut
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(hx - w * 0.3, floorY - h);
    ctx.lineTo(hx - w * 0.08, floorY - h * 0.45);
    ctx.lineTo(hx - w * 0.22, floorY - 8);
    ctx.stroke();
  } else {
    // Warm glowing window
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(hx + w * 0.2, floorY - h * 0.62, 8, 8);
  }
  ctx.restore();
}

function drawSplitLeafTree(
  ctx: CanvasRenderingContext2D,
  tx: number,
  floorY: number,
  scale: number,
  petrified: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(tx, floorY);
  ctx.scale(scale, scale);

  // Trunk
  ctx.fillStyle = petrified ? '#27272A' : '#1E293B';
  ctx.fillRect(-5, -58, 10, 58);

  if (petrified) {
    // Jagged dark corrupted crystal/spike crown
    ctx.fillStyle = '#3F3F46';
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -108);
    ctx.lineTo(-26, -68);
    ctx.lineTo(-10, -48);
    ctx.lineTo(24, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    const sway = Math.sin(time * 1.8 + tx * 0.02) * 2.5;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(sway, -112);
    ctx.quadraticCurveTo(-34, -76, 0, -44);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#00B87C';
    ctx.beginPath();
    ctx.moveTo(sway, -112);
    ctx.quadraticCurveTo(34, -76, 0, -44);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSacredTemple(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  cracked: boolean,
  time: number
) {
  ctx.save();
  // Stepped temple base
  ctx.fillStyle = cracked ? '#18181B' : '#0F2E24';
  ctx.fillRect(cx - 150, floorY - 14, 300, 14);
  ctx.fillRect(cx - 125, floorY - 26, 250, 12);

  // Twin carved stone columns etched with runes
  const cols = [cx - 108, cx + 86];
  for (const px of cols) {
    ctx.fillStyle = cracked ? '#27272A' : '#183C30';
    ctx.strokeStyle = cracked ? '#52525B' : '#00B87C';
    ctx.lineWidth = 2;
    ctx.fillRect(px, floorY - 186, 22, 160);
    ctx.strokeRect(px, floorY - 186, 22, 160);

    // Runes
    ctx.strokeStyle = cracked ? 'rgba(255,30,66,0.45)' : 'rgba(0,184,124,0.65)';
    for (let ry = floorY - 165; ry < floorY - 40; ry += 32) {
      ctx.beginPath();
      ctx.moveTo(px + 11, ry - 6);
      ctx.lineTo(px + 16, ry);
      ctx.lineTo(px + 11, ry + 6);
      ctx.lineTo(px + 6, ry);
      ctx.closePath();
      ctx.stroke();
    }
  }

  // Ornate arch lintel & split-leaf crest
  ctx.fillStyle = cracked ? '#27272A' : '#13372B';
  ctx.fillRect(cx - 128, floorY - 208, 256, 24);
  ctx.fillStyle = cracked ? '#FF1E42' : '#00B87C';
  ctx.fillRect(cx - 128, floorY - 208, 256, 5);

  // Center altar pedestal
  ctx.fillStyle = cracked ? '#27272A' : '#E4E4E7';
  ctx.fillRect(cx - 22, floorY - 62, 44, 36);
  ctx.fillStyle = cracked ? '#FF1E42' : '#00B87C';
  ctx.fillRect(cx - 28, floorY - 68, 56, 7);

  // Hanging temple pixel lanterns
  for (const lx of [cx - 64, cx + 64]) {
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(lx, floorY - 184);
    ctx.lineTo(lx, floorY - 162);
    ctx.stroke();
    if (!cracked) {
      ctx.fillStyle = `rgba(0, 184, 124, ${0.2 + Math.sin(time * 4 + lx) * 0.05})`;
      ctx.beginPath();
      ctx.arc(lx, floorY - 154, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(lx - 4, floorY - 160, 8, 10);
    }
  }
  ctx.restore();
}

function drawMivraVillageBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  floorY: number,
  time: number,
  corruptLevel: number
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (corruptLevel < 0.35) {
    sky.addColorStop(0, '#04120D');
    sky.addColorStop(0.55, '#092B20');
    sky.addColorStop(1, '#0F4D3A');
  } else if (corruptLevel < 0.75) {
    sky.addColorStop(0, '#09090D');
    sky.addColorStop(0.55, '#190E16');
    sky.addColorStop(1, '#26121C');
  } else {
    sky.addColorStop(0, '#070709');
    sky.addColorStop(0.6, '#170910');
    sky.addColorStop(1, '#2A0814');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(-80, -80, w + 160, h + 160);

  // Stars
  for (let i = 0; i < 28; i++) {
    const sx = ((i * 113 + 30) % (w + 60)) - 30;
    const sy = ((i * 59 + 14) % (h * 0.5));
    const tw = 0.25 + 0.65 * Math.abs(Math.sin(time * 1.8 + i));
    ctx.fillStyle = corruptLevel > 0.6 && i % 4 === 0 ? `rgba(255,30,66,${tw.toFixed(2)})` : `rgba(255,255,255,${tw.toFixed(2)})`;
    ctx.fillRect(sx, sy, 3, 3);
  }

  // Distant Valley Mountains
  ctx.fillStyle = corruptLevel > 0.5 ? '#151218' : '#08251C';
  ctx.beginPath();
  ctx.moveTo(-80, floorY);
  ctx.lineTo(w * 0.14, floorY - 120);
  ctx.lineTo(w * 0.34, floorY - 62);
  ctx.lineTo(w * 0.56, floorY - 145);
  ctx.lineTo(w * 0.78, floorY - 78);
  ctx.lineTo(w + 80, floorY - 115);
  ctx.lineTo(w + 80, floorY);
  ctx.closePath();
  ctx.fill();

  // Village Huts + Split-Leaf Trees
  const ruined = corruptLevel > 0.55;
  drawSplitLeafTree(ctx, w * 0.12, floorY, 0.95, ruined, time);
  drawVillageHut(ctx, w * 0.21, floorY, 56, 42, ruined);
  drawVillageHut(ctx, w * 0.79, floorY, 62, 46, ruined);
  drawSplitLeafTree(ctx, w * 0.89, floorY, 1.0, ruined, time);

  // Village Ground & Turf Cap
  ctx.fillStyle = corruptLevel > 0.5 ? '#141418' : '#0A2C21';
  ctx.fillRect(-80, floorY, w + 160, h - floorY + 100);
  ctx.fillStyle = corruptLevel > 0.5 ? '#3F3F46' : '#00B87C';
  ctx.fillRect(-80, floorY, w + 160, 8);

  // Foreground grass blades
  for (let gx = 10; gx < w; gx += 22) {
    const sway = Math.sin(time * 2.2 + gx * 0.05) * 3;
    ctx.strokeStyle = corruptLevel > 0.5 ? '#52525B' : '#00B87C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx, floorY + 1);
    ctx.quadraticCurveTo(gx + sway * 0.4, floorY - 7, gx + sway, floorY - 12);
    ctx.stroke();
  }
}

function drawHexProtectiveDome(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  radius: number,
  time: number,
  shatteredProgress = 0
) {
  ctx.save();
  if (shatteredProgress <= 0) {
    // Shimmering hexagonal dome arc
    ctx.strokeStyle = 'rgba(0, 184, 124, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx, floorY, radius, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = 'rgba(168, 85, 247, 0.08)';
    ctx.beginPath();
    ctx.arc(cx, floorY, radius, Math.PI, 0);
    ctx.fill();

    // Hex grid highlights along dome curve
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < 8; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      const hx = cx + Math.cos(a) * (radius - 14);
      const hy = floorY + Math.sin(a) * (radius - 14);
      const pulse = 0.5 + 0.5 * Math.sin(time * 3 + i);
      ctx.globalAlpha = 0.3 + pulse * 0.45;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const ha = (k * Math.PI) / 3;
        const vx = hx + Math.cos(ha) * 11;
        const vy = hy + Math.sin(ha) * 11;
        if (k === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else {
    // Falling crystalline dome shards
    for (let i = 0; i < 14; i++) {
      const a = Math.PI + ((i + 0.5) / 14) * Math.PI;
      const sx = cx + Math.cos(a) * radius + (i % 2 === 0 ? -1 : 1) * shatteredProgress * 28;
      const sy = floorY + Math.sin(a) * radius + shatteredProgress * shatteredProgress * 190 + (i % 3) * 18;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(shatteredProgress * (i % 2 === 0 ? 2.4 : -2.4) + i);
      ctx.globalAlpha = Math.max(0, 1 - shatteredProgress * 0.85);
      ctx.fillStyle = i % 3 === 0 ? '#A855F7' : '#00B87C';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(8, 6);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawBloodWeapon(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  time: number,
  charge = 0.5
) {
  ctx.save();
  ctx.translate(wx, wy);
  const pulse = 1 + Math.sin(time * 10) * 0.05 * charge;
  ctx.scale(pulse, pulse);

  ctx.fillStyle = `rgba(255, 30, 66, ${(0.22 + charge * 0.25).toFixed(2)})`;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = '#FF1E42';
  ctx.lineWidth = 3.5;
  ctx.fillRect(-40, -34, 80, 68);
  ctx.strokeRect(-40, -34, 80, 68);

  // Focusing prongs
  ctx.fillStyle = '#3F3F46';
  ctx.fillRect(-58, -14, 18, 28);
  ctx.fillStyle = '#FF1E42';
  ctx.fillRect(-64, -8, 8, 16);

  // Stolen Purple Particle inside core
  ctx.fillStyle = '#A855F7';
  ctx.fillRect(-14, -14, 28, 28);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-5, -5, 10, 10);
  ctx.restore();
}

export const IntroStory: React.FC<IntroStoryProps> = ({ onFinish }) => {
  const [panelIdx, setPanelIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const panelIdxRef = useRef(panelIdx);
  panelIdxRef.current = panelIdx;
  const finishedRef = useRef(false);

  const finishStory = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    finishRef.current();
  }, []);

  const advance = useCallback(() => {
    if (panelIdxRef.current >= STORY_PANELS.length - 1) {
      finishStory();
      return;
    }
    setPanelIdx((prev) => Math.min(STORY_PANELS.length - 1, prev + 1));
  }, [finishStory]);

  const stepBack = useCallback(() => {
    setPanelIdx((prev) => Math.max(0, prev - 1));
  }, []);

  // Audio cue on panel change — ZERO automatic timer! 100% manual stepping.
  useEffect(() => {
    soundEngine.playStoryCue(STORY_PANELS[panelIdx].mood);
  }, [panelIdx]);

  // Keyboard listener: Escape finishes/skips, ArrowLeft steps backward, any other key advances
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Shift' ||
        e.key === 'Control' ||
        e.key === 'Alt' ||
        e.key === 'Meta' ||
        e.key === 'CapsLock' ||
        e.key === 'Tab'
      ) {
        return;
      }
      e.preventDefault();
      if (e.key === 'Escape') {
        finishStory();
      } else if (e.key === 'ArrowLeft') {
        stepBack();
      } else {
        advance();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advance, stepBack, finishStory]);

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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const panelStart = performance.now();

    const drawScene = (now: number) => {
      const localT = (now - panelStart) / 1000;
      const globalT = now / 1000;
      ctx.clearRect(0, 0, w, h);

      // Gentle camera Ken Burns zoom + screen tremor on dramatic impacts
      const tremor =
        (panelIdx === 2 && localT < 0.7) || (panelIdx === 5 && localT < 0.6) || (panelIdx === 8 && localT < 0.65)
          ? Math.sin(globalT * 60) * 5
          : 0;
      const zoom = 1 + Math.min(0.055, localT * 0.012);
      const panX = Math.min(18, localT * 3) - 9;

      ctx.save();
      ctx.translate(w / 2 + panX + tremor, h / 2 + tremor * 0.6);
      ctx.scale(zoom, zoom);
      ctx.translate(-w / 2, -h / 2);

      const floorY = h * 0.70;
      const cx = w * 0.5;

      if (panelIdx === 0) {
        // 1. Protective Core inside Sacred Temple & Hexagonal Village Dome
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0);
        drawSacredTemple(ctx, cx, floorY, false, globalT);
        drawHexProtectiveDome(ctx, cx, floorY, Math.min(w * 0.36, 250), globalT, 0);

        const py = floorY - 96 + Math.sin(globalT * 2.8) * 7;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.32)';
        ctx.beginPath();
        ctx.arc(cx, py, 36 + Math.sin(globalT * 4) * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(cx - 13, py - 13, 26, 26);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx - 5, py - 5, 10, 10);
      } else if (panelIdx === 1) {
        // 2. Ordinary Dot in village square watches Miv, Rafif, Mero
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0);
        // Stone village arch in background
        ctx.strokeStyle = '#183C30';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cx, floorY, 155, Math.PI, 0);
        ctx.stroke();

        // Miv conjuring glowing leaf shield
        drawMiv(ctx, cx - 205, floorY, 1.0, globalT, false);
        ctx.strokeStyle = '#00B87C';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx - 205, floorY - 28, 44, 0, Math.PI * 2);
        ctx.stroke();

        // Rafif gliding leaving luminous pure-yellow ribbons
        ctx.strokeStyle = 'rgba(255, 230, 0, 0.78)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 55, floorY - 122);
        ctx.quadraticCurveTo(cx - 10, floorY - 140 + Math.sin(globalT * 4) * 8, cx + 25, floorY - 125);
        ctx.stroke();
        drawRafif(ctx, cx + 28, floorY - 125, 1.02, globalT);

        // Mero leaping with electric-blue energy rings
        const mJump = Math.abs(Math.sin(globalT * 3.4)) * 46;
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.55)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx + 185, floorY - 4, 34, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
        drawMero(ctx, cx + 185, floorY - mJump, 1.0, globalT);

        // Dot tries hard to summon power -> tiny trembling fading spark + sad/shy eyes
        drawDot(ctx, {
          x: cx - 80,
          y: floorY - 56,
          w: 38,
          h: 56,
          facing: 1,
          sadEyes: true,
          time: globalT,
        });
        const sparkCycle = (globalT * 1.4) % 1;
        const sparkAlpha = Math.max(0, 1 - sparkCycle * 1.3);
        if (sparkAlpha > 0.05) {
          const sx = cx - 22 + Math.sin(globalT * 28) * 2;
          const sy = floorY - 34;
          ctx.fillStyle = `rgba(255, 255, 255, ${sparkAlpha.toFixed(2)})`;
          ctx.fillRect(sx, sy, 5, 5);
        }
      } else if (panelIdx === 2) {
        // 3. Sky Shatters: red 404 lightning tears dark sky, King Null descends, 4 friends shocked
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.65);

        // Jagged red 404 sky tear
        ctx.strokeStyle = '#FF1E42';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 250, 12);
        ctx.lineTo(cx - 70, h * 0.24);
        ctx.lineTo(cx + 60, h * 0.12);
        ctx.lineTo(cx + 240, h * 0.30);
        ctx.stroke();
        ctx.font = '900 30px "JetBrains Mono", monospace';
        ctx.fillStyle = '#FF1E42';
        ctx.fillText('404', cx - 185, h * 0.19);

        drawKingNull(ctx, cx, h * 0.30 + Math.min(26, localT * 14), 88, globalT);
        drawGlitchCube(ctx, cx - 195, h * 0.44, 38, 38, 1, 0, globalT);
        drawArmoredGuard(ctx, cx + 150, h * 0.42, 44, 44, -1, 2, 0);

        // 4 Friends looking up wide-eyed
        drawDot(ctx, { x: cx - 125, y: floorY - 56, w: 36, h: 56, facing: 1, hurt: true, time: globalT });
        drawMiv(ctx, cx - 45, floorY, 0.92, globalT, false);
        drawMero(ctx, cx + 25, floorY, 0.92, globalT);
        drawRafif(ctx, cx + 95, floorY - 58, 0.88, globalT);
      } else if (panelIdx === 3) {
        // 4. Corruption Wave sweeps across MIVRA Village: trees petrify, huts crack, lanterns shatter
        const waveX = Math.min(w + 60, w * 0.15 + localT * 175);
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.85);
        ctx.fillStyle = '#00B87C';
        ctx.fillRect(waveX, floorY, w - waveX + 80, 8);
        ctx.fillStyle = 'rgba(255, 30, 66, 0.75)';
        ctx.fillRect(waveX - 5, h * 0.1, 6, floorY - h * 0.1);

        drawSpikeBlock(ctx, cx - 175, floorY - 46, 46, 46);
        drawSpikeBlock(ctx, cx - 35, floorY - 54, 54, 54);
        drawGlitchCube(ctx, cx + 95, floorY - 40, 40, 40, -1, 0, globalT);
        drawArmoredGuard(ctx, cx + 165, floorY - 46, 46, 46, -1, 2, 0);
      } else if (panelIdx === 4) {
        // 5. Invasion of Valley: red static flames around temple pillars, 4 friends stand together
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.45);
        drawSacredTemple(ctx, cx - 80, floorY, false, globalT);

        // Red static flames around temple pillars
        for (let i = 0; i < 6; i++) {
          const fx = cx - 210 + i * 24;
          const fh = 18 + Math.abs(Math.sin(globalT * 11 + i)) * 20;
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 30, 66, 0.7)' : 'rgba(255, 100, 120, 0.6)';
          ctx.fillRect(fx, floorY - fh, 8, fh);
        }

        drawDot(ctx, { x: cx - 185, y: floorY - 56, w: 36, h: 56, facing: 1, resolvedEyes: true, time: globalT });
        drawMiv(ctx, cx - 115, floorY, 0.95, globalT, false);
        drawMero(ctx, cx - 50, floorY, 0.95, globalT);
        drawRafif(ctx, cx - 125, floorY - 102, 0.9, globalT);

        drawKingNull(ctx, cx + 165, floorY - 96, 76, globalT);
        drawGlitchCube(ctx, cx + 82, floorY - 40, 40, 40, -1, 0, globalT);
        drawArmoredGuard(ctx, cx + 195, floorY - 46, 46, 46, -1, 2, 0);
      } else if (panelIdx === 5) {
        // 6. Theft of Purple Particle: Null smashes altar, dome shatters into shards, Blood Weapon ignites
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.9);
        drawSacredTemple(ctx, cx - 60, floorY, true, globalT);
        drawHexProtectiveDome(ctx, cx - 60, floorY, 210, globalT, Math.min(1.4, 0.25 + localT * 0.45));

        drawKingNull(ctx, cx - 125, h * 0.36, 78, globalT);
        // Giant red glitch claw line smashing altar + shattered purple altar crystals
        ctx.strokeStyle = '#FF1E42';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 95, h * 0.42);
        ctx.lineTo(cx - 56, floorY - 76);
        ctx.lineTo(cx + 68, floorY - 108);
        ctx.stroke();

        // Shattered altar crystal fragments scattering
        for (let fi = 0; fi < 5; fi++) {
          const fx = cx - 72 + fi * 14;
          const fy = floorY - 68 - Math.abs(Math.sin(globalT * 2 + fi)) * 12;
          ctx.fillStyle = fi % 2 === 0 ? '#A855F7' : '#3F3F46';
          ctx.fillRect(fx, fy, 6, 6);
        }

        drawBloodWeapon(ctx, cx + 128, floorY - 108, globalT, 0.85);
      } else if (panelIdx === 6) {
        // 7. Decision to Contain: Miv, Rafif, Mero join powers into straining tri-color containment shield
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.8);
        drawBloodWeapon(ctx, cx + 185, floorY - 110, globalT, 1.0);

        // Catastrophic beam slamming against tri-color shield
        ctx.fillStyle = 'rgba(255, 30, 66, 0.45)';
        ctx.fillRect(cx + 35, floorY - 122, 115, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cx + 35, floorY - 113, 115, 10);

        drawMiv(ctx, cx - 35, floorY, 1.0, globalT, false);
        drawMero(ctx, cx - 105, floorY, 1.0, globalT);
        drawRafif(ctx, cx - 65, floorY - 96, 0.95, globalT);

        // Straining Tri-Color Containment Shield (Miv Emerald + Rafif Solar-Gold + Mero Blue)
        const colors = [
          CHARACTER_COLORS.miv.main,
          CHARACTER_COLORS.rafif.main,
          CHARACTER_COLORS.mero.main,
        ];
        colors.forEach((c, idx) => {
          ctx.strokeStyle = c;
          ctx.lineWidth = 5 - idx;
          ctx.beginPath();
          ctx.arc(cx + 15, floorY - 58, 92 + idx * 8, -Math.PI * 0.48, Math.PI * 0.48);
          ctx.stroke();
        });
      } else if (panelIdx === 7) {
        // 8. Blind Spot: Friends push Dot backward outside barrier while laser locks only on active energy
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.85);

        // Blood Weapon scanning active tri-color energy inside barrier
        drawBloodWeapon(ctx, cx + 245, floorY - 118, globalT, 0.85);
        ctx.strokeStyle = 'rgba(255, 30, 66, 0.72)';
        ctx.setLineDash([7, 5]);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cx + 185, floorY - 118);
        ctx.lineTo(cx + 60, floorY - 58);
        ctx.stroke();
        ctx.setLineDash([]);

        // Barrier sealing Miv, Rafif, Mero inside
        ctx.strokeStyle = '#00B87C';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx + 60, floorY - 55, 106, 0, Math.PI * 2);
        ctx.stroke();

        drawMiv(ctx, cx + 22, floorY, 0.95, globalT, false);
        drawMero(ctx, cx + 92, floorY, 0.95, globalT);
        drawRafif(ctx, cx + 55, floorY - 102, 0.9, globalT);

        // Dot pushed back wide-eyed outside the barrier
        const pushBack = Math.min(72, localT * 52);
        drawDot(ctx, {
          x: cx - 145 - pushBack,
          y: floorY - 56,
          w: 38,
          h: 56,
          facing: 1,
          hurt: true,
          time: globalT,
        });
      } else if (panelIdx === 8) {
        // 9. Overload blast saves world; Null retreats dragging 3 red glitch cages; 3 spirit orbs orbit Dot
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.9);

        // Fading flash halo from overload
        const flashAlpha = Math.max(0, 0.55 - localT * 0.35);
        if (flashAlpha > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha.toFixed(2)})`;
          ctx.fillRect(-60, -60, w + 120, h + 120);
        }

        // Retreating King Null dragging 3 red glitch cages
        drawKingNull(ctx, cx + 180, h * 0.28, 70, globalT);
        const cageColors = [
          CHARACTER_COLORS.miv.main,
          CHARACTER_COLORS.rafif.main,
          CHARACTER_COLORS.mero.main,
        ];
        for (let i = 0; i < 3; i++) {
          const kx = cx + 82 + i * 42;
          const ky = h * 0.42 + Math.sin(globalT * 3 + i) * 4;
          ctx.strokeStyle = '#FF1E42';
          ctx.lineWidth = 2.2;
          ctx.strokeRect(kx, ky, 28, 30);
          ctx.fillStyle = cageColors[i];
          ctx.fillRect(kx + 10, ky + 11, 8, 8);
        }

        const dx = cx - 130;
        const dy = floorY - 56;
        drawDot(ctx, { x: dx, y: dy, w: 38, h: 56, facing: 1, hurt: true, time: globalT });

        // 3 glowing spirit orbs orbiting Dot's scarf
        const orbColors = [
          CHARACTER_COLORS.miv.main,
          CHARACTER_COLORS.rafif.main,
          CHARACTER_COLORS.mero.main,
        ];
        for (let i = 0; i < 3; i++) {
          const ang = globalT * 2.7 + (i * Math.PI * 2) / 3;
          const ox = dx + 19 + Math.cos(ang) * 46;
          const oy = dy + 24 + Math.sin(ang) * 24;
          ctx.fillStyle = orbColors[i];
          ctx.beginPath();
          ctx.arc(ox, oy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(ox - 2, oy - 2, 4, 4);
        }
      } else {
        // 10. Oath & Beginning of Journey: Dot rises on cliff overlooking 4 corrupted worlds
        drawMivraVillageBackdrop(ctx, w, h, floorY, globalT, 0.85);

        // Foreground cliff edge
        ctx.fillStyle = '#18181B';
        ctx.fillRect(-60, floorY - 44, cx - 10, h - floorY + 120);
        ctx.fillStyle = '#00B87C';
        ctx.fillRect(-60, floorY - 44, cx - 10, 7);

        // 4 Corrupted Worlds spires + glowing beacons across horizon
        const worldCols = ['#00B87C', '#E60026', '#2563EB', '#FFB800'];
        for (let i = 0; i < 4; i++) {
          const bx = cx + 65 + i * 74;
          const by = h * 0.43 - i * 16;
          ctx.fillStyle = '#18181D';
          ctx.fillRect(bx - 6, by + 18, 32, floorY - (by + 18));
          ctx.fillStyle = worldCols[i];
          ctx.fillRect(bx - 6, by + 18, 32, 4);
          ctx.fillRect(bx, by - 4, 20, 20);
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(bx + 6, by + 2, 8, 8);
        }

        const dx = cx - 95;
        const dy = floorY - 100;
        // Eyes narrow from grief into fierce determination after 0.6s
        const fierce = localT > 0.6;
        drawDot(ctx, {
          x: dx,
          y: dy,
          w: 40,
          h: 58,
          facing: 1,
          resolvedEyes: fierce,
          sadEyes: !fierce,
          time: globalT,
        });

        const orbColors = [
          CHARACTER_COLORS.miv.main,
          CHARACTER_COLORS.rafif.main,
          CHARACTER_COLORS.mero.main,
        ];
        for (let i = 0; i < 3; i++) {
          const ang = globalT * 2.9 + (i * Math.PI * 2) / 3;
          const ox = dx + 20 + Math.cos(ang) * 44;
          const oy = dy + 24 + Math.sin(ang) * 20;
          ctx.fillStyle = orbColors[i];
          ctx.beginPath();
          ctx.arc(ox, oy, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(ox - 2, oy - 2, 4, 4);
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(drawScene);
    };

    rafId = requestAnimationFrame(drawScene);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [panelIdx]);

  const current = STORY_PANELS[panelIdx];

  return (
    <div
      className="relative h-full w-full cursor-pointer overflow-hidden bg-[#09090B]"
      onClick={advance}
      data-testid="intro-story"
      data-panel={panelIdx + 1}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* Persistent Skip Button Top-Right */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finishStory();
        }}
        className="absolute top-4 right-4 z-20 cursor-pointer rounded-xl border border-white/15 bg-zinc-900/90 px-4 py-2 text-sm font-bold text-white hover:bg-zinc-800"
      >
        تخطي
      </button>

      {/* Bottom Subtitle, Panel Counter, Manual Prompt & Progress Dots */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col items-center bg-gradient-to-t from-[#09090B] via-[#09090B]/92 to-transparent px-6 pt-12 pb-5 text-center">
        <span className="text-xs font-extrabold tracking-wide text-[#00B87C]">
          {panelIdx + 1} / {STORY_PANELS.length} · {current.title}
        </span>
        <p className="mt-1.5 max-w-2xl text-base font-bold leading-relaxed text-white sm:text-lg">
          {current.caption}
        </p>

        <div className="mt-3 flex items-center gap-2">
          {STORY_PANELS.map((p, idx) => (
            <span
              key={p.title}
              className={`h-2 rounded-full transition-all ${
                idx === panelIdx ? 'w-6 bg-[#00B87C]' : idx < panelIdx ? 'w-2 bg-white/70' : 'w-2 bg-white/25'
              }`}
            />
          ))}
        </div>

        <span className="mt-3 animate-pulse text-xs font-bold text-zinc-300">
          المس الشاشة أو اضغط أي زر للمتابعة ◀
        </span>
      </div>
    </div>
  );
};
