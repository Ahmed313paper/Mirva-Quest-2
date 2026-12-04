import {
  drawArmoredGuard,
  drawBossCrimsonStamp,
  drawBossCubeWarden,
  drawBossInkMonolith,
  drawBossKingNull,
  drawDot,
  drawGlitchCube,
  drawMero,
  drawMiniBossCrimsonShears,
  drawMiniBossInkStalker,
  drawMiniBossThornedCharger,
  drawMiv,
  drawMiniBossNullSentinel,
  drawRafif,
  drawSpikeBlock,
} from './characters';
import {
  BossProjectile,
  CloakId,
  ColorWave,
  CompanionAbility,
  DotPlayer,
  Particle,
  PerformanceMode,
  RuntimeBoss,
  RuntimeCrate,
  RuntimeEnemy,
  RuntimeInkDrop,
  RuntimeLaser,
  RuntimePendulum,
  RuntimePixel,
  RuntimePlate,
  RuntimePlatform,
  RuntimeSeesaw,
  RuntimeSkyRift,
  RuntimeSpring,
  StageDef,
} from '../types/game';

export interface DotRenderExtras {
  alertFall: boolean;
  sprintFactor: number;
  landingSettle: number;
  shieldBurst: number;
}

export type SpiritMood = 'normal' | 'secret_sense' | 'boss_tension' | 'victory_joy';

export interface RenderWorldState {
  stage: StageDef;
  player: DotPlayer;
  activeCompanion: CompanionAbility;
  platforms: RuntimePlatform[];
  crates: RuntimeCrate[];
  plates: RuntimePlate[];
  seesaws: RuntimeSeesaw[];
  springs: RuntimeSpring[];
  lasers: RuntimeLaser[];
  inkDrops: RuntimeInkDrop[];
  pendulums: RuntimePendulum[];
  skyRifts: RuntimeSkyRift[];
  projectiles: BossProjectile[];
  pixels: RuntimePixel[];
  enemies: RuntimeEnemy[];
  boss: RuntimeBoss | null;
  activatedCheckpoints: Set<string>;
  activatedLoreStones?: Set<string>;
  activeLore?: { id: string; titleAr: string; textAr: string } | null;
  spiritMood?: SpiritMood;
  spiritTarget?: { x: number; y: number } | null;
  purpleScarfUnlocked?: boolean;
  equippedCloak?: CloakId;
  performanceMode?: PerformanceMode;
  particles: Particle[];
  colorWaves: ColorWave[];
  restoredZones: Array<{ x: number; y: number; radius: number }>;
  cameraX: number;
  cameraY: number;
  shakeX: number;
  shakeY: number;
  time: number;
  extraCheckpoints: boolean;
  bossCageBroken: boolean;
  isBossRush?: boolean;
  dotExtras?: DotRenderExtras;
}

const skyCache = new Map<string, CanvasGradient>();

function getThemedSkyGradient(
  ctx: CanvasRenderingContext2D,
  viewH: number,
  worldId: number,
  restored: boolean
): CanvasGradient {
  const key = `${worldId}-${viewH}-${restored ? 'r' : 'd'}`;
  const hit = skyCache.get(key);
  if (hit) return hit;

  const g = ctx.createLinearGradient(0, 0, 0, viewH);
  if (worldId === 2) {
    g.addColorStop(0, '#0A0507');
    g.addColorStop(0.55, restored ? '#1A080E' : '#12080B');
    g.addColorStop(1, restored ? '#2B0B15' : '#1A0C12');
  } else if (worldId === 3) {
    g.addColorStop(0, '#040712');
    g.addColorStop(0.55, restored ? '#09152E' : '#071022');
    g.addColorStop(1, restored ? '#0F2B5C' : '#0B1730');
  } else if (worldId === 4) {
    g.addColorStop(0, '#060508');
    g.addColorStop(0.55, restored ? '#221707' : '#170811');
    g.addColorStop(1, restored ? '#33230A' : '#240815');
  } else {
    // Deep OLED twilight sky (#050807 to #0B1914)
    g.addColorStop(0, '#050807');
    g.addColorStop(0.55, restored ? '#091A14' : '#0B0F10');
    g.addColorStop(1, restored ? '#0B1914' : '#13161B');
  }
  skyCache.set(key, g);
  return g;
}

function getWorldAccent(worldId: number): string {
  if (worldId === 2) return '#E60026';
  if (worldId === 3) return '#2563EB';
  if (worldId === 4) return '#FFB800';
  return '#00B87C';
}

function getWorldAccentSoft(worldId: number): string {
  if (worldId === 2) return 'rgba(230, 0, 38, ';
  if (worldId === 3) return 'rgba(37, 99, 235, ';
  if (worldId === 4) return 'rgba(255, 184, 0, ';
  return 'rgba(0, 184, 124, ';
}

function isNearRestoredZone(
  wx: number,
  wy: number,
  ww: number,
  wh: number,
  zones: Array<{ x: number; y: number; radius: number }>,
  waves: ColorWave[]
): boolean {
  const cx = wx + ww * 0.5;
  const cy = wy + wh * 0.5;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = cx - z.x;
    const dy = cy - z.y;
    const r = z.radius + Math.max(ww, wh) * 0.45;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    if (!w.active) continue;
    const dx = cx - w.x;
    const dy = cy - w.y;
    const r = w.radius + 36;
    if (dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}

function isPointRestored(
  wx: number,
  wy: number,
  zones: Array<{ x: number; y: number; radius: number }>,
  waves: ColorWave[]
): boolean {
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dx = wx - z.x;
    const dy = wy - z.y;
    if (dx * dx + dy * dy <= z.radius * z.radius) return true;
  }
  for (let i = 0; i < waves.length; i++) {
    const w = waves[i];
    if (!w.active) continue;
    const dx = wx - w.x;
    const dy = wy - w.y;
    if (dx * dx + dy * dy <= w.radius * w.radius) return true;
  }
  return false;
}

function drawSplitLeafMotif(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  leftColor: string,
  rightColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(-size * 0.85, -size * 0.15, 0, size);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.85, -size * 0.15, 0, size);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawStoneLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  restored: boolean,
  accent: string,
  softPrefix: string,
  time: number
) {
  ctx.save();
  // Post
  ctx.fillStyle = '#18181B';
  ctx.fillRect(x - 3, y - 42, 6, 42);
  ctx.fillStyle = '#27272A';
  ctx.fillRect(x - 8, y - 46, 16, 6);
  ctx.fillRect(x - 6, y - 8, 12, 8);

  // Lantern housing
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = restored ? accent : '#3F3F46';
  ctx.lineWidth = 1.5;
  ctx.fillRect(x - 7, y - 62, 14, 16);
  ctx.strokeRect(x - 7, y - 62, 14, 16);

  // Roof cap
  ctx.fillStyle = '#27272A';
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 62);
  ctx.lineTo(x, y - 71);
  ctx.lineTo(x + 11, y - 62);
  ctx.closePath();
  ctx.fill();

  // Warm glowing halo when restored
  const flicker = 0.88 + Math.sin(time * 5.2 + x * 0.05) * 0.12;
  if (restored) {
    ctx.fillStyle = `${softPrefix}${(0.15 * flicker).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y - 54, 38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 245, 210, 0.92)';
    ctx.fillRect(x - 4, y - 58, 8, 9);
  } else {
    ctx.fillStyle = 'rgba(255, 30, 66, 0.25)';
    ctx.fillRect(x - 3, y - 57, 6, 7);
  }
  ctx.restore();
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  state: RenderWorldState,
  viewW: number,
  viewH: number
) {
  const { stage, player, time, cameraX, cameraY, shakeX, shakeY, restoredZones } = state;
  const worldId = stage.worldId;
  const worldAccent = getWorldAccent(worldId);
  const softAccent = getWorldAccentSoft(worldId);
  const isBalanced = state.performanceMode === 'balanced';
  const ambientStep = isBalanced ? 2 : 1;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // =========================================================================
  // LAYER 1: Deep OLED Twilight Sky + Twinkling Pixel Stars
  // =========================================================================
  const restoredFactor = Math.min(1, restoredZones.length / 8);
  ctx.fillStyle = getThemedSkyGradient(ctx, viewH, worldId, restoredFactor > 0.35);
  ctx.fillRect(0, 0, viewW, viewH);

  for (let i = 0; i < 34; i += ambientStep) {
    const sx = (((i * 157 + 23 - cameraX * 0.04) % (viewW + 40)) + viewW + 40) % (viewW + 40) - 20;
    const sy = ((i * 73 + 17) % Math.max(120, viewH * 0.56));
    const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(time * (1.2 + (i % 4) * 0.4) + i * 1.9));
    ctx.fillStyle =
      i % 6 === 0
        ? `${softAccent}${(twinkle * 0.65).toFixed(2)})`
        : `rgba(255, 255, 255, ${(twinkle * 0.55).toFixed(2)})`;
    const sz = i % 5 === 0 ? 3 : 2;
    ctx.fillRect(sx, sy, sz, sz);
  }

  // Soft radial color restoration pools
  for (let i = 0; i < restoredZones.length; i++) {
    const z = restoredZones[i];
    const sx = z.x - cameraX;
    const sy = z.y - cameraY;
    if (sx + z.radius < -40 || sx - z.radius > viewW + 40) continue;
    ctx.fillStyle = `${softAccent}0.08)`;
    ctx.beginPath();
    ctx.arc(sx, sy, z.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // World 4 pulsing crimson 404 glitch tears & crackling Purple Particle (#A855F7) sky arcs
  if (worldId === 4) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const tx = (((i * 390 + 90 - cameraX * 0.08) % (viewW + 260)) + viewW + 260) % (viewW + 260) - 130;
      const ty = viewH * (0.14 + (i % 3) * 0.11);
      const pulse = 0.45 + 0.45 * Math.sin(time * 4.5 + i * 1.7);
      ctx.strokeStyle = `rgba(255, 30, 66, ${(pulse * 0.52).toFixed(2)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(tx - 24, ty);
      ctx.lineTo(tx - 6, ty - 14);
      ctx.lineTo(tx + 8, ty + 10);
      ctx.lineTo(tx + 28, ty - 6);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 30, 66, ${(pulse * 0.45).toFixed(2)})`;
      ctx.font = '800 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('404', tx + 2, ty - 16);

      // Crackling purple particle lightning arc
      ctx.strokeStyle = `rgba(168, 85, 247, ${(0.25 + pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(tx, ty + 6);
      ctx.lineTo(tx + Math.sin(time * 16 + i) * 10, ty + 38);
      ctx.lineTo(tx - 8, ty + 64);
      ctx.stroke();
    }
    ctx.restore();
  }

  // =========================================================================
  // LAYER 2: Colossal World-Themed Architectural Silhouettes
  // =========================================================================
  if (worldId === 2) {
    // Colossal leaning architectural drafting sheets & towering Gothic manuscript pillars in crimson mist
    for (let i = 0; i < 6; i++) {
      const px = (((i * 330 - cameraX * 0.14) % (viewW + 320)) + viewW + 320) % (viewW + 320) - 160;
      const py = viewH * 0.14 + (i % 3) * 34;
      ctx.save();
      ctx.translate(px + 60, py + 110);
      ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.08);
      ctx.fillStyle = restoredFactor > 0.25 ? 'rgba(230, 0, 38, 0.08)' : 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(-55, -110, 110, 220);
      ctx.strokeStyle = 'rgba(230, 0, 38, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-55, -110, 110, 220);
      // Gothic pointed manuscript arch window
      ctx.fillStyle = '#0D0608';
      ctx.beginPath();
      ctx.moveTo(-24, 15);
      ctx.lineTo(-24, -42);
      ctx.quadraticCurveTo(0, -76, 24, -42);
      ctx.lineTo(24, 15);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (worldId === 3) {
    // Monumental sunken calligraphy arches & distant glowing blue ink waterfalls
    for (let i = 0; i < 5; i++) {
      const ax = (((i * 360 - cameraX * 0.14) % (viewW + 340)) + viewW + 340) % (viewW + 340) - 170;
      ctx.fillStyle = 'rgba(9, 21, 46, 0.72)';
      ctx.fillRect(ax - 120, viewH * 0.22, 26, viewH * 0.78);
      ctx.fillRect(ax + 94, viewH * 0.22, 26, viewH * 0.78);
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.22)';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(ax, viewH * 0.34, 108, Math.PI, 0);
      ctx.stroke();

      // Distant glowing blue ink waterfall streaming down center
      const fallOffset = (time * 90 + i * 35) % 48;
      ctx.fillStyle = 'rgba(37, 99, 235, 0.14)';
      ctx.fillRect(ax - 22, viewH * 0.24, 44, viewH * 0.76);
      ctx.fillStyle = 'rgba(96, 165, 250, 0.22)';
      for (let fy = viewH * 0.25 + fallOffset; fy < viewH; fy += 48) {
        ctx.fillRect(ax - 10, fy, 4, 24);
        ctx.fillRect(ax + 6, fy + 12, 3, 18);
      }
    }
  } else if (worldId === 4) {
    // Colossal celestial Solar-Gold (#FFB800) clockwork towers & floating fractured monoliths
    for (let i = 0; i < 5; i++) {
      const tx = (((i * 360 - cameraX * 0.14) % (viewW + 340)) + viewW + 340) % (viewW + 340) - 170;
      const topY = viewH * 0.14 + (i % 3) * 34;
      ctx.fillStyle = restoredFactor > 0.25 ? 'rgba(42, 30, 9, 0.72)' : 'rgba(24, 14, 22, 0.78)';
      ctx.fillRect(tx, topY, 82, viewH - topY);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx, topY, 82, viewH - topY);
      // Pointed spire crown
      ctx.beginPath();
      ctx.moveTo(tx - 10, topY);
      ctx.lineTo(tx + 41, topY - 38);
      ctx.lineTo(tx + 92, topY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 184, 0, 0.08)';
      ctx.fill();
      ctx.stroke();

      // Floating fractured monoliths
      const floatY = topY + 34 + Math.sin(time * 1.4 + i) * 9;
      ctx.fillStyle = 'rgba(168, 85, 247, 0.14)';
      ctx.fillRect(tx + 126, floatY, 24, 52);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.25)';
      ctx.strokeRect(tx + 126, floatY, 24, 52);
    }
  } else {
    const ridgeColor = restoredFactor > 0.3 ? '#0B231B' : '#14171B';

    ctx.fillStyle = ridgeColor;
    ctx.beginPath();
    ctx.moveTo(0, viewH);
    for (let sx = -60; sx <= viewW + 140; sx += 110) {
      const wx = sx + cameraX * 0.14;
      const peak = viewH * 0.52 + Math.sin(wx * 0.0038) * 56 + Math.cos(wx * 0.009) * 20;
      ctx.lineTo(sx, peak);
    }
    ctx.lineTo(viewW, viewH);
    ctx.closePath();
    ctx.fill();

    // Faint Colossal Temple Towers & Obelisks in mist
    for (let i = 0; i < 5; i++) {
      const tx = (((i * 380 - cameraX * 0.16) % (viewW + 340)) + viewW + 340) % (viewW + 340) - 170;
      const tw = 74 + (i % 2) * 26;
      const topY = viewH * 0.18 + (i % 3) * 38;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
      ctx.fillRect(tx, topY, tw, viewH - topY);
      ctx.fillStyle = `${softAccent}0.08)`;
      ctx.fillRect(tx + tw * 0.48, topY + 26, 4, 48);
      ctx.beginPath();
      ctx.moveTo(tx - 8, topY);
      ctx.lineTo(tx + tw / 2, topY - 26);
      ctx.lineTo(tx + tw + 8, topY);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fill();
    }
  }

  // =========================================================================
  // LAYER 3: Mid-Ground Bookshelves, Origami Arches, Sunken Arches & Spire Rings
  // =========================================================================
  if (worldId === 2) {
    // Suspended stone bookshelves, giant folded origami arches & fluttering parchment banners
    for (let i = 0; i < 5; i++) {
      const ax = (((i * 350 - cameraX * 0.28) % (viewW + 300)) + viewW + 300) % (viewW + 300) - 150;
      const shelfY = viewH * 0.3 + (i % 2) * 44;

      // Suspended stone bookshelf
      ctx.fillStyle = 'rgba(28, 12, 18, 0.72)';
      ctx.fillRect(ax, shelfY, 108, 124);
      ctx.strokeStyle = 'rgba(230, 0, 38, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(ax, shelfY, 108, 124);
      for (let row = 0; row < 3; row++) {
        const ry = shelfY + 34 + row * 36;
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(ax + 6, ry, 96, 4);
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = b % 2 === 0 ? 'rgba(230,0,38,0.25)' : 'rgba(244,244,245,0.12)';
          ctx.fillRect(ax + 10 + b * 15, ry - 22 + (b % 3) * 3, 10, 22 - (b % 3) * 3);
        }
      }

      // Giant folded origami arch & fluttering crimson parchment banner
      const archX = ax + 175;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.beginPath();
      ctx.moveTo(archX - 54, viewH);
      ctx.lineTo(archX - 54, viewH * 0.42);
      ctx.lineTo(archX, viewH * 0.26);
      ctx.lineTo(archX + 54, viewH * 0.42);
      ctx.lineTo(archX + 54, viewH);
      ctx.closePath();
      ctx.fill();

      const sway = Math.sin(time * 2.8 + i) * 7;
      ctx.fillStyle = restoredFactor > 0.25 ? 'rgba(230, 0, 38, 0.26)' : 'rgba(113, 113, 122, 0.2)';
      ctx.beginPath();
      ctx.moveTo(archX - 10, viewH * 0.34);
      ctx.lineTo(archX + 10, viewH * 0.34);
      ctx.lineTo(archX + 10 + sway, viewH * 0.56);
      ctx.lineTo(archX + sway * 0.8, viewH * 0.52);
      ctx.lineTo(archX - 10 + sway, viewH * 0.56);
      ctx.closePath();
      ctx.fill();
    }
  } else if (worldId === 3) {
    // Mid-ground sunken calligraphy arches + rising luminous ink bubbles
    for (let i = 0; i < 5; i++) {
      const ax = (((i * 340 - cameraX * 0.3) % (viewW + 300)) + viewW + 300) % (viewW + 300) - 150;
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ax, viewH * 0.82, 118, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = 'rgba(11, 22, 51, 0.45)';
      ctx.fillRect(ax - 126, viewH * 0.82, 16, viewH * 0.22);
      ctx.fillRect(ax + 110, viewH * 0.82, 16, viewH * 0.22);

      // Rising luminous ink bubbles in parallax mist
      const by = viewH - ((time * 36 + i * 95) % (viewH * 0.65));
      ctx.strokeStyle = 'rgba(96, 165, 250, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(ax + Math.sin(time * 2 + i) * 14, by, 5 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (worldId === 4) {
    // Rotating giant background Solar-Gold rings, hanging broken chains & corrupted pixel obelisks
    for (let i = 0; i < 5; i++) {
      const sx = (((i * 310 - cameraX * 0.28) % (viewW + 260)) + viewW + 260) % (viewW + 260) - 130;
      const ringY = viewH * 0.32 + (i % 2) * 54;
      ctx.save();
      ctx.translate(sx, ringY);
      ctx.rotate(time * (i % 2 === 0 ? 0.35 : -0.28) + i);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.22)';
      ctx.lineWidth = 5;
      ctx.setLineDash([20, 12]);
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Hanging broken chains
      const chainX = sx + 145;
      for (let c = 0; c < 4; c++) {
        ctx.strokeStyle = 'rgba(161, 161, 170, 0.24)';
        ctx.lineWidth = 2;
        ctx.strokeRect(chainX - 4, c * 18, 8, 12);
      }

      // Corrupted pixel obelisk
      const topY = viewH * 0.42 + (i % 2) * 38;
      ctx.fillStyle = restoredFactor > 0.3 ? 'rgba(255, 184, 0, 0.08)' : 'rgba(255, 30, 66, 0.07)';
      ctx.fillRect(sx - 24, topY, 48, viewH - topY);
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx - 24, topY, 48, viewH - topY);
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const ax = (((i * 330 - cameraX * 0.28) % (viewW + 320)) + viewW + 320) % (viewW + 320) - 160;
      const topY = viewH * 0.52;
      ctx.fillStyle = restoredFactor > 0.25 ? 'rgba(13, 46, 35, 0.55)' : 'rgba(32, 34, 40, 0.55)';
      ctx.fillRect(ax - 12, topY, 24, viewH - topY);
      ctx.fillRect(ax + 118, topY, 24, viewH - topY);
      ctx.fillRect(ax - 22, topY - 14, 174, 18);

      const treeX = ax + 210;
      ctx.fillStyle = restoredFactor > 0.25 ? 'rgba(10, 58, 43, 0.45)' : 'rgba(38, 40, 46, 0.45)';
      ctx.fillRect(treeX - 4, viewH * 0.58, 8, viewH * 0.45);
      drawSplitLeafMotif(
        ctx,
        treeX,
        viewH * 0.53,
        34,
        'rgba(255,255,255,0.06)',
        restoredFactor > 0.25 ? 'rgba(0,184,124,0.16)' : 'rgba(82,82,91,0.16)'
      );
    }
  }

  // Rolling mid-ground silhouette
  ctx.fillStyle =
    worldId === 1
      ? restoredFactor > 0.2 ? 'rgba(0, 184, 124, 0.14)' : 'rgba(55, 58, 66, 0.26)'
      : `${softAccent}0.10)`;
  ctx.beginPath();
  ctx.moveTo(0, viewH);
  for (let sx = -80; sx <= viewW + 140; sx += 110) {
    const wx = sx + cameraX * 0.42;
    const peak = viewH * 0.74 + Math.cos(wx * 0.0065) * 36;
    ctx.lineTo(sx, peak);
  }
  ctx.lineTo(viewW, viewH);
  ctx.closePath();
  ctx.fill();

  // =========================================================================
  // LAYER 4: Diagonal Volumetric God-Rays + Drifting Embers / Paper / Ink Motes
  // =========================================================================
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const rx = (((i * 390 - cameraX * 0.18 + 80) % (viewW + 460)) + viewW + 460) % (viewW + 460) - 220;
    const rayAlpha = (0.036 + 0.015 * Math.sin(time * 0.9 + i * 1.3)) * (0.65 + restoredFactor * 0.55);
    const beamW = 76 + (i % 2) * 34;
    const slant = viewH * 0.46;
    if (worldId === 4) {
      ctx.fillStyle =
        i % 2 === 0
          ? `rgba(255, 184, 0, ${(rayAlpha * 1.15).toFixed(3)})`
          : `rgba(255, 30, 66, ${(rayAlpha * 1.05).toFixed(3)})`;
    } else {
      ctx.fillStyle = i % 2 === 0 && (worldId === 2 || worldId === 3)
        ? `rgba(255, 255, 255, ${(rayAlpha * 0.75).toFixed(3)})`
        : `${softAccent}${rayAlpha.toFixed(3)})`;
    }
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + beamW, 0);
    ctx.lineTo(rx + beamW - slant, viewH);
    ctx.lineTo(rx - slant, viewH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Luminous drifting spores / paper motes / ink sparks / purple spire sparks
  for (let i = 0; i < 20; i += ambientStep) {
    const px = (((i * 177 - cameraX * 0.38 + time * 18) % (viewW + 80)) + viewW + 80) % (viewW + 80) - 40;
    const py = ((i * 89 + Math.sin(time * 1.4 + i) * 26) % (viewH * 0.78)) + 24;
    ctx.fillStyle =
      worldId === 4 && i % 2 === 1
        ? 'rgba(168, 85, 247, 0.48)'
        : i % 4 === 0
          ? 'rgba(255,255,255,0.36)'
          : `${softAccent}${i % 2 === 0 ? '0.42)' : '0.26)'}`;
    if (worldId === 2 && i % 3 === 0) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 1.2 + i);
      ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    } else {
      const sz = i % 3 === 0 ? 4 : 3;
      ctx.fillRect(px, py, sz, sz);
    }
  }

  // =========================================================================
  // WORLD-SPACE GEOMETRY & ENTITIES
  // =========================================================================
  ctx.save();
  ctx.translate(-cameraX, -cameraY);

  // World 3 Multi-Layered Luminous Electric Blue Ink Sea backdrop
  if (worldId === 3) {
    const seaTop = stage.height - 96;
    // Back deeper cobalt wave
    ctx.fillStyle = 'rgba(15, 43, 92, 0.55)';
    ctx.beginPath();
    ctx.moveTo(cameraX - 40, stage.height + 160);
    for (let wx = Math.floor((cameraX - 40) / 40) * 40; wx <= cameraX + viewW + 80; wx += 40) {
      const waveY = seaTop - 10 + Math.sin(wx * 0.02 + time * 2.1 + 1.5) * 8;
      ctx.lineTo(wx, waveY);
    }
    ctx.lineTo(cameraX + viewW + 80, stage.height + 160);
    ctx.closePath();
    ctx.fill();

    // Front luminous Electric Blue wave (#2563EB)
    ctx.fillStyle = 'rgba(37, 99, 235, 0.38)';
    ctx.beginPath();
    ctx.moveTo(cameraX - 40, stage.height + 160);
    for (let wx = Math.floor((cameraX - 40) / 36) * 36; wx <= cameraX + viewW + 80; wx += 36) {
      const waveY = seaTop + Math.sin(wx * 0.026 + time * 3.4) * 7;
      ctx.lineTo(wx, waveY);
    }
    ctx.lineTo(cameraX + viewW + 80, stage.height + 160);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let wx = Math.floor((cameraX - 40) / 36) * 36; wx <= cameraX + viewW + 80; wx += 36) {
      const waveY = seaTop + Math.sin(wx * 0.026 + time * 3.4) * 7;
      if (wx <= cameraX - 20) ctx.moveTo(wx, waveY);
      else ctx.lineTo(wx, waveY);
    }
    ctx.stroke();

    // Rising ink-bubbles & light reflections along ink surface
    for (let bx = Math.floor(cameraX / 130) * 130; bx < cameraX + viewW + 100; bx += 130) {
      const rise = (time * 32 + Math.abs(bx) * 0.3) % 44;
      ctx.fillStyle = 'rgba(147, 197, 253, 0.45)';
      ctx.beginPath();
      ctx.arc(bx + Math.sin(time * 2 + bx) * 8, seaTop + 26 - rise, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const pCenterX = player.x + player.w * 0.5;
  const pFootY = player.y + player.h;

  // Platforms (Multi-Strata Earth/Stone + Carved Runes + Roots + Reactive Foliage)
  for (const p of state.platforms) {
    if (p.x + p.w < cameraX - 100 || p.x > cameraX + viewW + 100) continue;
    if (p.broken) {
      if (p.kind === 'collapse' || p.kind === 'shatterable') {
        ctx.strokeStyle = p.kind === 'shatterable' ? 'rgba(168, 85, 247, 0.38)' : 'rgba(230, 0, 38, 0.25)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(p.x, p.y, p.w, Math.min(18, p.h));
        ctx.setLineDash([]);
      }
      continue;
    }

    const drawH = p.kind === 'gate' ? p.h * (1 - p.openProgress) : p.h;
    if (drawH <= 1) continue;

    if (p.kind === 'gate') {
      ctx.fillStyle = '#27272A';
      ctx.fillRect(p.x, p.y, p.w, drawH);
      ctx.strokeStyle = p.isOpen ? '#00B87C' : '#FF1E42';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(p.x, p.y, p.w, drawH);
      // Carved lock rune bars
      ctx.fillStyle = p.isOpen ? '#00B87C' : '#FF1E42';
      for (let ry = p.y + 18; ry < p.y + drawH - 14; ry += 28) {
        ctx.fillRect(p.x + 6, ry, p.w - 12, 4);
      }
      continue;
    }

    if (p.kind === 'secret_wall') {
      const flicker = Math.sin(time * 18 + p.x) > 0.35;
      ctx.fillStyle = '#18181B';
      ctx.fillRect(p.x, p.y, p.w, drawH);
      ctx.strokeStyle = flicker ? '#A855F7' : '#FF1E42';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, drawH - 2);
      // Crackling static seams hinting destructibility
      ctx.strokeStyle = flicker ? '#FF1E42' : '#A855F7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x + 6, p.y + 12);
      ctx.lineTo(p.x + p.w * 0.62, p.y + drawH * 0.36);
      ctx.lineTo(p.x + p.w * 0.28, p.y + drawH * 0.66);
      ctx.lineTo(p.x + p.w - 6, p.y + drawH - 12);
      ctx.stroke();
      ctx.fillStyle = flicker ? 'rgba(168, 85, 247, 0.35)' : 'rgba(255, 30, 66, 0.22)';
      ctx.fillRect(p.x + 4, p.y + ((Math.floor(time * 12) * 19) % Math.max(20, drawH - 14)), p.w - 8, 6);
      continue;
    }

    if (p.kind === 'gear') {
      const cx = p.x + p.w / 2;
      const cy = p.y + p.h / 2;
      const r = p.gearRadius ?? Math.min(p.w, p.h) / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(p.gearAngle);
      ctx.fillStyle = '#291D09';
      ctx.strokeStyle = '#FFB800';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Concentric Solar-Gold clockwork rings & spokes
      ctx.strokeStyle = 'rgba(255, 184, 0, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
      ctx.stroke();
      for (let s = 0; s < 5; s++) {
        ctx.save();
        ctx.rotate((s * Math.PI) / 2.5);
        ctx.fillStyle = '#FFB800';
        ctx.fillRect(-2, -r * 0.62, 4, r * 1.24);
        ctx.restore();
      }
      // 10 outer gear teeth
      ctx.fillStyle = '#FFB800';
      for (let t = 0; t < 10; t++) {
        ctx.save();
        ctx.rotate((t * Math.PI) / 5);
        ctx.fillRect(-6, -r - 4, 12, 11);
        ctx.restore();
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB800';
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      continue;
    }

    if (p.kind === 'phase') {
      const halfPeriod = (p.phasePeriod ?? 3.2) * 0.5;
      const ratio = Math.max(0, Math.min(1, p.phaseCountdown / halfPeriod));
      const beatNum = p.phaseCountdown > halfPeriod * 0.66 ? '3' : p.phaseCountdown > halfPeriod * 0.33 ? '2' : '1';
      if (p.phaseSolid) {
        ctx.fillStyle = 'rgba(41, 29, 9, 0.85)';
        ctx.fillRect(p.x, p.y, p.w, drawH);
        ctx.strokeStyle = p.phaseCountdown < 0.65 ? '#FF1E42' : '#FFB800';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(p.x, p.y, p.w, drawH);
        ctx.fillStyle = p.phaseCountdown < 0.65 ? '#FF1E42' : '#FFB800';
        ctx.fillRect(p.x + 4, p.y + 4, (p.w - 8) * ratio, 4);
      } else {
        ctx.fillStyle = 'rgba(255, 184, 0, 0.06)';
        ctx.fillRect(p.x, p.y, p.w, drawH);
        ctx.strokeStyle = 'rgba(255, 184, 0, 0.42)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([6, 6]);
        ctx.strokeRect(p.x, p.y, p.w, drawH);
        ctx.setLineDash([]);
      }
      // Beat-ring 3-2-1 countdown indicator at center
      const ringCx = p.x + p.w * 0.5;
      const ringCy = p.y + drawH * 0.5 + 1;
      ctx.strokeStyle = p.phaseSolid ? (p.phaseCountdown < 0.65 ? '#FF1E42' : '#FFB800') : '#A855F7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ringCx, ringCy, 9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
      ctx.fillStyle = p.phaseSolid ? '#FFFFFF' : '#E4E4E7';
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(beatNum, ringCx, ringCy);
      ctx.textBaseline = 'alphabetic';
      continue;
    }

    if (p.kind === 'cracked') {
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(p.x, p.y, p.w, drawH);
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(p.x, p.y, p.w, drawH);
      ctx.strokeStyle = '#FF1E42';
      ctx.beginPath();
      ctx.moveTo(p.x + 4, p.y + 8);
      ctx.lineTo(p.x + p.w * 0.6, p.y + drawH * 0.45);
      ctx.lineTo(p.x + p.w * 0.35, p.y + drawH - 8);
      ctx.stroke();
      continue;
    }

    if (p.kind === 'collapse') {
      const tremble = p.collapseTimer > 0 ? Math.sin(time * 65) * 2.5 : 0;
      const creaseDrop = p.collapseTimer > 0 ? Math.min(6, (0.65 - p.collapseTimer) * 9) : 0;
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(p.x, p.y + tremble + creaseDrop * 0.3, p.w, drawH);
      ctx.fillStyle = '#E60026';
      ctx.fillRect(p.x, p.y + tremble + creaseDrop * 0.3, p.w, 6);
      // Folded triangular paper corners & crease folds
      ctx.fillStyle = '#D4D4D8';
      ctx.beginPath();
      ctx.moveTo(p.x + p.w - 14, p.y + tremble + drawH);
      ctx.lineTo(p.x + p.w, p.y + tremble + drawH - 12);
      ctx.lineTo(p.x + p.w, p.y + tremble + drawH);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#A1A1AA';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(p.x + p.w * 0.33, p.y + tremble);
      ctx.lineTo(p.x + p.w * 0.33, p.y + drawH + tremble);
      ctx.moveTo(p.x + p.w * 0.66, p.y + tremble);
      ctx.lineTo(p.x + p.w * 0.66, p.y + drawH + tremble);
      ctx.stroke();
      continue;
    }

    if (p.kind === 'buoyant') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(p.x, p.y, p.w, drawH);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(p.x, p.y, p.w, 6);
      // Damp glowing blue underside + carved rim
      ctx.fillStyle = 'rgba(37, 99, 235, 0.45)';
      ctx.fillRect(p.x - 4, p.y + drawH - 4, p.w + 8, 7);
      // Concentric blue splash ripples under buoyant platform when dipped
      if (p.dipTimer && p.dipTimer > 0) {
        const rip = 1 - p.dipTimer / 0.75;
        ctx.strokeStyle = `rgba(96, 165, 250, ${(0.85 * (1 - rip)).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x + p.w / 2, p.y + drawH + 4, (p.w * 0.45) + rip * 26, 4 + rip * 4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      continue;
    }

    if (p.kind === 'moving') {
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(p.baseX + p.w / 2, p.baseY + p.h / 2);
      ctx.lineTo(
        p.baseX + (p.moveAxis === 'x' ? p.moveRange ?? 120 : 0) + p.w / 2,
        p.baseY + (p.moveAxis === 'y' ? p.moveRange ?? 120 : 0) + p.h / 2
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const restored = isNearRestoredZone(p.x, p.y, p.w, drawH, restoredZones, state.colorWaves);

    if (worldId === 2) {
      // Stacked crisp white/slate manuscript pages with folded beveled edges & stitched crimson binding threads
      const pageBase = restored ? '#F8FAFC' : '#3F3F46';
      const pageLower = restored ? '#E4E4E7' : '#27272A';
      ctx.fillStyle = pageBase;
      ctx.fillRect(p.x, p.y, p.w, Math.min(20, drawH));
      if (drawH > 20) {
        ctx.fillStyle = pageLower;
        ctx.fillRect(p.x, p.y + 20, p.w, drawH - 20);
        // Stacked manuscript page strata lines
        ctx.strokeStyle = restored ? '#CBD5E1' : '#18181B';
        ctx.lineWidth = 1.2;
        for (let py = p.y + 24; py < p.y + drawH - 6; py += 16) {
          ctx.beginPath();
          ctx.moveTo(p.x + 2, py);
          ctx.lineTo(p.x + p.w - 2, py);
          ctx.stroke();
        }
      }
      // Folded corner & border
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x, p.y, p.w, drawH);

      // Stitched crimson binding threads & golden-red calligraphy restoration bloom
      ctx.strokeStyle = restored ? '#E60026' : '#52525B';
      ctx.lineWidth = 2;
      for (let bx = p.x + 16; bx < p.x + p.w - 16; bx += 42) {
        ctx.beginPath();
        ctx.moveTo(bx, p.y + 3);
        ctx.lineTo(bx + 8, p.y + 13);
        ctx.stroke();
      }
      // Illuminated crimson + gold top edge trim
      ctx.fillStyle = restored ? '#E60026' : '#52525B';
      ctx.fillRect(p.x, p.y, p.w, Math.min(8, drawH));
      if (restored) {
        ctx.fillStyle = '#FFB800';
        ctx.fillRect(p.x + 8, p.y + 2, p.w - 16, 2);
      }

      // Reactive crimson bookmark ribbons that whip & flutter when Dot runs past!
      if (p.kind === 'ground' || p.kind === 'stone' || p.kind === 'ruin') {
        for (let rx = p.x + 26; rx < p.x + p.w - 24; rx += 84) {
          const distP = Math.abs(rx - pCenterX);
          const near = distP < 56 && Math.abs(p.y - pFootY) < 48;
          const whip = near ? (Math.abs(player.vx) > 20 ? Math.sign(player.vx) * 14 : (rx >= pCenterX ? 1 : -1) * 12) : 0;
          const flutter = Math.sin(time * 4.5 + rx * 0.05) * 3.5 + whip;
          ctx.fillStyle = restored ? '#E60026' : '#52525B';
          ctx.beginPath();
          ctx.moveTo(rx - 4, p.y + 8);
          ctx.lineTo(rx + 4, p.y + 8);
          ctx.lineTo(rx + 4 + flutter, p.y + 32);
          ctx.lineTo(rx + flutter * 0.85, p.y + 26);
          ctx.lineTo(rx - 4 + flutter, p.y + 32);
          ctx.closePath();
          ctx.fill();
        }
      }
      continue;
    }

    if (worldId === 3) {
      // Floating ivory-white paper/stone islands with damp glowing blue undersides + Arabic calligraphy runes
      ctx.fillStyle = restored ? '#F1F5F9' : '#334155';
      ctx.fillRect(p.x, p.y, p.w, Math.min(20, drawH));
      if (drawH > 20) {
        ctx.fillStyle = restored ? '#0F2B5C' : '#1E293B';
        ctx.fillRect(p.x, p.y + 20, p.w, drawH - 20);
      }
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x, p.y, p.w, drawH);

      // Damp glowing blue ink underside rim
      if (p.y + drawH < stage.height - 15 && p.kind !== 'moving') {
        ctx.fillStyle = restored ? 'rgba(37, 99, 235, 0.45)' : 'rgba(51, 65, 85, 0.45)';
        ctx.fillRect(p.x + 2, p.y + drawH - 2, p.w - 4, 5);
        for (let dx = p.x + 24; dx < p.x + p.w - 20; dx += 52) {
          const dropY = p.y + drawH + ((time * 24 + dx) % 14);
          ctx.fillStyle = restored ? '#60A5FA' : '#64748B';
          ctx.fillRect(dx, dropY, 3, 5);
        }
      }

      // Carved Arabic-geometric calligraphy runes
      for (let gx = p.x + 28; gx < p.x + p.w - 22; gx += 64) {
        if (drawH >= 36) {
          ctx.strokeStyle = restored ? 'rgba(96, 165, 250, 0.55)' : 'rgba(148, 163, 184, 0.25)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(gx, p.y + 30, 7, 0, Math.PI * 1.4);
          ctx.lineTo(gx + 8, p.y + 26);
          ctx.stroke();
        }
      }

      // Glowing blue top ink border
      ctx.fillStyle = restored ? '#2563EB' : '#475569';
      ctx.fillRect(p.x, p.y, p.w, Math.min(8, drawH));

      // Reactive luminous blue ink-reeds swaying as Dot passes
      if (p.kind === 'ground' || p.kind === 'stone' || p.kind === 'ruin') {
        for (let fx = p.x + 16; fx < p.x + p.w - 16; fx += 24) {
          const reedRestored = isPointRestored(fx, p.y, restoredZones, state.colorWaves);
          let bend = Math.sin(time * 2.6 + fx * 0.06) * 2.5;
          const distPlayer = Math.abs(fx - pCenterX);
          if (distPlayer < 46 && Math.abs(p.y - pFootY) < 42) {
            const dir = Math.abs(player.vx) > 20 ? Math.sign(player.vx) : fx >= pCenterX ? 1 : -1;
            bend += dir * (1 - distPlayer / 46) * 12;
          }
          const reedH = reedRestored ? 14 + (Math.round(fx) % 8) : 9;
          ctx.strokeStyle = reedRestored ? '#2563EB' : '#64748B';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, p.y + 1);
          ctx.quadraticCurveTo(fx + bend * 0.4, p.y - reedH * 0.6, fx + bend, p.y - reedH);
          ctx.stroke();
          ctx.fillStyle = reedRestored ? '#60A5FA' : '#94A3B8';
          ctx.beginPath();
          ctx.arc(fx + bend, p.y - reedH, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      continue;
    }

    if (worldId === 4) {
      if (p.kind === 'shatterable' && player.awakened) {
        // Reconstructed arena floor platforms in shimmering purple-white pixel blocks
        ctx.fillStyle = '#2E1065';
        ctx.fillRect(p.x, p.y, p.w, drawH);
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(p.x, p.y, p.w, Math.min(9, drawH));
        ctx.fillStyle = '#F3E8FF';
        ctx.fillRect(p.x + 2, p.y + 1, p.w - 4, 2.5);
        for (let px = p.x + 10; px < p.x + p.w - 14; px += 28) {
          const shimmerOn = Math.sin(time * 9 + px * 0.1) > 0;
          ctx.fillStyle = shimmerOn ? '#F3E8FF' : '#C084FC';
          ctx.fillRect(px, p.y + 14 + ((px % 3) * 10), 6, 6);
        }
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(p.x, p.y, p.w, drawH);
        continue;
      }

      // Ornate Solar-Gold beveled architectural blocks with prism runes, cracked obsidian seams & reactive golden crystal clusters
      ctx.fillStyle = restored ? '#261D0E' : '#18141E';
      ctx.fillRect(p.x, p.y, p.w, drawH);
      if (drawH > 22) {
        ctx.fillStyle = restored ? '#1A1308' : '#100D14';
        ctx.fillRect(p.x, p.y + 22, p.w, drawH - 22);
      }
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(p.x, p.y, p.w, drawH);

      // Luminous Solar-Gold prism bevel top edge
      ctx.fillStyle = restored ? '#FFB800' : '#71717A';
      ctx.fillRect(p.x, p.y, p.w, Math.min(8, drawH));
      ctx.fillStyle = restored ? 'rgba(255, 255, 255, 0.38)' : 'rgba(255, 184, 0, 0.22)';
      ctx.fillRect(p.x + 1, p.y, p.w - 2, 2);

      // Cracked obsidian seams leaking red static + etched prism runes
      for (let gx = p.x + 28; gx < p.x + p.w - 24; gx += 64) {
        if (drawH >= 36) {
          ctx.strokeStyle = restored ? 'rgba(255, 184, 0, 0.55)' : 'rgba(255, 30, 66, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx, p.y + 18);
          ctx.lineTo(gx + 7, p.y + 26);
          ctx.lineTo(gx, p.y + 34);
          ctx.lineTo(gx - 7, p.y + 26);
          ctx.closePath();
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 30, 66, 0.38)';
          ctx.beginPath();
          ctx.moveTo(gx + 24, p.y + 12);
          ctx.lineTo(gx + 18, p.y + 28);
          ctx.lineTo(gx + 26, p.y + Math.min(drawH - 6, 44));
          ctx.stroke();
        }
      }

      // Reactive Solar-Gold crystal clusters that shimmer and tilt when Dot runs past
      if (p.kind === 'ground' || p.kind === 'stone' || p.kind === 'ruin') {
        for (let cx = p.x + 26; cx < p.x + p.w - 24; cx += 54) {
          const near = Math.abs(cx - pCenterX) < 58 && Math.abs(p.y - pFootY) < 48;
          const shimmer = near ? 0.55 + 0.45 * Math.sin(time * 18 + cx) : 0.28;
          const tilt = near ? Math.sin(time * 14 + cx) * 0.14 : 0;
          ctx.save();
          ctx.translate(cx, p.y);
          ctx.rotate(tilt);
          ctx.fillStyle = `rgba(255, 184, 0, ${shimmer.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(-6, 0);
          ctx.lineTo(-2, -14);
          ctx.lineTo(2, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = near ? '#FFFFFF' : '#FFB800';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(5, -18);
          ctx.lineTo(9, 0);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      continue;
    }

    // Hanging roots / stone stalactites beneath floating islands (World 1)
    if (p.y + drawH < stage.height - 15 && p.kind !== 'moving') {
      ctx.fillStyle = restored ? '#11251E' : '#18181D';
      for (let rx = p.x + 18; rx < p.x + p.w - 18; rx += 38) {
        const rLen = 10 + ((Math.round(rx) * 7) % 16);
        ctx.beginPath();
        ctx.moveTo(rx - 5, p.y + drawH);
        ctx.lineTo(rx, p.y + drawH + rLen);
        ctx.lineTo(rx + 4, p.y + drawH);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Multi-strata stone & earth base (World 1)
    const bodyBase = restored ? '#10241D' : '#1B1C21';
    const deepStrata = restored ? '#0A1813' : '#121317';

    ctx.fillStyle = bodyBase;
    ctx.fillRect(p.x, p.y, p.w, drawH);

    if (drawH > 26) {
      ctx.fillStyle = deepStrata;
      ctx.fillRect(p.x, p.y + 20, p.w, drawH - 20);
    }

    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(p.x, p.y, p.w, drawH);

    // Etched MIVRA diamond/leaf runes + embedded glowing crystals
    for (let gx = p.x + 26; gx < p.x + p.w - 22; gx += 68) {
      if (drawH >= 38) {
        ctx.strokeStyle = restored ? `${softAccent}0.42)` : 'rgba(113, 113, 122, 0.25)';
        ctx.lineWidth = 1.4;
        const ry = p.y + 28;
        ctx.beginPath();
        ctx.moveTo(gx, ry - 7);
        ctx.lineTo(gx + 7, ry);
        ctx.lineTo(gx, ry + 7);
        ctx.lineTo(gx - 7, ry);
        ctx.closePath();
        ctx.stroke();

        if (Math.round(gx) % 2 === 0 && drawH >= 52) {
          ctx.fillStyle = restored ? worldAccent : '#3F3F46';
          ctx.beginPath();
          ctx.moveTo(gx + 22, p.y + 42);
          ctx.lineTo(gx + 27, p.y + 34);
          ctx.lineTo(gx + 32, p.y + 42);
          ctx.lineTo(gx + 27, p.y + 48);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    const capH = Math.min(9, drawH);
    const capColor = restored ? worldAccent : p.kind === 'moving' ? '#71717A' : '#3F3F46';
    ctx.fillStyle = capColor;
    ctx.fillRect(p.x, p.y, p.w, capH);

    ctx.fillStyle = restored ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(p.x + 1, p.y, p.w - 2, 2);

    if (p.kind !== 'moving') {
      ctx.fillStyle = capColor;
      for (let lx = p.x + 8; lx < p.x + p.w - 14; lx += 28) {
        const dropH = 4 + ((Math.round(lx) * 3) % 5);
        ctx.fillRect(lx, p.y + capH - 1, 8, dropH);
      }
    }

    // Physically Reactive Foliage + Blooming Buds on Ground & Stone surfaces (World 1)
    if (p.kind === 'ground' || p.kind === 'stone' || p.kind === 'ruin') {
      for (let fx = p.x + 12; fx < p.x + p.w - 14; fx += 18) {
        const bladeRestored = isPointRestored(fx, p.y, restoredZones, state.colorWaves);
        let bend = Math.sin(time * 2.4 + fx * 0.08) * 2.2;
        const distPlayer = Math.abs(fx - pCenterX);
        if (distPlayer < 44 && Math.abs(p.y - pFootY) < 42) {
          const pushStrength = (1 - distPlayer / 44) * 11;
          const dir = Math.abs(player.vx) > 25 ? Math.sign(player.vx) : fx >= pCenterX ? 1 : -1;
          bend += dir * pushStrength;
        }
        for (let ei = 0; ei < state.enemies.length; ei++) {
          const en = state.enemies[ei];
          if (!en.alive || en.koTimer > 0) continue;
          const ecx = en.x + en.w * 0.5;
          const de = Math.abs(fx - ecx);
          if (de < 36 && Math.abs(p.y - (en.y + en.h)) < 28) {
            bend += en.dir * (1 - de / 36) * 8;
          }
        }

        const seed = Math.abs(Math.round(fx * 13));
        const bladeH = bladeRestored ? 10 + (seed % 9) : 6 + (seed % 6);
        ctx.strokeStyle = bladeRestored ? worldAccent : '#52525B';
        ctx.lineWidth = bladeRestored ? 2.2 : 1.6;
        ctx.beginPath();
        ctx.moveTo(fx, p.y + 1);
        ctx.quadraticCurveTo(fx + bend * 0.4, p.y - bladeH * 0.55, fx + bend, p.y - bladeH);
        ctx.stroke();

        if (seed % 2 === 0) {
          ctx.strokeStyle = bladeRestored ? '#6EE7B7' : '#3F3F46';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(fx + 3, p.y + 1);
          ctx.quadraticCurveTo(fx + 5 + bend * 0.3, p.y - bladeH * 0.36, fx + 7 + bend * 0.75, p.y - bladeH * 0.68);
          ctx.stroke();
        }

        if (Math.round(fx) % 3 === 0) {
          if (bladeRestored) {
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(fx + bend, p.y - bladeH - 2, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = worldAccent;
            ctx.fillRect(fx + bend - 1.2, p.y - bladeH - 3.2, 2.4, 2.4);
          } else {
            ctx.fillStyle = '#52525B';
            ctx.fillRect(fx + bend - 1.5, p.y - bladeH - 2, 3, 3);
          }
        }
      }

      if (p.kind === 'ground' && p.w >= 340) {
        const lx = p.x + p.w * 0.34;
        const lanternRestored = isPointRestored(lx, p.y, restoredZones, state.colorWaves);
        drawStoneLantern(ctx, lx, p.y, lanternRestored, worldAccent, softAccent, time);
      }
    }
  }

  // Carved MIVRA Directional Signposts for Stage Hints
  if (stage.hints) {
    for (const h of stage.hints) {
      if (h.x < cameraX - 80 || h.x > cameraX + viewW + 80) continue;
      // Stone signpost base
      ctx.fillStyle = '#27272A';
      ctx.fillRect(h.x - 3, h.y + 14, 6, 30);

      const bob = Math.sin(time * 3 + h.x * 0.01) * 3;
      ctx.save();
      ctx.translate(h.x, h.y + bob);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = `${softAccent}0.24)`;
      ctx.fillRect(-11, -11, 22, 22);
      ctx.strokeStyle = worldAccent;
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-7, -7, 14, 14);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, -2, 4, 4);
      ctx.restore();
    }
  }

  // Glowing Whispering Lore Stones («ألواح الهمس») + Floating Arabic Whisper Text
  if (stage.loreStones) {
    for (const stone of stage.loreStones) {
      if (stone.x < cameraX - 180 || stone.x > cameraX + viewW + 180) continue;
      const lit = Boolean(state.activatedLoreStones?.has(stone.id));
      const activeHere = state.activeLore?.id === stone.loreId;
      const pulse = 0.72 + Math.sin(time * 4 + stone.x) * 0.28;

      if (lit || activeHere) {
        ctx.fillStyle = `${softAccent}${(0.18 * pulse).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(stone.x, stone.y - 24, 34, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ancient monolith silhouette
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = activeHere ? '#FFB800' : lit ? worldAccent : '#52525B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(stone.x - 13, stone.y);
      ctx.lineTo(stone.x - 10, stone.y - 38);
      ctx.lineTo(stone.x, stone.y - 48);
      ctx.lineTo(stone.x + 10, stone.y - 38);
      ctx.lineTo(stone.x + 13, stone.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Engraved glowing rune motif
      ctx.strokeStyle = activeHere ? '#FFFFFF' : lit ? worldAccent : '#A1A1AA';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(stone.x, stone.y - 34);
      ctx.lineTo(stone.x, stone.y - 12);
      ctx.moveTo(stone.x - 5, stone.y - 24);
      ctx.lineTo(stone.x + 5, stone.y - 24);
      ctx.stroke();

      if (activeHere && state.activeLore) {
        // Translucent floating whisper panel directly above the stone (non-blocking)
        ctx.save();
        const boxW = Math.min(310, viewW - 40);
        const boxH = 54;
        const bx = Math.max(cameraX + 16, Math.min(cameraX + viewW - boxW - 16, stone.x - boxW * 0.5));
        const by = Math.max(cameraY + 62, stone.y - 114);
        ctx.fillStyle = 'rgba(9, 9, 11, 0.86)';
        ctx.strokeStyle = worldAccent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(bx, by, boxW, boxH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.direction = 'rtl';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFB800';
        ctx.font = '800 11px "Cairo", sans-serif';
        ctx.fillText(state.activeLore.titleAr, bx + boxW / 2, by + 18);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 11px "Cairo", sans-serif';
        ctx.fillText(state.activeLore.textAr, bx + boxW / 2, by + 39, boxW - 20);
        ctx.restore();
      }
    }
  }

  // Expanding Color Restoration shockwave rings
  for (const w of state.colorWaves) {
    if (!w.active) continue;
    ctx.strokeStyle = w.color;
    ctx.globalAlpha = w.alpha;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Ornate Checkpoints (Wax-Seal in W2, Floating Ink-Lantern in W3, Etched Obelisk in W1/4)
  for (const cp of stage.checkpoints) {
    if (cp.easyOnly && !state.extraCheckpoints) continue;
    const active = state.activatedCheckpoints.has(cp.id);
    if (worldId === 2) {
      // Glowing Wax-Seal Checkpoint
      ctx.fillStyle = '#27272A';
      ctx.fillRect(cp.x - 10, cp.y - 44, 20, 44);
      ctx.fillStyle = '#F4F4F5';
      ctx.fillRect(cp.x - 14, cp.y - 48, 28, 6);
      const sealY = cp.y - 62;
      if (active) {
        ctx.fillStyle = 'rgba(230, 0, 38, 0.25)';
        ctx.beginPath();
        ctx.arc(cp.x, sealY, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = active ? '#E60026' : '#52525B';
      ctx.beginPath();
      ctx.arc(cp.x, sealY, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = active ? '#FFB800' : '#3F3F46';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(cp.x - 3, sealY - 3, 6, 6);
    } else if (worldId === 3) {
      // Floating Ink-Lantern Checkpoint
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cp.x - 6, cp.y - 36, 12, 36);
      const floatY = cp.y - 62 + Math.sin(time * 3.4 + cp.x) * 4;
      if (active) {
        ctx.fillStyle = 'rgba(37, 99, 235, 0.26)';
        ctx.beginPath();
        ctx.arc(cp.x, floatY, 24, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#0B1633';
      ctx.strokeStyle = active ? '#60A5FA' : '#475569';
      ctx.lineWidth = 2;
      ctx.fillRect(cp.x - 10, floatY - 12, 20, 24);
      ctx.strokeRect(cp.x - 10, floatY - 12, 20, 24);
      ctx.fillStyle = active ? '#60A5FA' : '#64748B';
      ctx.beginPath();
      ctx.arc(cp.x, floatY, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = active ? worldAccent : '#3F3F46';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cp.x - 9, cp.y);
      ctx.lineTo(cp.x - 6, cp.y - 46);
      ctx.lineTo(cp.x, cp.y - 54);
      ctx.lineTo(cp.x + 6, cp.y - 46);
      ctx.lineTo(cp.x + 9, cp.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const floatY = cp.y - 68 + Math.sin(time * 3.5 + cp.x) * 3;
      if (active) {
        ctx.fillStyle = `${softAccent}0.22)`;
        ctx.beginPath();
        ctx.arc(cp.x, floatY, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = active ? worldAccent : '#52525B';
      ctx.beginPath();
      ctx.moveTo(cp.x, floatY - 14);
      ctx.lineTo(cp.x + 12, floatY);
      ctx.lineTo(cp.x, floatY + 14);
      ctx.lineTo(cp.x - 12, floatY);
      ctx.closePath();
      ctx.fill();
      if (active) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cp.x - 3, floatY - 3, 6, 6);
      }
    }
  }

  // Pressure plates
  for (const pl of state.plates) {
    const h = Math.max(4, 10 - pl.pressDepth);
    ctx.fillStyle = pl.pressed ? '#00B87C' : '#FFB800';
    ctx.fillRect(pl.x, pl.y + (10 - h), pl.w, h);
    ctx.fillStyle = '#18181B';
    ctx.fillRect(pl.x - 4, pl.y + 8, pl.w + 8, 4);
  }

  // Seesaws
  for (const ss of state.seesaws) {
    ctx.fillStyle = '#52525B';
    ctx.beginPath();
    ctx.moveTo(ss.pivotX - 14, ss.pivotY + 18);
    ctx.lineTo(ss.pivotX, ss.pivotY);
    ctx.lineTo(ss.pivotX + 14, ss.pivotY + 18);
    ctx.closePath();
    ctx.fill();

    ctx.save();
    ctx.translate(ss.pivotX, ss.pivotY);
    ctx.rotate(ss.angle);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-ss.length / 2, -6, ss.length, 12);
    ctx.fillStyle = worldAccent;
    ctx.fillRect(-ss.length / 2, -6, ss.length, 4);
    ctx.restore();
  }

  // Springs & World 2 Gleaming Curved Crimson-Tipped Paperclips
  for (const sp of state.springs) {
    const compressOffset = sp.compress * 8;
    if (sp.style === 'paperclip' || worldId === 2) {
      ctx.strokeStyle = '#E4E4E7';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(sp.x + sp.w / 2, sp.y + 7 + compressOffset * 0.45, sp.w * 0.46, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sp.x + sp.w / 2, sp.y + 9 + compressOffset * 0.45, sp.w * 0.3, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#E60026';
      ctx.fillRect(sp.x - 2, sp.y + 4, 11, 7);
      ctx.fillRect(sp.x + sp.w - 9, sp.y + 4, 11, 7);
    } else {
      ctx.fillStyle = '#27272A';
      ctx.fillRect(sp.x, sp.y + 8, sp.w, 6);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(sp.x + 6, sp.y + 8);
      ctx.lineTo(sp.x + sp.w - 6, sp.y + 3 + compressOffset * 0.5);
      ctx.lineTo(sp.x + 6, sp.y - 2 + compressOffset);
      ctx.stroke();
      ctx.fillStyle = '#00B87C';
      ctx.fillRect(sp.x - 2, sp.y - 6 + compressOffset, sp.w + 4, 8);
    }
  }

  // Ornate Timed Crimson Lasers (World 2/4) + Blocked Flare
  for (const ls of state.lasers) {
    ctx.fillStyle = '#18181B';
    ctx.strokeStyle = '#E60026';
    ctx.lineWidth = 2.5;
    ctx.fillRect(ls.x - 12, ls.y - 12, 24, 24);
    ctx.strokeRect(ls.x - 12, ls.y - 12, 24, 24);
    ctx.fillStyle = ls.active ? '#FF1E42' : ls.telegraph ? '#FFB800' : '#52525B';
    ctx.fillRect(ls.x - 4, ls.y - 4, 8, 8);

    const dx = ls.dir === 'right' ? 1 : ls.dir === 'left' ? -1 : 0;
    const dy = ls.dir === 'down' ? 1 : 0;
    const endX = ls.x + dx * ls.currentLength;
    const endY = ls.y + dy * ls.currentLength;

    if (ls.telegraph && !ls.active) {
      ctx.strokeStyle = 'rgba(255, 30, 66, 0.45)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(ls.x, ls.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (ls.active) {
      ctx.strokeStyle = 'rgba(255, 30, 66, 0.45)';
      ctx.lineWidth = 14 + Math.sin(time * 28) * 2;
      ctx.beginPath();
      ctx.moveTo(ls.x, ls.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(ls.x, ls.y);
      ctx.lineTo(endX, endY);
      ctx.stroke();

      if (ls.currentLength < ls.maxLength - 6) {
        ctx.fillStyle = '#FFB800';
        ctx.beginPath();
        ctx.arc(endX, endY, 7 + Math.sin(time * 32) * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Bouncing Ink Drops (World 3 Teardrop Squash-and-Stretch)
  for (const idr of state.inkDrops) {
    const stretch = Math.min(1.42, 1 + Math.abs(idr.vy ?? 0) * 0.0008);
    ctx.save();
    ctx.translate(idr.xPos, idr.yPos);
    ctx.scale(1 / Math.sqrt(stretch), stretch);
    ctx.fillStyle = '#FF1E42';
    ctx.beginPath();
    ctx.moveTo(0, -idr.radius * 1.45);
    ctx.quadraticCurveTo(idr.radius * 1.15, 0, 0, idr.radius);
    ctx.quadraticCurveTo(-idr.radius * 1.15, 0, 0, -idr.radius * 1.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(0, idr.radius * 0.15, idr.radius * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-3, -3, 3, 3);
    ctx.restore();
  }

  // Swinging Ink Pendulums (World 3 Articulated Chain-Link + Ink-Nib Weight)
  for (const pd of state.pendulums) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(pd.pivotX - 6, pd.pivotY - 6, 12, 12);

    // Articulated chain links from pivot to bob
    const linkCount = Math.max(4, Math.floor(pd.length / 22));
    for (let li = 1; li < linkCount; li++) {
      const f = li / linkCount;
      const lx = pd.pivotX + (pd.bobX - pd.pivotX) * f;
      const ly = pd.pivotY + (pd.bobY - pd.pivotY) * f;
      ctx.strokeStyle = li % 2 === 0 ? '#94A3B8' : '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    const br = pd.bobRadius ?? 20;
    ctx.save();
    ctx.translate(pd.bobX, pd.bobY);
    ctx.rotate(-pd.angle);
    // Dark-blue spiked ink-nib weight
    ctx.fillStyle = '#0B1633';
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -br * 1.1);
    ctx.lineTo(br, 0);
    ctx.lineTo(0, br * 1.35);
    ctx.lineTo(-br, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(0, 0, br * 0.44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Sky Pixel Rifts (World 4 — jagged crimson sky tears + 0.8s warning line + glitch-bolt)
  for (const rf of state.skyRifts) {
    const rw = rf.width ?? 44;
    ctx.save();
    // Jagged crimson tear
    ctx.fillStyle = rf.firing ? '#FF1E42' : rf.telegraph ? '#A855F7' : '#27272A';
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(rf.x - rw * 0.55, rf.y);
    ctx.lineTo(rf.x - rw * 0.2, rf.y - 10);
    ctx.lineTo(rf.x + rw * 0.15, rf.y - 4);
    ctx.lineTo(rf.x + rw * 0.55, rf.y - 11);
    ctx.lineTo(rf.x + rw * 0.25, rf.y + 9);
    ctx.lineTo(rf.x - rw * 0.15, rf.y + 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (rf.telegraph && !rf.firing) {
      ctx.strokeStyle = 'rgba(255, 30, 66, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([7, 6]);
      ctx.beginPath();
      ctx.moveTo(rf.x, rf.y + 8);
      ctx.lineTo(rf.x, stage.height);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (rf.firing) {
      ctx.fillStyle = 'rgba(255, 30, 66, 0.35)';
      ctx.fillRect(rf.x - 14, rf.y + 8, 28, stage.height - rf.y);
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(rf.x - 5, rf.y + 8, 10, stage.height - rf.y);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rf.x, rf.y + 8);
      for (let zy = rf.y + 44; zy < stage.height; zy += 36) {
        ctx.lineTo(rf.x + Math.sin(time * 40 + zy) * 7, zy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Spikes & static spike blocks
  for (const sk of state.stage.spikes) {
    if (sk.kind === 'spike_block') {
      drawSpikeBlock(ctx, sk.x, sk.y, sk.w, sk.h);
    } else {
      const count = Math.max(2, Math.floor(sk.w / 14));
      const sw = sk.w / count;
      ctx.fillStyle = '#FF1E42';
      for (let i = 0; i < count; i++) {
        ctx.beginPath();
        ctx.moveTo(sk.x + i * sw, sk.y + sk.h);
        ctx.lineTo(sk.x + i * sw + sw / 2, sk.y);
        ctx.lineTo(sk.x + (i + 1) * sw, sk.y + sk.h);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // Pushable crates
  for (const c of state.crates) {
    ctx.fillStyle = c.material === 'stone' ? '#3F3F46' : '#78350F';
    ctx.fillRect(c.x, c.y, c.size, c.size);
    ctx.strokeStyle = c.material === 'stone' ? '#A1A1AA' : '#F59E0B';
    ctx.lineWidth = 2;
    ctx.strokeRect(c.x + 2, c.y + 2, c.size - 4, c.size - 4);
    ctx.beginPath();
    ctx.moveTo(c.x + 6, c.y + 6);
    ctx.lineTo(c.x + c.size - 6, c.y + c.size - 6);
    ctx.moveTo(c.x + c.size - 6, c.y + 6);
    ctx.lineTo(c.x + 6, c.y + c.size - 6);
    ctx.stroke();
  }

  // Collectible Pixels & MIVRA Pixel Stars
  for (const px of state.pixels) {
    if (px.collected) continue;
    if (px.kind === 'hidden' && !px.revealed && player.shieldTimer <= 0) {
      ctx.strokeStyle = 'rgba(0,184,124,0.28)';
      ctx.strokeRect(px.x - 6, px.y - 6, 12, 12);
      continue;
    }
    const bobY = px.y + Math.sin(time * 4 + px.bobOffset) * 5;
    ctx.save();
    ctx.translate(px.x, bobY);
    if (px.kind === 'star') {
      ctx.rotate(time * 1.6 + px.bobOffset);
      ctx.fillStyle = 'rgba(255, 184, 0, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFB800';
      ctx.fillRect(-9, -9, 18, 18);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -4, 8, 8);
    } else {
      ctx.rotate(Math.PI / 4 + time * 1.2);
      ctx.fillStyle = px.color ?? worldAccent;
      ctx.fillRect(-6, -6, 12, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-2, -2, 4, 4);
    }
    ctx.restore();
  }

  // Goal Portal (Swirling Ancient Stone Archway) / Companion Cages / Final Purple Particle
  if (stage.isBoss && state.isBossRush) {
    // Boss Rush rounds take place directly inside pure boss arenas with no rescue cage
  } else if (stage.isBoss) {
    const cageX = stage.portal.x;
    const cageY = stage.portal.y;
    if (worldId === 1) {
      drawMiv(ctx, cageX, cageY, 0.85, time, false);
    } else if (worldId === 2) {
      drawRafif(ctx, cageX, cageY - 12, 0.9, time);
    } else if (worldId === 3) {
      drawMero(ctx, cageX, cageY, 0.9, time);
    } else if (worldId === 4) {
      if (state.bossCageBroken) {
        const py = cageY - 40 + Math.sin(time * 4) * 6;
        ctx.fillStyle = 'rgba(168, 85, 247, 0.35)';
        ctx.beginPath();
        ctx.arc(cageX, py, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(cageX - 11, py - 11, 22, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(cageX - 4, py - 4, 8, 8);
      }
    }

    if (worldId < 4 && !state.bossCageBroken) {
      ctx.strokeStyle = '#FF1E42';
      ctx.lineWidth = 3;
      ctx.strokeRect(cageX - 28, cageY - 64, 56, 68);
      for (let bx = -16; bx <= 16; bx += 16) {
        ctx.beginPath();
        ctx.moveTo(cageX + bx, cageY - 64);
        ctx.lineTo(cageX + bx, cageY + 4);
        ctx.stroke();
      }
    }
  } else {
    const px = stage.portal.x;
    const py = stage.portal.y;
    const lockedByMiniBoss = Boolean(state.boss?.isMiniBoss && state.boss.state !== 'defeated');
    ctx.save();
    if (worldId === 2) {
      // Ornate Folded Origami Exit Portal
      ctx.fillStyle = '#F4F4F5';
      ctx.strokeStyle = lockedByMiniBoss ? '#FF1E42' : '#E60026';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(px - 36, py);
      ctx.lineTo(px - 28, py - 74);
      ctx.lineTo(px, py - 98);
      ctx.lineTo(px + 28, py - 74);
      ctx.lineTo(px + 36, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (worldId === 3) {
      // Swirling Ink-Vortex Exit Portal Pillars
      ctx.fillStyle = '#0B1633';
      ctx.strokeStyle = lockedByMiniBoss ? '#FF1E42' : '#2563EB';
      ctx.lineWidth = 2.2;
      ctx.fillRect(px - 34, py - 84, 12, 84);
      ctx.fillRect(px + 22, py - 84, 12, 84);
      ctx.beginPath();
      ctx.arc(px, py - 82, 34, Math.PI, 0);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#18181B';
      ctx.strokeStyle = lockedByMiniBoss ? '#FF1E42' : worldAccent;
      ctx.lineWidth = 2;
      ctx.fillRect(px - 34, py - 82, 12, 82);
      ctx.fillRect(px + 22, py - 82, 12, 82);
      ctx.beginPath();
      ctx.arc(px, py - 80, 34, Math.PI, 0);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#27272A';
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = lockedByMiniBoss ? '#FF1E42' : worldAccent;
      ctx.stroke();
    }

    // Swirling vortex inside archway
    ctx.translate(px, py - 40);
    ctx.fillStyle = lockedByMiniBoss ? 'rgba(255, 30, 66, 0.25)' : `${softAccent}0.24)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(time * (worldId === 3 ? 3.2 : 2.2));
    ctx.strokeStyle = lockedByMiniBoss ? '#FF1E42' : worldAccent;
    ctx.lineWidth = 3;
    ctx.strokeRect(-16, -24, 32, 48);
    ctx.rotate(-time * 4.4);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, -16, 20, 32);

    if (lockedByMiniBoss) {
      // Crimson lock seal bars until Mini-Boss is defeated
      ctx.rotate(time * 2.2);
      ctx.strokeStyle = '#FF1E42';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, -28);
      ctx.lineTo(20, 28);
      ctx.moveTo(20, -28);
      ctx.lineTo(-20, 28);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Enemies
  for (const en of state.enemies) {
    if (!en.alive) continue;
    ctx.save();
    if (en.koTimer > 0) {
      ctx.globalAlpha = Math.max(0, en.koTimer / 0.35);
      ctx.translate(en.x + en.w / 2, en.y + en.h / 2);
      ctx.rotate((1 - en.koTimer / 0.35) * 1.4);
      ctx.translate(-(en.x + en.w / 2), -(en.y + en.h / 2));
    } else if (en.stunTimer > 0) {
      ctx.globalAlpha = 0.72;
    }
    if (en.type === 'glitch_cube') {
      drawGlitchCube(ctx, en.x, en.y, en.w, en.h, en.facing, en.hitFlash, time);
    } else if (en.type === 'armored_guard') {
      drawArmoredGuard(ctx, en.x, en.y, en.w, en.h, en.facing, en.hp, en.hitFlash);
    } else {
      drawSpikeBlock(ctx, en.x, en.y, en.w, en.h);
    }
    ctx.restore();
  }

  // Bosses & Mini-Bosses
  if (state.boss && (state.boss.state !== 'defeated' || state.boss.bossKind === 'king_null')) {
    const b = state.boss;
    if (b.bossKind === 'crimson_stamp') {
      drawBossCrimsonStamp(
        ctx,
        b.x,
        b.y,
        b.w,
        b.h,
        b.state,
        b.hitFlash,
        time,
        b.laserActive,
        b.laserAngle,
        b.floorY
      );
    } else if (b.bossKind === 'ink_monolith') {
      drawBossInkMonolith(ctx, b.x, b.y, b.w, b.h, b.state, b.shieldUp, b.hitFlash, time);
    } else if (b.bossKind === 'king_null') {
      drawBossKingNull(
        ctx,
        b.x,
        b.y,
        b.w,
        b.h,
        b.state,
        b.hitFlash,
        b.awakeningTriggered,
        time,
        b.stateTimer,
        { x: player.x + player.w / 2, y: player.y + player.h / 2 }
      );
    } else if (b.bossKind === 'thorned_charger') {
      drawMiniBossThornedCharger(ctx, b.x, b.y, b.w, b.h, b.state, b.dir, b.hitFlash, time);
    } else if (b.bossKind === 'crimson_shears') {
      drawMiniBossCrimsonShears(ctx, b.x, b.y, b.w, b.h, b.state, b.hitFlash, time);
    } else if (b.bossKind === 'ink_stalker') {
      drawMiniBossInkStalker(
        ctx,
        b.x,
        b.y,
        b.w,
        b.h,
        b.state,
        b.dir,
        Boolean(b.submerged),
        b.hitFlash,
        time
      );
    } else if (b.bossKind === 'null_sentinel') {
      drawMiniBossNullSentinel(ctx, b.x, b.y, b.w, b.h, b.state, b.dir, b.hitFlash, time);
    } else {
      drawBossCubeWarden(ctx, b.x, b.y, b.w, b.h, b.state, b.hitFlash, time);
    }

    if (b.shockwaveActive && b.state !== 'defeated') {
      ctx.strokeStyle =
        b.bossKind === 'ink_monolith' || b.bossKind === 'ink_stalker' ? '#2563EB' : '#FF1E42';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(b.shockwaveX, b.floorY, b.shockwaveRadius, Math.PI, 0);
      ctx.stroke();
    }
  }

  // Boss Projectiles (Blood Weapon orbs vs Homing Purity Pixels)
  for (const pr of state.projectiles) {
    if (!pr.alive) continue;
    ctx.save();
    ctx.translate(pr.x, pr.y);
    if (pr.converted) {
      // Violet homing trail behind purified projectile
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-pr.vx * 0.04, -pr.vy * 0.04);
      ctx.stroke();

      ctx.fillStyle = 'rgba(168, 85, 247, 0.38)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(-7, -7, 14, 14);
      ctx.fillStyle = '#D8B4FE';
      ctx.fillRect(-4, -4, 8, 8);
      ctx.fillStyle = '#F3E8FF';
      ctx.fillRect(-2, -2, 4, 4);
    } else {
      ctx.fillStyle = 'rgba(255, 30, 66, 0.32)';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius + 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF1E42';
      ctx.beginPath();
      ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#A855F7';
      ctx.fillRect(-3, -3, 6, 6);
    }
    ctx.restore();
  }

  // Orbiting Active Spirit Companion + Living Spirit Reactions
  const mood = state.spiritMood ?? 'normal';
  let orbX = player.x + (player.facing === 1 ? -16 : player.w + 16) + Math.cos(time * 2.5) * 6;
  let orbY = player.y + 10 + Math.sin(time * 3.2) * 5;

  if (mood === 'secret_sense' && state.spiritTarget) {
    const dx = state.spiritTarget.x - (player.x + player.w / 2);
    const dy = state.spiritTarget.y - (player.y + player.h / 2);
    const d = Math.hypot(dx, dy) || 1;
    orbX = player.x + player.w / 2 + (dx / d) * 32 + Math.cos(time * 8) * 3;
    orbY = player.y + 8 + (dy / d) * 20 + Math.sin(time * 9) * 3;
    ctx.strokeStyle = `rgba(255, 184, 0, ${(0.35 + 0.35 * Math.sin(time * 10)).toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 16 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mood === 'boss_tension') {
    orbX = player.x + (player.facing === 1 ? -10 : player.w + 10) + Math.sin(time * 38) * 2.5;
    orbY = player.y + 22 + Math.cos(time * 34) * 2;
  } else if (mood === 'victory_joy') {
    orbX = player.x + player.w / 2 + Math.sin(time * 5.2) * 24;
    orbY = player.y - 10 + Math.sin(time * 10.4) * 9;
    ctx.fillStyle = '#FFB800';
    ctx.fillRect(orbX - 14, orbY - 12 + Math.cos(time * 8) * 4, 4, 4);
    ctx.fillStyle = '#00B87C';
    ctx.fillRect(orbX + 12, orbY - 8 + Math.sin(time * 8) * 4, 4, 4);
  }

  if (state.activeCompanion === 'rafif' && player.flightTimer <= 0) {
    drawRafif(ctx, orbX, orbY - 10, 0.42, time);
  } else if (state.activeCompanion === 'mero') {
    drawMero(ctx, orbX, orbY + 12, 0.45, time);
  } else if (state.activeCompanion === 'rewrite') {
    drawMiv(ctx, orbX, orbY, 0.34, time, true);
    drawRafif(ctx, orbX + (player.facing === 1 ? -14 : 14), orbY - 18, 0.32, time);
  } else if (state.activeCompanion === 'miv') {
    drawMiv(ctx, orbX, orbY, 0.38, time, true);
  }

  // Dot Player with Hornet-inspired agile extras + Unlocked Purple Scarf
  drawDot(ctx, {
    x: player.x,
    y: player.y,
    w: player.w,
    h: player.h,
    facing: player.facing,
    vx: player.vx,
    vy: player.vy,
    grounded: player.grounded,
    pushing: player.pushing,
    hurt: player.hurtTimer > 0,
    blinking: player.blinkTimer > 0,
    alertFall: state.dotExtras?.alertFall ?? (!player.grounded && player.vy > 480),
    sprintFactor: state.dotExtras?.sprintFactor ?? Math.min(1, Math.abs(player.vx) / 290),
    landingSettle: state.dotExtras?.landingSettle ?? 0,
    shieldBurst: state.dotExtras?.shieldBurst ?? 0,
    squashX: player.squashX,
    squashY: player.squashY,
    walkCycle: player.walkCycle,
    shieldTimer: player.shieldTimer,
    invulnTimer: player.invulnTimer,
    scarf: player.scarf,
    time,
    flightActive: player.flightTimer > 0,
    meroCharge: player.meroChargeTimer > 0,
    awakened: player.awakened,
    purpleScarf: Boolean(player.awakened),
    cloakId: state.equippedCloak ?? 'emerald',
  });

  // Pooled Particles
  for (const pt of state.particles) {
    if (!pt.active) continue;
    ctx.globalAlpha = pt.alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  ctx.restore(); // end world-space

  // =========================================================================
  // LAYER 5: Foreground Depth Frame (World-Specific Silhouettes)
  // =========================================================================
  ctx.save();
  if (worldId === 2) {
    // Dark foreground silhouettes of giant nibs, curled paper corners & torn crimson ribbons
    ctx.fillStyle = 'rgba(10, 4, 6, 0.88)';
    for (let i = 0; i < 6; i++) {
      const rx = (((i * 280 - cameraX * 1.18) % (viewW + 240)) + viewW + 240) % (viewW + 240) - 120;
      const sway = Math.sin(time * 2.2 + i) * 5;
      // Torn crimson ribbon from top
      ctx.fillStyle = 'rgba(42, 6, 14, 0.82)';
      ctx.beginPath();
      ctx.moveTo(rx - 6, 0);
      ctx.lineTo(rx + 6, 0);
      ctx.lineTo(rx + 8 + sway, 34);
      ctx.lineTo(rx + sway, 26);
      ctx.lineTo(rx - 6 + sway, 36);
      ctx.closePath();
      ctx.fill();
    }
    // Giant calligraphic nibs along bottom corners
    for (let i = 0; i < 5; i++) {
      const nx = (((i * 340 - cameraX * 1.24) % (viewW + 260)) + viewW + 260) % (viewW + 260) - 130;
      ctx.fillStyle = 'rgba(8, 3, 5, 0.9)';
      ctx.beginPath();
      ctx.moveTo(nx - 18, viewH);
      ctx.lineTo(nx - 8, viewH - 30);
      ctx.lineTo(nx, viewH - 46);
      ctx.lineTo(nx + 8, viewH - 30);
      ctx.lineTo(nx + 18, viewH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (worldId === 3) {
    // Hanging ink drip-stalactites from top + dark foreground ink-reeds along bottom
    ctx.fillStyle = 'rgba(4, 7, 18, 0.9)';
    for (let i = 0; i < 8; i++) {
      const dx = (((i * 240 - cameraX * 1.18) % (viewW + 220)) + viewW + 220) % (viewW + 220) - 110;
      const dLen = 22 + ((i * 17) % 22);
      ctx.beginPath();
      ctx.moveTo(dx - 8, 0);
      ctx.lineTo(dx, dLen);
      ctx.lineTo(dx + 8, 0);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 10; i++) {
      const rx = (((i * 200 - cameraX * 1.24) % (viewW + 180)) + viewW + 180) % (viewW + 180) - 90;
      const sway = Math.sin(time * 2.0 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(rx - 6, viewH);
      ctx.quadraticCurveTo(rx + sway, viewH - 26, rx + sway * 1.4, viewH - 42);
      ctx.lineTo(rx + 6, viewH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (worldId === 4) {
    // Dark foreground silhouettes of jagged spire battlements & drifting purple sparks
    ctx.fillStyle = 'rgba(6, 5, 10, 0.9)';
    for (let i = 0; i < 8; i++) {
      const bx = (((i * 250 - cameraX * 1.22) % (viewW + 240)) + viewW + 240) % (viewW + 240) - 120;
      const bw = 28 + (i % 3) * 14;
      ctx.beginPath();
      ctx.moveTo(bx - bw * 0.5, viewH);
      ctx.lineTo(bx - bw * 0.35, viewH - 34);
      ctx.lineTo(bx, viewH - 52);
      ctx.lineTo(bx + bw * 0.35, viewH - 34);
      ctx.lineTo(bx + bw * 0.5, viewH);
      ctx.closePath();
      ctx.fill();

      // Drifting foreground purple sparks
      const sy = viewH - 22 - ((time * 28 + i * 37) % 90);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(168, 85, 247, 0.65)' : 'rgba(255, 184, 0, 0.55)';
      ctx.fillRect(bx + Math.sin(time * 3 + i) * 14, sy, 4, 4);
      ctx.fillStyle = 'rgba(6, 5, 10, 0.9)';
    }
  } else {
    ctx.fillStyle = 'rgba(5, 7, 8, 0.86)';
    for (let i = 0; i < 9; i++) {
      const vx = (((i * 230 - cameraX * 1.18) % (viewW + 220)) + viewW + 220) % (viewW + 220) - 110;
      const vineLen = 16 + ((i * 19) % 24);
      const sway = Math.sin(time * 1.8 + i) * 4;
      ctx.beginPath();
      ctx.moveTo(vx - 3, 0);
      ctx.quadraticCurveTo(vx + sway, vineLen * 0.6, vx + sway * 1.4, vineLen);
      ctx.lineTo(vx + sway * 1.4 + 3, vineLen - 2);
      ctx.quadraticCurveTo(vx + sway + 3, vineLen * 0.5, vx + 4, 0);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 12; i++) {
      const gx = (((i * 185 - cameraX * 1.24) % (viewW + 180)) + viewW + 180) % (viewW + 180) - 90;
      const tuftH = 18 + ((i * 11) % 16);
      const sway = Math.sin(time * 2.1 + i * 1.3) * 4;
      ctx.beginPath();
      ctx.moveTo(gx - 11, viewH);
      ctx.quadraticCurveTo(gx - 4 + sway * 0.5, viewH - tuftH * 0.6, gx - 2 + sway, viewH - tuftH);
      ctx.quadraticCurveTo(gx + 1, viewH - tuftH * 0.4, gx + 4, viewH);
      ctx.quadraticCurveTo(gx + 9 + sway * 0.4, viewH - tuftH * 0.5, gx + 10 + sway * 0.8, viewH - tuftH * 0.78);
      ctx.quadraticCurveTo(gx + 14, viewH - tuftH * 0.3, gx + 16, viewH);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore(); // end shake
}
