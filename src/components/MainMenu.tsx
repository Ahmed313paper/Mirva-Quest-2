import React, { useEffect, useRef } from 'react';
import { Crown, Play, Settings } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  drawArmoredGuard,
  drawDot,
  drawGlitchCube,
  drawKingNull,
  drawMero,
  drawMiv,
  drawRafif,
  drawSpikeBlock,
} from '../engine/characters';
import { CloakId } from '../types/game';

interface MainMenuProps {
  onPlay: () => void;
  onOpenSettings: () => void;
  onBossRush?: () => void;
  bossRushUnlocked?: boolean;
  equippedCloak?: CloakId;
  settingsOpen: boolean;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  onPlay,
  onOpenSettings,
  onBossRush,
  bossRushUnlocked = false,
  equippedCloak = 'emerald',
  settingsOpen,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    soundEngine.playMenuMusic();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (settingsOpen) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay, settingsOpen]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');

    const drawStaticBg = () => {
      if (!bgCtx) return;
      bgCanvas.width = w * dpr;
      bgCanvas.height = h * dpr;
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const splitTopX = w * 0.62;
      const splitBotX = w * 0.38;

      // =====================================================================
      // TOP-LEFT: KING NULL'S CORRUPTED OBSIDIAN CITADEL
      // =====================================================================
      bgCtx.save();
      bgCtx.beginPath();
      bgCtx.moveTo(0, 0);
      bgCtx.lineTo(splitTopX, 0);
      bgCtx.lineTo(splitBotX, h);
      bgCtx.lineTo(0, h);
      bgCtx.closePath();
      bgCtx.clip();

      const darkGrad = bgCtx.createLinearGradient(0, 0, w * 0.55, h);
      darkGrad.addColorStop(0, '#070709');
      darkGrad.addColorStop(0.55, '#170910');
      darkGrad.addColorStop(1, '#2B0814');
      bgCtx.fillStyle = darkGrad;
      bgCtx.fillRect(0, 0, w, h);

      // Distant jagged obsidian fortress spires
      bgCtx.fillStyle = '#111116';
      bgCtx.beginPath();
      bgCtx.moveTo(0, h);
      bgCtx.lineTo(0, h * 0.34);
      bgCtx.lineTo(w * 0.05, h * 0.16);
      bgCtx.lineTo(w * 0.10, h * 0.38);
      bgCtx.lineTo(w * 0.16, h * 0.11);
      bgCtx.lineTo(w * 0.22, h * 0.35);
      bgCtx.lineTo(w * 0.30, h * 0.18);
      bgCtx.lineTo(w * 0.36, h * 0.42);
      bgCtx.lineTo(w * 0.45, h * 0.25);
      bgCtx.lineTo(w * 0.52, h * 0.58);
      bgCtx.lineTo(w * 0.52, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Glowing red windows on distant obsidian spires
      bgCtx.fillStyle = 'rgba(255, 30, 66, 0.32)';
      bgCtx.fillRect(w * 0.047, h * 0.24, 5, 18);
      bgCtx.fillRect(w * 0.156, h * 0.20, 6, 22);
      bgCtx.fillRect(w * 0.296, h * 0.27, 5, 16);

      // Floating shattered stone monoliths with red fissures
      const monoliths = [
        { x: w * 0.07, y: h * 0.25, mw: 34, mh: 58 },
        { x: w * 0.38, y: h * 0.19, mw: 40, mh: 68 },
        { x: w * 0.33, y: h * 0.47, mw: 28, mh: 46 },
      ];
      for (const m of monoliths) {
        bgCtx.fillStyle = '#18181D';
        bgCtx.strokeStyle = '#3F3F46';
        bgCtx.lineWidth = 1.5;
        bgCtx.fillRect(m.x, m.y, m.mw, m.mh);
        bgCtx.strokeRect(m.x, m.y, m.mw, m.mh);
        bgCtx.strokeStyle = 'rgba(255, 30, 66, 0.55)';
        bgCtx.beginPath();
        bgCtx.moveTo(m.x + 5, m.y + 12);
        bgCtx.lineTo(m.x + m.mw * 0.55, m.y + m.mh * 0.48);
        bgCtx.lineTo(m.x + m.mw * 0.35, m.y + m.mh - 8);
        bgCtx.stroke();
      }

      // Heavy pixel chains hanging from citadel ceiling
      const chainXs = [w * 0.09, w * 0.14, w * 0.32, w * 0.44];
      chainXs.forEach((cx, ci) => {
        const len = h * (0.28 + (ci % 2) * 0.15);
        bgCtx.fillStyle = '#27272A';
        for (let cy = 0; cy < len; cy += 12) {
          bgCtx.fillRect(cx - 3, cy, 6, 8);
          bgCtx.fillStyle = '#3F3F46';
          bgCtx.fillRect(cx - 1.5, cy + 7, 3, 6);
          bgCtx.fillStyle = '#27272A';
        }
      });

      // Corrupted battlements ledge where Null's legion patrols
      const citFloorY = h * 0.72;
      bgCtx.fillStyle = '#141418';
      bgCtx.fillRect(0, citFloorY, w * 0.54, h - citFloorY);
      bgCtx.fillStyle = '#27272A';
      for (let bx = 12; bx < w * 0.48; bx += 42) {
        bgCtx.fillRect(bx, citFloorY - 12, 24, 12);
      }
      bgCtx.fillStyle = '#FF1E42';
      bgCtx.fillRect(0, citFloorY, w * 0.54, 4);
      bgCtx.restore();

      // =====================================================================
      // BOTTOM-RIGHT: EMERALD MIVRA SANCTUARY
      // =====================================================================
      bgCtx.save();
      bgCtx.beginPath();
      bgCtx.moveTo(splitTopX, 0);
      bgCtx.lineTo(w, 0);
      bgCtx.lineTo(w, h);
      bgCtx.lineTo(splitBotX, h);
      bgCtx.closePath();
      bgCtx.clip();

      const emGrad = bgCtx.createLinearGradient(w * 0.42, 0, w, h);
      emGrad.addColorStop(0, '#04120D');
      emGrad.addColorStop(0.5, '#08291F');
      emGrad.addColorStop(1, '#0C4634');
      bgCtx.fillStyle = emGrad;
      bgCtx.fillRect(0, 0, w, h);

      // Distant MIVRA constellation geometry in emerald-midnight sky
      const cX = w * 0.78;
      const cY = h * 0.22;
      bgCtx.strokeStyle = 'rgba(0, 184, 124, 0.22)';
      bgCtx.lineWidth = 1.4;
      bgCtx.beginPath();
      bgCtx.moveTo(cX, cY - 52);
      bgCtx.lineTo(cX - 38, cY - 10);
      bgCtx.lineTo(cX, cY + 46);
      bgCtx.lineTo(cX + 38, cY - 10);
      bgCtx.closePath();
      bgCtx.moveTo(cX, cY - 52);
      bgCtx.lineTo(cX, cY + 46);
      bgCtx.stroke();
      const stars = [
        [cX, cY - 52],
        [cX - 38, cY - 10],
        [cX, cY + 46],
        [cX + 38, cY - 10],
        [cX, cY - 4],
      ];
      for (const [sx, sy] of stars) {
        bgCtx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        bgCtx.fillRect(sx - 2, sy - 2, 4, 4);
      }

      // Mid-ground rolling sanctuary hills
      bgCtx.fillStyle = '#0A3527';
      bgCtx.beginPath();
      bgCtx.moveTo(w * 0.32, h);
      bgCtx.quadraticCurveTo(w * 0.56, h * 0.54, w * 0.84, h * 0.65);
      bgCtx.lineTo(w, h * 0.55);
      bgCtx.lineTo(w, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Carved Ancient Stone MIVRA Arch & Crumbling Temple Pillars etched with split-leaf runes
      const archX = w * 0.84;
      const archBaseY = h * 0.76;
      bgCtx.fillStyle = '#11251E';
      bgCtx.strokeStyle = 'rgba(0, 184, 124, 0.35)';
      bgCtx.lineWidth = 2;
      // Left & right carved arch piers
      bgCtx.fillRect(archX - 54, archBaseY - 118, 20, 118);
      bgCtx.strokeRect(archX - 54, archBaseY - 118, 20, 118);
      bgCtx.fillRect(archX + 34, archBaseY - 118, 20, 118);
      bgCtx.strokeRect(archX + 34, archBaseY - 118, 20, 118);
      // Stone arch span
      bgCtx.beginPath();
      bgCtx.arc(archX, archBaseY - 116, 44, Math.PI, 0);
      bgCtx.lineWidth = 14;
      bgCtx.strokeStyle = '#152F26';
      bgCtx.stroke();
      bgCtx.lineWidth = 2;
      bgCtx.strokeStyle = '#00B87C';
      bgCtx.stroke();

      // Crumbling rune-etched temple pillar near center-right
      const pilX = w * 0.64;
      const pilTop = h * 0.56;
      bgCtx.fillStyle = '#122921';
      bgCtx.fillRect(pilX, pilTop, 26, h - pilTop);
      bgCtx.strokeStyle = 'rgba(0, 184, 124, 0.42)';
      bgCtx.lineWidth = 1.6;
      for (let ry = pilTop + 18; ry < h * 0.74; ry += 26) {
        bgCtx.beginPath();
        bgCtx.moveTo(pilX + 13, ry - 6);
        bgCtx.lineTo(pilX + 19, ry);
        bgCtx.lineTo(pilX + 13, ry + 6);
        bgCtx.lineTo(pilX + 7, ry);
        bgCtx.closePath();
        bgCtx.stroke();
      }

      // Ancient stone lantern posts flanking the Sanctuary path
      const lanterns = [
        { lx: w * 0.605, ly: h * 0.82 },
        { lx: w * 0.945, ly: h * 0.755 },
      ];
      for (const { lx, ly } of lanterns) {
        bgCtx.fillStyle = '#18181B';
        bgCtx.fillRect(lx - 3, ly - 58, 6, 58);
        bgCtx.fillRect(lx - 14, ly - 60, 18, 5);
        bgCtx.fillStyle = '#27272A';
        bgCtx.strokeStyle = '#00B87C';
        bgCtx.lineWidth = 1.5;
        bgCtx.fillRect(lx - 18, ly - 54, 12, 16);
        bgCtx.strokeRect(lx - 18, ly - 54, 12, 16);
        bgCtx.fillStyle = 'rgba(255, 245, 210, 0.94)';
        bgCtx.fillRect(lx - 15, ly - 50, 6, 9);
      }

      // Lush foreground mossy stone ledges & emerald hills
      bgCtx.fillStyle = '#0A3E2D';
      bgCtx.beginPath();
      bgCtx.moveTo(w * 0.36, h);
      bgCtx.quadraticCurveTo(w * 0.68, h * 0.69, w, h * 0.76);
      bgCtx.lineTo(w, h);
      bgCtx.closePath();
      bgCtx.fill();

      // Subtle emerald moss rim tracing the hillside ridge
      bgCtx.strokeStyle = 'rgba(0, 184, 124, 0.55)';
      bgCtx.lineWidth = 3;
      bgCtx.beginPath();
      bgCtx.moveTo(w * 0.42, h * 0.92);
      bgCtx.quadraticCurveTo(w * 0.68, h * 0.69, w, h * 0.76);
      bgCtx.stroke();

      // Carved mossy ledges for Dot & Mero
      const dotLedgeY = h * 0.76;
      bgCtx.fillStyle = '#122A22';
      bgCtx.fillRect(w * 0.71, dotLedgeY, w * 0.14, h - dotLedgeY);
      bgCtx.fillStyle = '#00B87C';
      bgCtx.fillRect(w * 0.71, dotLedgeY, w * 0.14, 7);

      const meroStepY = h * 0.79;
      bgCtx.fillStyle = '#153329';
      bgCtx.fillRect(w * 0.63, meroStepY, w * 0.10, h - meroStepY);
      bgCtx.fillStyle = '#00B87C';
      bgCtx.fillRect(w * 0.63, meroStepY, w * 0.10, 6);
      bgCtx.restore();

      // =====================================================================
      // LUMINOUS DIAGONAL RIFT SEAM
      // =====================================================================
      bgCtx.save();
      bgCtx.strokeStyle = 'rgba(255, 30, 66, 0.32)';
      bgCtx.lineWidth = 10;
      bgCtx.beginPath();
      bgCtx.moveTo(splitTopX - 4, 0);
      bgCtx.lineTo(splitBotX - 4, h);
      bgCtx.stroke();

      bgCtx.strokeStyle = 'rgba(0, 184, 124, 0.35)';
      bgCtx.lineWidth = 10;
      bgCtx.beginPath();
      bgCtx.moveTo(splitTopX + 4, 0);
      bgCtx.lineTo(splitBotX + 4, h);
      bgCtx.stroke();

      bgCtx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      bgCtx.lineWidth = 2.5;
      bgCtx.beginPath();
      bgCtx.moveTo(splitTopX, 0);
      bgCtx.lineTo(splitBotX, h);
      bgCtx.stroke();
      bgCtx.restore();
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawStaticBg();
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;
    const start = performance.now();

    const render = (now: number) => {
      if (now - lastDraw < 30) {
        if (!settingsOpen) rafId = requestAnimationFrame(render);
        return;
      }
      lastDraw = now;
      const t = (now - start) / 1000;

      ctx.drawImage(bgCanvas, 0, 0, w, h);

      const splitTopX = w * 0.62;
      const splitBotX = w * 0.38;
      const heroScale = Math.max(0.72, Math.min(1.15, h / 540));
      const fScale = Math.max(0.75, Math.min(1.18, h / 520));

      // 1. Twinkling sky star-pixels & warm lantern halos (Sanctuary side)
      for (let i = 0; i < 16; i++) {
        const sx = w * 0.56 + ((i * 67) % (w * 0.42));
        const sy = 18 + ((i * 41) % (h * 0.44));
        const tw = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.1 + i * 1.4));
        ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
        ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
      }

      const lanternHaloPulse = 0.19 + Math.sin(t * 4.5) * 0.05;
      for (const { lx, ly } of [
        { lx: w * 0.605, ly: h * 0.82 },
        { lx: w * 0.945, ly: h * 0.755 },
      ]) {
        ctx.fillStyle = `rgba(0, 184, 124, ${lanternHaloPulse.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(lx - 12, ly - 46, 38, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Tearing Red 404 Glitch Lightning (Citadel side)
      const lightningFlash = Math.sin(t * 2.4) > 0.65 || Math.sin(t * 7.3) > 0.88;
      if (lightningFlash) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 30, 66, 0.75)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(w * 0.18, 0);
        ctx.lineTo(w * 0.21, h * 0.14);
        ctx.lineTo(w * 0.17, h * 0.21);
        ctx.lineTo(w * 0.22, h * 0.30);
        ctx.stroke();

        ctx.font = '900 18px "JetBrains Mono", monospace';
        ctx.fillStyle = 'rgba(255, 30, 66, 0.82)';
        ctx.fillText('404', w * 0.08, h * 0.16);
        ctx.restore();
      }

      // 3. Drifting glitch pixels (left) & emerald/white motes (right)
      for (let i = 0; i < 18; i++) {
        const px = (i * 53 + t * 22) % (w * 0.44);
        const py = ((i * 39 + Math.sin(t * 1.5 + i) * 18) % (h * 0.82)) + 20;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 30, 66, 0.52)' : 'rgba(113, 113, 122, 0.35)';
        ctx.fillRect(px, py, 4.5, 4.5);

        const ex = w * 0.54 + ((i * 47 + t * 18) % (w * 0.44));
        const ey = h * 0.15 + ((i * 37 + Math.cos(t * 1.4 + i) * 20) % (h * 0.72));
        ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(0,184,124,0.58)';
        ctx.fillRect(ex, ey, 4.5, 4.5);
      }

      // 4. King Null + Stolen Purple Particle Energy Core + His Legion (Top-Left)
      const nullX = w * 0.21;
      const nullY = h * 0.36;
      drawKingNull(ctx, nullX, nullY, 76 * heroScale, t);

      // Stolen Purple Particle (#A855F7) crackling inside a dark red core beside King Null
      const coreX = nullX + 62 * heroScale;
      const coreY = nullY - 10 * heroScale + Math.sin(t * 3.1) * 5;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 30, 66, 0.26)';
      ctx.beginPath();
      ctx.arc(coreX, coreY, 22 * heroScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FF1E42';
      ctx.lineWidth = 2;
      ctx.strokeRect(coreX - 13 * heroScale, coreY - 13 * heroScale, 26 * heroScale, 26 * heroScale);
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(coreX - 7 * heroScale, coreY - 7 * heroScale, 14 * heroScale, 14 * heroScale);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(coreX - 2.5 * heroScale, coreY - 2.5 * heroScale, 5 * heroScale, 5 * heroScale);
      ctx.restore();

      const citFloorY = h * 0.72;
      const patrolOffset = Math.sin(t * 1.2) * (w * 0.035);
      drawGlitchCube(
        ctx,
        w * 0.06 + patrolOffset,
        citFloorY - 40 * heroScale,
        40 * heroScale,
        40 * heroScale,
        Math.cos(t * 1.2) >= 0 ? 1 : -1,
        0,
        t
      );
      drawArmoredGuard(
        ctx,
        w * 0.24 - patrolOffset * 0.7,
        citFloorY - 46 * heroScale,
        46 * heroScale,
        46 * heroScale,
        Math.cos(t * 1.2) >= 0 ? -1 : 1,
        2,
        0
      );
      drawSpikeBlock(ctx, w * 0.15, citFloorY - 44 * heroScale, 44 * heroScale, 44 * heroScale);

      // 5. Lush Swaying Foreground Sanctuary Grass, Split-Leaf Ferns & Blossoms anchored to hill curve & ledges
      const dotLedgeY = h * 0.76;
      const hillYAtX = (gx: number) => {
        if (gx >= w * 0.71 && gx <= w * 0.85) return dotLedgeY;
        if (gx >= w * 0.63 && gx <= w * 0.73) return h * 0.79;
        // Exact quadratic Bezier y along P0(0.36w, h), P1(0.68w, 0.69h), P2(w, 0.76h)
        const u = Math.max(0, Math.min(1, (gx - w * 0.36) / (w * 0.64)));
        return (1 - u) * (1 - u) * h + 2 * (1 - u) * u * (h * 0.69) + u * u * (h * 0.76);
      };

      for (let gx = w * 0.48; gx < w - 10; gx += 16) {
        const hy = hillYAtX(gx);
        if (hy > h - 6) continue;
        const sway = Math.sin(t * 2.4 + gx * 0.045) * 4.2;
        const gh = 11 + (Math.round(gx * 0.7) % 10);
        // Primary emerald blade rooted into curve
        ctx.strokeStyle = Math.round(gx) % 2 === 0 ? '#00B87C' : '#10B981';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(gx, hy + 4);
        ctx.quadraticCurveTo(gx + sway * 0.4, hy - gh * 0.55, gx + sway, hy - gh);
        ctx.stroke();

        // Companion curved secondary blade for natural lush cluster
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(gx + 3, hy + 4);
        ctx.quadraticCurveTo(gx + 5 + sway * 0.35, hy - gh * 0.38, gx + 6 + sway * 0.8, hy - gh * 0.72);
        ctx.stroke();

        // Glowing white & emerald blossoms
        if (Math.round(gx / 16) % 3 === 0) {
          ctx.fillStyle = 'rgba(0, 184, 124, 0.32)';
          ctx.beginPath();
          ctx.arc(gx + sway, hy - gh - 2, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(gx + sway, hy - gh - 2, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#00B87C';
          ctx.fillRect(gx + sway - 1, hy - gh - 3, 2, 2);
        }
      }

      // 6. The 4 Friends in Heroic Idle Poses (Sanctuary side)
      const archX = w * 0.84;
      const archTopY = h * 0.76 - 156 * fScale;
      drawRafif(ctx, archX + 6, archTopY, fScale * 1.0, t);
      drawMiv(ctx, w * 0.895, h * 0.768 - 10, fScale * 0.96, t, false);
      drawMero(ctx, w * 0.678, h * 0.79, fScale * 0.98, t);

      const dotX = w * 0.76;
      const dotY = dotLedgeY - 56 * fScale;
      const dotBlinking = (t * 0.35) % 1 > 0.955;
      drawDot(ctx, {
        x: dotX,
        y: dotY,
        w: 38 * fScale,
        h: 56 * fScale,
        facing: -1,
        resolvedEyes: true,
        blinking: dotBlinking,
        time: t,
        cloakId: equippedCloak,
      });

      // Drifting radiant purple (~75%) + white (~25%) square pixels from Dot's scarf tail
      const dotTrailPalette = ['#A855F7', '#C084FC', '#9333EA', '#FFFFFF'];
      for (let pi = 0; pi < 4; pi++) {
        const phase = (t * 0.85 + pi * 0.25) % 1;
        const px = dotX + (44 + phase * 26) * fScale;
        const py = dotY + (22 + Math.sin(t * 4.5 + pi * 1.4) * 5 - phase * 6) * fScale;
        ctx.globalAlpha = 1 - phase * 0.85;
        ctx.fillStyle = dotTrailPalette[pi];
        ctx.fillRect(px, py, 4.2 * fScale, 4.2 * fScale);
      }
      ctx.globalAlpha = 1;

      // 7. Diagonal Rift Clash Sparks
      for (let i = 0; i < 12; i++) {
        const ratio = (i / 12 + t * 0.08) % 1;
        const sx = splitTopX + (splitBotX - splitTopX) * ratio + Math.sin(t * 3.8 + i) * 7;
        const sy = h * ratio;
        ctx.fillStyle = i % 3 === 0 ? '#FFFFFF' : i % 3 === 1 ? '#00B87C' : '#FF1E42';
        ctx.fillRect(sx - 3, sy - 3, 5.5, 5.5);
      }

      // 8. Subtle Dark Foreground Corner Silhouettes (Hollow Knight-style framing)
      ctx.fillStyle = 'rgba(5, 6, 8, 0.88)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.14, 0);
      ctx.lineTo(w * 0.09, 28);
      ctx.lineTo(w * 0.03, 52);
      ctx.lineTo(0, 74);
      ctx.closePath();
      ctx.fill();
      for (let vi = 0; vi < 4; vi++) {
        const vx = w - 30 - vi * 46;
        const vLen = 32 + (vi % 2) * 20;
        const vSway = Math.sin(t * 1.9 + vi) * 4;
        ctx.beginPath();
        ctx.moveTo(vx - 3, 0);
        ctx.quadraticCurveTo(vx + vSway, vLen * 0.6, vx + vSway * 1.3, vLen);
        ctx.lineTo(vx + vSway * 1.3 + 3, vLen);
        ctx.lineTo(vx + 3, 0);
        ctx.closePath();
        ctx.fill();
      }
      // Curved sweeping foreground grass tufts in bottom corners
      for (let bi = 0; bi < 8; bi++) {
        const bx = bi < 4 ? 14 + bi * 34 : w - 18 - (bi - 4) * 34;
        const bh = 24 + (bi % 3) * 11;
        const bSway = Math.sin(t * 2.2 + bi) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 12, h);
        ctx.quadraticCurveTo(bx - 2 + bSway * 0.5, h - bh * 0.6, bx + bSway, h - bh);
        ctx.quadraticCurveTo(bx + 6 + bSway * 0.3, h - bh * 0.5, bx + 12, h);
        ctx.closePath();
        ctx.fill();
      }

      if (!settingsOpen) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [settingsOpen, equippedCloak]);

  return (
    <div
      className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#09090B]"
      data-testid="main-menu"
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

      {/* Centered glass title card + action buttons */}
      <div className="relative z-10 flex flex-col items-center justify-center rounded-3xl bg-[#09090B]/82 px-10 py-8 shadow-2xl ring-1 ring-white/12">
        <div className="mb-2 h-16 w-16 overflow-hidden rounded-2xl shadow-lg ring-1 ring-white/15">
          <img
            src="/mivra-quest-icon.png"
            alt="MIVRA Quest"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="font-display text-4xl font-black tracking-tight text-white sm:text-5xl">
          MIVRA <span className="text-[#00B87C]">Quest</span>
        </h1>
        <p className="mt-1 text-sm font-semibold text-zinc-300">
          استعد ألوان العالم وأرواح الرفاق
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="flex min-w-[152px] cursor-pointer items-center justify-center gap-2.5 rounded-2xl bg-[#00B87C] px-7 py-3.5 text-lg font-black text-[#09090B] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>اللعب</span>
          </button>

          {bossRushUnlocked && onBossRush && (
            <button
              type="button"
              onClick={onBossRush}
              className="flex min-w-[152px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#FFB800]/55 bg-gradient-to-l from-[#A855F7]/25 to-[#FFB800]/20 px-5 py-3.5 text-base font-black text-[#FFB800] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.97]"
            >
              <Crown className="h-5 w-5" />
              <span>ساحة الزعماء</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex min-w-[144px] cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/15 bg-zinc-900/90 px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-zinc-800 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#00B87C]"
          >
            <Settings className="h-5 w-5 text-zinc-300" />
            <span>الإعدادات</span>
          </button>
        </div>
      </div>
    </div>
  );
};
