import { CloakId } from '../types/game';
import { getCloakDef } from './cloaks';

export const CHARACTER_COLORS = {
  dot: {
    white: '#FFFFFF',
    highlight: '#F4F4F5',
    dust: '#E4E4E7',
    silverShade: '#CBD5E1',
    face: '#000000',
    eyes: '#FFFFFF',
  },
  miv: {
    white: '#FFFFFF',
    leftEye: '#09090B',
    main: '#00B87C',
    highlight: '#34D399',
    shadow: '#008A5C',
    rightEye: '#FFFFFF',
  },
  rafif: {
    white: '#FFFFFF',
    eye: '#09090B',
    main: '#FFD000',
    highlight: '#FFF066',
    shadow: '#EAB308',
  },
  mero: {
    white: '#FFFFFF',
    eye: '#18181B',
    main: '#2563EB',
    highlight: '#60A5FA',
    shadow: '#1D4ED8',
  },
  kingNull: {
    body: '#18181B',
    bevel: '#27272A',
    red: '#FF1E42',
    coreHighlight: '#FF5C77',
    deepCrimson: '#B80F2E',
    purpleParticle: '#A855F7',
  },
} as const;

export interface DotDrawOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  vx?: number;
  vy?: number;
  grounded?: boolean;
  pushing?: boolean;
  hurt?: boolean;
  blinking?: boolean;
  resolvedEyes?: boolean;
  alertFall?: boolean;
  sadEyes?: boolean;
  sprintFactor?: number;
  landingSettle?: number;
  shieldBurst?: number;
  squashX?: number;
  squashY?: number;
  walkCycle?: number;
  shieldTimer?: number;
  invulnTimer?: number;
  scarf?: Array<{ x: number; y: number }>;
  time?: number;
  spiritOrbital?: boolean;
  flightActive?: boolean;
  meroCharge?: boolean;
  awakened?: boolean;
  purpleScarf?: boolean;
  cloakId?: CloakId;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawDot(ctx: CanvasRenderingContext2D, opts: DotDrawOptions) {
  const {
    x,
    y,
    w,
    h,
    facing,
    vx = 0,
    vy = 0,
    grounded = true,
    pushing = false,
    hurt = false,
    blinking = false,
    resolvedEyes = false,
    alertFall = false,
    sadEyes = false,
    sprintFactor = 0,
    landingSettle = 0,
    shieldBurst = 0,
    squashX = 1,
    squashY = 1,
    walkCycle = 0,
    shieldTimer = 0,
    invulnTimer = 0,
    scarf,
    time = 0,
    flightActive = false,
    meroCharge = false,
    awakened = false,
    purpleScarf = false,
    cloakId,
  } = opts;

  const resolvedCloakId: CloakId = cloakId ?? (purpleScarf || awakened ? 'purple_particle' : 'emerald');
  const isDefaultCloak = resolvedCloakId === 'emerald';
  const cloakDef = getCloakDef(resolvedCloakId);
  const cloakAccent = isDefaultCloak
    ? CHARACTER_COLORS.dot.silverShade
    : cloakDef.prismatic
      ? `hsl(${Math.round((time * 135) % 360)}, 92%, 58%)`
      : cloakDef.accentHex;
  const cloakSecondary = isDefaultCloak
    ? CHARACTER_COLORS.dot.highlight
    : cloakDef.prismatic
      ? `hsl(${Math.round((time * 135 + 48) % 360)}, 90%, 74%)`
      : cloakDef.secondaryHex;

  if (invulnTimer > 0 && Math.floor(invulnTimer * 18) % 2 === 1 && shieldTimer <= 0) {
    ctx.globalAlpha = 0.45;
  }

  // Radiant Violet Rim Aura strictly when Dot is Awakened (Stage 32 Phase 2-3 / Boss Rush)
  if (awakened) {
    ctx.save();
    const acx = x + w / 2;
    const acy = y + h / 2 - 4;
    const pulse = 32 + Math.sin(time * 8) * 4;
    ctx.fillStyle = 'rgba(168, 85, 247, 0.22)';
    ctx.beginPath();
    ctx.arc(acx, acy, pulse + 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(acx, acy, pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(233, 213, 255, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(acx, acy, pulse - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Mero kinetic electric-blue aura when charged
  if (meroCharge) {
    ctx.save();
    const mcx = x + w / 2;
    const mcy = y + h / 2;
    ctx.strokeStyle = CHARACTER_COLORS.mero.main;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(mcx, mcy, 28 + Math.sin(time * 12) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = CHARACTER_COLORS.mero.highlight;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mcx, mcy, 33 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Radiant shield summon burst halo
  if (shieldBurst > 0) {
    ctx.save();
    const rcx = x + w / 2;
    const rcy = y + h / 2 - 4;
    ctx.globalAlpha = shieldBurst * 0.7;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(rcx, rcy, 24 + (1 - shieldBurst) * 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7-node fluid cloth ribbon scarf in world space
  if (scarf && scarf.length > 1) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer dark ink silhouette for crisp depth
    for (let i = 0; i < scarf.length - 1; i++) {
      const n0 = scarf[i];
      const n1 = scarf[i + 1];
      const next = scarf[Math.min(scarf.length - 1, i + 2)];
      const mx = (n1.x + next.x) * 0.5;
      const my = (n1.y + next.y) * 0.5;
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = Math.max(5.5, 13.5 - i * 1.45);
      ctx.beginPath();
      ctx.moveTo(n0.x, n0.y);
      ctx.quadraticCurveTo(n1.x, n1.y, i === scarf.length - 2 ? n1.x : mx, i === scarf.length - 2 ? n1.y : my);
      ctx.stroke();
    }

    // Crisp white upper weave + equipped cloak / awakened purple weave
    for (let i = 0; i < scarf.length - 1; i++) {
      const n0 = scarf[i];
      const n1 = scarf[i + 1];
      const next = scarf[Math.min(scarf.length - 1, i + 2)];
      const mx = (n1.x + next.x) * 0.5;
      const my = (n1.y + next.y) * 0.5;
      ctx.strokeStyle = awakened
        ? i % 2 === 0
          ? '#A855F7'
          : '#C084FC'
        : i >= scarf.length - 3
          ? cloakSecondary
          : CHARACTER_COLORS.dot.white;
      ctx.lineWidth = Math.max(3, 10.5 - i * 1.35);
      ctx.beginPath();
      ctx.moveTo(n0.x, n0.y);
      ctx.quadraticCurveTo(n1.x, n1.y, i === scarf.length - 2 ? n1.x : mx, i === scarf.length - 2 ? n1.y : my);
      ctx.stroke();

      if (i < scarf.length - 2) {
        ctx.strokeStyle = awakened
          ? '#9333EA'
          : cloakDef.prismatic
            ? `hsl(${Math.round((time * 145 + i * 36) % 360)}, 92%, 58%)`
            : cloakAccent;
        ctx.lineWidth = Math.max(1.4, (awakened || resolvedCloakId === 'purple_particle' ? 3.8 : 3.2) - i * 0.3);
        ctx.beginPath();
        ctx.moveTo(n0.x, n0.y + 2.5);
        ctx.lineTo(n1.x, n1.y + 2.2);
        ctx.stroke();
      }
    }

    // Scarf tail trailing square pixels (Radiant Purple ~75% + White ~25%)
    const tail = scarf[scarf.length - 1];
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(tail.x - facing * 3, tail.y - 4, 4.2, 4.2);
    ctx.fillStyle = '#C084FC';
    ctx.fillRect(tail.x - facing * 9, tail.y + 3, 4.0, 4.0);
    ctx.fillStyle = '#9333EA';
    ctx.fillRect(tail.x - facing * 14, tail.y - 4, 4.2, 4.2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(tail.x - facing * 19, tail.y + 1, 3.6, 3.6);
    ctx.restore();
  }

  const cx = x + w / 2;
  const bottomY = y + h;
  const computedSprint = Math.max(sprintFactor, Math.min(1, Math.abs(vx) / 290));
  const airTilt = !grounded ? Math.max(-0.08, Math.min(0.1, vy * 0.00014)) * facing : 0;
  const lean =
    Math.max(-0.24, Math.min(0.24, vx * 0.00072)) +
    airTilt +
    (sadEyes ? facing * 0.05 : 0);

  ctx.save();
  ctx.translate(cx, bottomY);
  ctx.rotate(lean);
  ctx.scale(facing * squashX, squashY);

  const scale = h / 56;
  ctx.scale(scale, scale);

  // Acrobatic Hornet-style stride & idle breathing
  const moving = Math.abs(vx) > 15;
  const stride = Math.sin(walkCycle) * (moving ? 5.5 + computedSprint * 2.5 : 0);
  const strideLift = moving && grounded ? Math.abs(Math.sin(walkCycle)) * -2.2 : 0;
  const idleBob = !moving && grounded ? Math.sin(time * 3.2) * 1.1 : 0;
  const settleFlare = Math.sin(landingSettle * Math.PI) * 3.8;
  ctx.translate(0, idleBob + strideLift);

  // Crisp dark legs with agile stride tuck in air
  const inAir = !grounded;
  const backLegX = inAir ? -8 : -7 + stride * 0.72;
  const frontLegX = inAir ? 6 : 6 - stride * 0.72;
  const legY = inAir ? (vy < 0 ? -7 : -4) : -5;

  ctx.fillStyle = '#09090B';
  ctx.beginPath();
  ctx.ellipse(backLegX, legY, 4.4, 6.2, inAir ? 0.35 : 0.18, 0, Math.PI * 2);
  ctx.ellipse(frontLegX, legY, 4.4, 6.2, inAir ? -0.25 : -0.18, 0, Math.PI * 2);
  ctx.fill();
  // Boot highlights (Purple back foot / White front foot when awakened; crisp white otherwise)
  ctx.fillStyle = awakened ? '#A855F7' : '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(backLegX + 0.5, legY + 1, 2.8, 3.8, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(frontLegX + 0.5, legY + 1, 2.8, 3.8, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Trailing back arm
  ctx.fillStyle = awakened ? '#A855F7' : '#E4E4E7';
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(-12 - computedSprint * 2, -16 + stride * 0.25, 3.6, 6.2, 0.5 + computedSprint * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flowing Pure Silver-White Cloak (or Purple Awakened Split Cloak matching reference)
  const hemSweep = -computedSprint * 6 - settleFlare;
  ctx.fillStyle = awakened ? '#A855F7' : CHARACTER_COLORS.dot.white;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-13, -30);
  ctx.quadraticCurveTo(-21 + hemSweep * 0.5, -14, -17 + hemSweep, -5 + settleFlare * 0.3);
  ctx.lineTo(12 + settleFlare * 0.6, -5 + settleFlare * 0.3);
  ctx.lineTo(15 + settleFlare * 0.4, -11);
  ctx.lineTo(12, -16);
  ctx.lineTo(17, -22);
  ctx.lineTo(13, -30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (awakened) {
    // Purple Awakened Dot: Purple trailing half (#A855F7 / #C084FC / #9333EA) + White leading half (#FFFFFF)
    ctx.fillStyle = '#C084FC';
    ctx.beginPath();
    ctx.moveTo(-12.5, -29);
    ctx.quadraticCurveTo(-18 + hemSweep * 0.4, -15, -15 + hemSweep * 0.7, -6);
    ctx.lineTo(-1, -6);
    ctx.quadraticCurveTo(0, -17, -1, -29);
    ctx.closePath();
    ctx.fill();

    // Deep purple fold shadow along trailing edge
    ctx.fillStyle = '#9333EA';
    ctx.beginPath();
    ctx.moveTo(-13, -29);
    ctx.quadraticCurveTo(-20 + hemSweep * 0.5, -15, -16.5 + hemSweep, -5.5);
    ctx.lineTo(-10 + hemSweep * 0.6, -5.5);
    ctx.quadraticCurveTo(-13, -16, -9, -29);
    ctx.closePath();
    ctx.fill();

    // Crisp White front half of cloak
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-1, -29);
    ctx.lineTo(13, -29.5);
    ctx.lineTo(16.5, -22);
    ctx.lineTo(12, -16);
    ctx.lineTo(14.5 + settleFlare * 0.4, -11);
    ctx.lineTo(11.5 + settleFlare * 0.5, -5.5);
    ctx.lineTo(-1, -5.5);
    ctx.closePath();
    ctx.fill();

    // Stepped pixel breakup notches & floating purple squares off trailing hem
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(-23 + hemSweep, -16, 4.2, 4.2);
    ctx.fillStyle = '#C084FC';
    ctx.fillRect(-27 + hemSweep, -10, 3.8, 3.8);
    ctx.fillStyle = '#9333EA';
    ctx.fillRect(-21 + hemSweep, -6, 3.5, 3.5);
  } else {
    // Right cloak shading/accent panel (clean Silver-White highlight on default, or equipped cloak accent)
    ctx.fillStyle = isDefaultCloak ? CHARACTER_COLORS.dot.highlight : cloakAccent;
    ctx.beginPath();
    ctx.moveTo(1, -28);
    ctx.lineTo(13, -30);
    ctx.lineTo(16, -22);
    ctx.lineTo(11.5, -16);
    ctx.lineTo(14.5 + settleFlare * 0.4, -11);
    ctx.lineTo(11 + settleFlare * 0.5, -5.5);
    ctx.lineTo(-1, -5.5);
    ctx.quadraticCurveTo(2, -16, 1, -28);
    ctx.closePath();
    ctx.fill();
  }

  // Cool silver / violet fold contour lines
  ctx.strokeStyle = awakened
    ? 'rgba(9, 9, 11, 0.45)'
    : isDefaultCloak
      ? CHARACTER_COLORS.dot.silverShade
      : 'rgba(9, 9, 11, 0.32)';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.quadraticCurveTo(-8, -14, -7, -6);
  ctx.moveTo(5, -24);
  ctx.quadraticCurveTo(6, -15, 6, -6);
  ctx.stroke();

  // Static ribbon scarf tail when no physics scarf array is passed (e.g. menus / story)
  if (!scarf || scarf.length <= 1) {
    const wave = Math.sin(time * 5.2) * 3.5;
    ctx.fillStyle = awakened ? '#A855F7' : CHARACTER_COLORS.dot.white;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, -28);
    ctx.quadraticCurveTo(-26, -32 + wave, -39, -23 + wave);
    ctx.quadraticCurveTo(-27, -16 + wave, -10, -23);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = awakened
      ? '#9333EA'
      : isDefaultCloak
        ? CHARACTER_COLORS.dot.silverShade
        : cloakAccent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -24);
    ctx.quadraticCurveTo(-25, -21 + wave, -35, -22 + wave);
    ctx.stroke();

    // Scarf trailing square pixels: Radiant Purple ~75% + White ~25%
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(-43, -27 + wave, 4.2, 4.2);
    ctx.fillStyle = '#C084FC';
    ctx.fillRect(-36, -17 + wave, 4.0, 4.0);
    ctx.fillStyle = '#9333EA';
    ctx.fillRect(-48, -22 + wave, 4.0, 4.0);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-53, -26 + wave, 3.5, 3.5);
  }

  // Front arm
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(
    pushing ? 15 : 10,
    pushing ? -18 : -16 - stride * 0.2,
    4.0,
    6.8,
    pushing ? -1.15 : -0.35 - computedSprint * 0.25,
    0,
    Math.PI * 2
  );
  ctx.fill();
  ctx.stroke();

  // Collar contour line
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-13, -28);
  ctx.quadraticCurveTo(0, -22, 13, -28);
  ctx.stroke();

  // Pointed Silver-White hood (or Split White/Purple Awakened Hood matching reference)
  const hoodTilt = sadEyes ? 3 : 0;
  ctx.fillStyle = CHARACTER_COLORS.dot.white;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17, -34 + hoodTilt * 0.4);
  ctx.bezierCurveTo(-21, -49, -7, -60 + hoodTilt, -16 - computedSprint * 3, -67 + hoodTilt);
  ctx.bezierCurveTo(2, -62 + hoodTilt * 0.5, 18, -50, 17, -35);
  ctx.bezierCurveTo(16, -27, 8, -25, 0, -25);
  ctx.bezierCurveTo(-9, -25, -16, -28, -17, -34 + hoodTilt * 0.4);
  ctx.closePath();
  ctx.fill();

  if (awakened) {
    // Purple Awakened Hood back-to-crest half (#C084FC / #A855F7 / #9333EA)
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.moveTo(-17, -34 + hoodTilt * 0.4);
    ctx.bezierCurveTo(-21, -49, -7, -60 + hoodTilt, -16 - computedSprint * 3, -67 + hoodTilt);
    ctx.bezierCurveTo(-2, -60 + hoodTilt * 0.5, -1, -44, -2, -25);
    ctx.bezierCurveTo(-10, -25, -16, -28, -17, -34 + hoodTilt * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#C084FC';
    ctx.beginPath();
    ctx.moveTo(-16 - computedSprint * 3, -67 + hoodTilt);
    ctx.bezierCurveTo(-5, -58, -3, -44, -2, -26);
    ctx.bezierCurveTo(-7, -42, -9, -56, -16 - computedSprint * 3, -67 + hoodTilt);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#9333EA';
    ctx.beginPath();
    ctx.moveTo(-17, -34 + hoodTilt * 0.4);
    ctx.bezierCurveTo(-21, -49, -7, -60 + hoodTilt, -16 - computedSprint * 3, -67 + hoodTilt);
    ctx.bezierCurveTo(-11, -56, -14, -44, -14.5, -34);
    ctx.closePath();
    ctx.fill();
  } else {
    // Subtle hood fold shading along back crest (cool silver by default, or equipped cloak trim)
    ctx.fillStyle = isDefaultCloak ? CHARACTER_COLORS.dot.silverShade : cloakAccent;
    ctx.beginPath();
    ctx.moveTo(-16 - computedSprint * 3, -67 + hoodTilt);
    ctx.bezierCurveTo(-9, -58, -13, -45, -16.5, -35);
    ctx.bezierCurveTo(-11, -46, -8, -56, -16 - computedSprint * 3, -67 + hoodTilt);
    ctx.fill();
  }

  // Re-stroke hood outline cleanly over split fill
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-17, -34 + hoodTilt * 0.4);
  ctx.bezierCurveTo(-21, -49, -7, -60 + hoodTilt, -16 - computedSprint * 3, -67 + hoodTilt);
  ctx.bezierCurveTo(2, -62 + hoodTilt * 0.5, 18, -50, 17, -35);
  ctx.bezierCurveTo(16, -27, 8, -25, 0, -25);
  ctx.bezierCurveTo(-9, -25, -16, -28, -17, -34 + hoodTilt * 0.4);
  ctx.closePath();
  ctx.stroke();

  // Pure Black (#000000) face opening
  ctx.fillStyle = CHARACTER_COLORS.dot.face;
  ctx.beginPath();
  ctx.ellipse(2.2, -37 + hoodTilt * 0.35, 11.6, 10.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Contextual Expressive Eyes (Glowing Purple-haloed + Crisp White when Awakened; Pure White by default)
  const focused = pushing || resolvedEyes || computedSprint > 0.72;
  const eyeH = blinking
    ? 1.7
    : hurt
      ? 8.4
      : alertFall
        ? 8.8
        : sadEyes
          ? 3.8
          : focused
            ? 4.3
            : 6.4;
  const eyeW = hurt || alertFall ? 6.0 : 5.4;
  const eyeY = -37 + hoodTilt * 0.35 - eyeH / 2 + (pushing ? 0.5 : alertFall ? 0.8 : 0);

  if (awakened && !blinking) {
    // Purple outer radiant eye halo matching reference
    ctx.fillStyle = '#A855F7';
    roundRectPath(ctx, -5.8, eyeY - 1.3, eyeW + 2.6, eyeH + 2.6, 2.8);
    ctx.fill();
    roundRectPath(ctx, 2.9, eyeY - 1.3, eyeW + 2.6, eyeH + 2.6, 2.8);
    ctx.fill();
  }

  ctx.fillStyle = CHARACTER_COLORS.dot.eyes;
  if (blinking) {
    roundRectPath(ctx, -4.5, eyeY, 5.4, 1.8, 1);
    ctx.fill();
    roundRectPath(ctx, 4.2, eyeY, 5.4, 1.8, 1);
    ctx.fill();
  } else if (sadEyes) {
    // Shy / downcast eyes
    roundRectPath(ctx, -4.4, eyeY + 1.5, 5.0, 3.8, 1.5);
    ctx.fill();
    roundRectPath(ctx, 4.0, eyeY + 1.5, 5.0, 3.8, 1.5);
    ctx.fill();
  } else if (focused) {
    // Sharp narrowed Hornet-like focus eyes (angled brow cut)
    ctx.beginPath();
    ctx.moveTo(-4.6, eyeY - 0.5);
    ctx.lineTo(1.1, eyeY + 1.1);
    ctx.lineTo(1.1, eyeY + eyeH);
    ctx.lineTo(-4.6, eyeY + eyeH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(4.0, eyeY + 1.1);
    ctx.lineTo(9.8, eyeY - 0.5);
    ctx.lineTo(9.8, eyeY + eyeH);
    ctx.lineTo(4.0, eyeY + eyeH);
    ctx.closePath();
    ctx.fill();
  } else {
    roundRectPath(ctx, -4.5, eyeY, eyeW, eyeH, 2.2);
    ctx.fill();
    roundRectPath(ctx, 4.2, eyeY, eyeW, eyeH, 2.2);
    ctx.fill();
  }

  ctx.restore();

  // Miv's Emerald Leaf Shield around Dot
  if (shieldTimer > 0) {
    ctx.save();
    const shieldCx = x + w / 2;
    const shieldCy = y + h / 2 - 4;
    const radius = Math.max(w, h) * 0.78;
    const pulse = 1 + Math.sin(time * 9) * 0.05;
    ctx.translate(shieldCx, shieldCy);
    ctx.scale(pulse, pulse);

    ctx.fillStyle = 'rgba(0, 184, 124, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = CHARACTER_COLORS.miv.main;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([10, 6]);
    ctx.rotate(time * 2.4);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Outer highlight ring
    ctx.strokeStyle = CHARACTER_COLORS.miv.highlight;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.stroke();

    // 3 orbiting leaf shards
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const lx = Math.cos(ang) * radius;
      const ly = Math.sin(ang) * radius;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang + Math.PI / 2);
      ctx.fillStyle = i === 0 ? CHARACTER_COLORS.miv.highlight : CHARACTER_COLORS.miv.main;
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.quadraticCurveTo(6, 0, 0, 7);
      ctx.quadraticCurveTo(-6, 0, 0, -7);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;

  // Rafif carrying Dot during Origami Flight
  if (flightActive) {
    drawRafif(ctx, x + w / 2, y - 14, 0.68, time * 1.9);
  }
}

export function drawMiv(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  time = 0,
  spiritMode = false
) {
  ctx.save();
  const bob = Math.sin(time * 3.1 + 0.8) * (spiritMode ? 4 : 2.8);
  ctx.translate(x, y + bob);
  ctx.scale(scale, scale);

  if (spiritMode) {
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
    ctx.beginPath();
    ctx.arc(2, -26, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft outer glow halo in bright spirit mode
  const apexX = 15;
  const apexY = -58;

  // 1. Curved White Stem Hook extending gracefully from bottom-left base
  ctx.save();
  ctx.strokeStyle = CHARACTER_COLORS.miv.leftEye;
  ctx.lineCap = 'round';
  ctx.lineWidth = 8.4;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(-5, 2, -16, 6, -24, -4);
  ctx.stroke();

  ctx.strokeStyle = CHARACTER_COLORS.miv.white;
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.6;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(-5, 2, -16, 6, -24, -4);
  ctx.stroke();
  ctx.restore();

  // 2. Plump Pointed Split-Leaf Body (Tilted toward top-right apex)
  // Left Half: Crisp Pure White (#FFFFFF) bounded by outer left curve & S-curved vein
  ctx.fillStyle = CHARACTER_COLORS.miv.white;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.bezierCurveTo(-4, -50, -19, -33, -15, -16);
  ctx.bezierCurveTo(-13, -8, -7, -4, -1, -6);
  ctx.bezierCurveTo(-1, -18, 2, -37, apexX, apexY);
  ctx.closePath();
  ctx.fill();

  // Right Half: MIVRA Emerald (#00B87C) with stepped pixel-block notch on lower-right edge
  ctx.fillStyle = CHARACTER_COLORS.miv.main;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.bezierCurveTo(21, -40, 25, -24, 21, -15);
  // Stepped pixel cutout on lower-right emerald edge
  ctx.lineTo(15, -15);
  ctx.lineTo(15, -10);
  ctx.lineTo(19, -10);
  ctx.lineTo(19, -5);
  ctx.lineTo(12, -5);
  ctx.bezierCurveTo(7, -1, 1, -2, -1, -6);
  ctx.bezierCurveTo(-1, -18, 2, -37, apexX, apexY);
  ctx.closePath();
  ctx.fill();

  // Subtle emerald shadow bevel along lower-right curve & crisp emerald highlight near apex
  ctx.fillStyle = CHARACTER_COLORS.miv.shadow;
  ctx.beginPath();
  ctx.moveTo(12, -5);
  ctx.bezierCurveTo(7, -1, 1, -2, -1, -6);
  ctx.bezierCurveTo(3, -5, 8, -5.5, 12, -5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = CHARACTER_COLORS.miv.highlight;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(apexX - 1, apexY + 4);
  ctx.bezierCurveTo(18, -42, 21, -30, 19.5, -19);
  ctx.stroke();

  // Crisp outer ink contour around the split-leaf body (no hood, no black mask)
  ctx.strokeStyle = CHARACTER_COLORS.miv.leftEye;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.bezierCurveTo(-4, -50, -19, -33, -15, -16);
  ctx.bezierCurveTo(-13, -8, -7, -4, -1, -6);
  ctx.bezierCurveTo(1, -2, 7, -1, 12, -5);
  ctx.lineTo(19, -5);
  ctx.lineTo(19, -10);
  ctx.lineTo(15, -10);
  ctx.lineTo(15, -15);
  ctx.lineTo(21, -15);
  ctx.bezierCurveTo(25, -24, 21, -40, apexX, apexY);
  ctx.closePath();
  ctx.stroke();

  // Smooth S-curved center dividing vein extending smoothly from apex into base
  ctx.strokeStyle = CHARACTER_COLORS.miv.leftEye;
  ctx.lineWidth = 2.0;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(apexX, apexY);
  ctx.bezierCurveTo(2, -38, -1, -20, -1, -6);
  ctx.stroke();

  // 3. Dual-Contrast Rounded-Square Eyes with Periodic Blink
  const blink = (time * 0.42 + 0.3) % 1 > 0.96;
  if (blink) {
    ctx.fillStyle = CHARACTER_COLORS.miv.leftEye;
    ctx.fillRect(-10.5, -26.5, 5.6, 1.8);
    ctx.fillStyle = CHARACTER_COLORS.miv.rightEye;
    ctx.fillRect(6.2, -26.5, 5.6, 1.8);
  } else {
    // Left eye (on White half): Pure Black (#09090B) + white highlight
    ctx.fillStyle = CHARACTER_COLORS.miv.leftEye;
    roundRectPath(ctx, -10.5, -29.5, 5.6, 6.4, 2.0);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.miv.rightEye;
    ctx.fillRect(-7.6, -28.2, 1.8, 1.8);

    // Right eye (on Emerald half): Pure White (#FFFFFF) + emerald highlight
    ctx.fillStyle = CHARACTER_COLORS.miv.rightEye;
    roundRectPath(ctx, 6.2, -29.5, 5.6, 6.4, 2.0);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.miv.main;
    ctx.fillRect(9.1, -28.2, 1.8, 1.8);
  }

  // 4. Small Friendly Dual-Tone Smile across the lower S-vein
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.strokeStyle = CHARACTER_COLORS.miv.leftEye;
  ctx.beginPath();
  ctx.moveTo(-2.8, -19);
  ctx.quadraticCurveTo(-0.5, -16.8, 0.8, -17.3);
  ctx.stroke();

  ctx.strokeStyle = CHARACTER_COLORS.miv.rightEye;
  ctx.beginPath();
  ctx.moveTo(0.8, -17.3);
  ctx.quadraticCurveTo(2.4, -17.2, 4.2, -19.2);
  ctx.stroke();

  // 5. 7 Floating Emerald Square Pixels gently bobbing beside the lower-right pixel cutout
  const pixOffsets = [
    { x: 24, y: -30, s: 3.4, ph: 0.2 },
    { x: 29, y: -24, s: 3.8, ph: 1.1 },
    { x: 23, y: -19, s: 3.2, ph: 2.0 },
    { x: 31, y: -15, s: 3.5, ph: 0.7 },
    { x: 24, y: -11, s: 4.0, ph: 1.7 },
    { x: 28, y: -6, s: 3.2, ph: 2.5 },
    { x: 21, y: -3, s: 3.0, ph: 3.1 },
  ];
  for (let i = 0; i < pixOffsets.length; i++) {
    const px = pixOffsets[i];
    const py = px.y + Math.sin(time * 3.8 + px.ph) * 2.2;
    ctx.fillStyle = i % 3 === 1 ? CHARACTER_COLORS.miv.highlight : CHARACTER_COLORS.miv.main;
    ctx.fillRect(px.x, py, px.s, px.s);
  }

  ctx.restore();
}

export function drawRafif(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  time = 0
) {
  ctx.save();
  const hover = Math.sin(time * 3.6 + 1.4) * 5;
  const wingFlap = Math.sin(time * 6.8) * 6.5;
  ctx.translate(x, y + hover);
  ctx.scale(scale, scale);

  // Luminous Pure Yellow spirit halo (zero orange/red)
  ctx.fillStyle = 'rgba(255, 230, 0, 0.18)';
  ctx.beginPath();
  ctx.arc(0, -18, 25, 0, Math.PI * 2);
  ctx.fill();

  // Origami pure white head & chest
  ctx.fillStyle = CHARACTER_COLORS.rafif.white;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.lineTo(-10, -35);
  ctx.lineTo(5, -26);
  ctx.lineTo(9, -10);
  ctx.lineTo(-12, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Crisp paper-fold crease lines + shadow facet
  ctx.fillStyle = '#E4E4E7';
  ctx.beginPath();
  ctx.moveTo(-12, -8);
  ctx.lineTo(9, -10);
  ctx.lineTo(18, -5);
  ctx.lineTo(-4, -2);
  ctx.closePath();
  ctx.fill();

  // Multi-faceted Solar-Gold Origami Head Crest (#FFB800 main + #FFD447 highlight)
  ctx.fillStyle = CHARACTER_COLORS.rafif.main;
  ctx.beginPath();
  ctx.moveTo(-10, -35);
  ctx.lineTo(-2, -42);
  ctx.lineTo(2, -28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.rafif.highlight;
  ctx.beginPath();
  ctx.moveTo(-10, -35);
  ctx.lineTo(-2, -42);
  ctx.lineTo(-4, -33);
  ctx.closePath();
  ctx.fill();

  // Sharp Origami Beak (White upper / Solar-Gold lower accent)
  ctx.fillStyle = CHARACTER_COLORS.rafif.white;
  ctx.beginPath();
  ctx.moveTo(-22, -22);
  ctx.lineTo(-33, -20);
  ctx.lineTo(-22, -18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.rafif.main;
  ctx.beginPath();
  ctx.moveTo(-22, -20);
  ctx.lineTo(-33, -20);
  ctx.lineTo(-22, -16.5);
  ctx.closePath();
  ctx.fill();

  // Pure black eye (#09090B) with periodic blink
  const blink = (time * 0.37 + 0.7) % 1 > 0.96;
  ctx.fillStyle = CHARACTER_COLORS.rafif.eye;
  if (blink) {
    ctx.fillRect(-16, -24.5, 5, 1.6);
  } else {
    roundRectPath(ctx, -16, -27, 5, 5.2, 1.5);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.rafif.white;
    ctx.fillRect(-15, -26, 1.8, 1.8);
  }

  // Multi-faceted 3D Solar-Gold Origami Wings (#FFB800 main, #FFD447 lit facet, #D99000 inner shaded facet)
  ctx.fillStyle = CHARACTER_COLORS.rafif.main;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-2, -22);
  ctx.lineTo(27, -43 + wingFlap);
  ctx.lineTo(31, -24 + wingFlap * 0.6);
  ctx.lineTo(8, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lit Solar-Gold upper leading wing triangle (#FFD447)
  ctx.fillStyle = CHARACTER_COLORS.rafif.highlight;
  ctx.beginPath();
  ctx.moveTo(-2, -22);
  ctx.lineTo(27, -43 + wingFlap);
  ctx.lineTo(15, -26 + wingFlap * 0.45);
  ctx.closePath();
  ctx.fill();

  // Shaded/Inner Solar-Gold wing facet (#D99000)
  ctx.fillStyle = CHARACTER_COLORS.rafif.shadow;
  ctx.beginPath();
  ctx.moveTo(4, -18);
  ctx.lineTo(33, -32 + wingFlap * 0.5);
  ctx.lineTo(22, -14);
  ctx.closePath();
  ctx.fill();

  // Crisp White inner wing fold highlight
  ctx.fillStyle = CHARACTER_COLORS.rafif.white;
  ctx.beginPath();
  ctx.moveTo(2, -19);
  ctx.lineTo(17, -29 + wingFlap * 0.5);
  ctx.lineTo(12, -16);
  ctx.closePath();
  ctx.fill();

  // Faceted Solar-Gold Origami Tail
  ctx.fillStyle = CHARACTER_COLORS.rafif.main;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(33, -2);
  ctx.lineTo(24, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.rafif.shadow;
  ctx.beginPath();
  ctx.moveTo(14, -8);
  ctx.lineTo(27, 2);
  ctx.lineTo(24, 7);
  ctx.closePath();
  ctx.fill();

  // Dissolving Solar-Gold & White wingtip pixels
  ctx.fillStyle = CHARACTER_COLORS.rafif.highlight;
  ctx.fillRect(32, -39 + wingFlap, 4, 4);
  ctx.fillStyle = CHARACTER_COLORS.rafif.white;
  ctx.fillRect(37, -28 + wingFlap * 0.5, 3.5, 3.5);
  ctx.fillStyle = CHARACTER_COLORS.rafif.main;
  ctx.fillRect(30, -47 + wingFlap, 3, 3);

  ctx.restore();
}

export function drawMero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1,
  time = 0
) {
  ctx.save();
  const hop = Math.abs(Math.sin(time * 2.8 + 2.1)) * -4;
  ctx.translate(x, y + hop);
  ctx.scale(scale, scale);

  // Electric Blue kinetic aura glow
  ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
  ctx.beginPath();
  ctx.arc(0, -22, 24, 0, Math.PI * 2);
  ctx.fill();

  // Agile Tail (Electric Blue + Sky Blue highlight + White spark pixels)
  ctx.fillStyle = CHARACTER_COLORS.mero.main;
  ctx.beginPath();
  ctx.moveTo(8, -6);
  ctx.quadraticCurveTo(26, -4, 29, -20);
  ctx.quadraticCurveTo(18, -16, 10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.mero.highlight;
  ctx.fillRect(28, -24, 4, 4);
  ctx.fillStyle = CHARACTER_COLORS.mero.white;
  ctx.fillRect(32, -18, 3, 3);

  // Left White Leaf-Ear
  ctx.fillStyle = CHARACTER_COLORS.mero.white;
  ctx.strokeStyle = CHARACTER_COLORS.mero.eye;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-6, -34);
  ctx.quadraticCurveTo(-24, -42, -22, -58);
  ctx.quadraticCurveTo(-6, -54, -4, -34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = CHARACTER_COLORS.mero.eye;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-6, -36);
  ctx.lineTo(-16, -50);
  ctx.stroke();

  // Right Electric Blue Leaf-Ear (#2563EB main, #1D4ED8 shadow fold, #60A5FA floating pixels)
  ctx.fillStyle = CHARACTER_COLORS.mero.main;
  ctx.beginPath();
  ctx.moveTo(6, -34);
  ctx.quadraticCurveTo(24, -42, 22, -58);
  ctx.quadraticCurveTo(6, -54, 4, -34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.mero.shadow;
  ctx.beginPath();
  ctx.moveTo(8, -36);
  ctx.quadraticCurveTo(17, -43, 18, -53);
  ctx.quadraticCurveTo(12, -48, 6, -35);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = CHARACTER_COLORS.mero.eye;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = CHARACTER_COLORS.mero.highlight;
  ctx.fillRect(15, -46, 4.5, 4.5);
  ctx.fillStyle = CHARACTER_COLORS.mero.main;
  ctx.fillRect(23, -52, 4, 4);
  ctx.fillStyle = CHARACTER_COLORS.mero.highlight;
  ctx.fillRect(26, -44, 3, 3);

  // Body & Head (Split Pure White + Electric Blue)
  ctx.fillStyle = CHARACTER_COLORS.mero.white;
  ctx.beginPath();
  ctx.arc(0, -24, 14, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = CHARACTER_COLORS.mero.main;
  ctx.beginPath();
  ctx.arc(0, -24, 14, -Math.PI * 0.35, Math.PI * 0.55);
  ctx.lineTo(0, -24);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = CHARACTER_COLORS.mero.eye;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -24, 14, 0, Math.PI * 2);
  ctx.stroke();

  // Agile Torso
  ctx.fillStyle = CHARACTER_COLORS.mero.white;
  ctx.beginPath();
  ctx.ellipse(-3, -9, 9, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CHARACTER_COLORS.mero.main;
  ctx.beginPath();
  ctx.moveTo(-6, -3);
  ctx.lineTo(9, -15);
  ctx.quadraticCurveTo(12, -2, 4, 0);
  ctx.closePath();
  ctx.fill();

  // Dual-contrast expressive eyes (#18181B on left white / #FFFFFF + #60A5FA on right blue)
  const blink = (time * 0.48 + 0.15) % 1 > 0.96;
  if (blink) {
    ctx.fillStyle = CHARACTER_COLORS.mero.eye;
    ctx.fillRect(-7, -25.5, 4.5, 1.5);
    ctx.fillStyle = CHARACTER_COLORS.mero.white;
    ctx.fillRect(2.5, -25.5, 4.5, 1.5);
  } else {
    ctx.fillStyle = CHARACTER_COLORS.mero.eye;
    roundRectPath(ctx, -7, -28, 4.5, 5.5, 1.5);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.mero.white;
    ctx.fillRect(-5.5, -27, 1.5, 1.5);

    ctx.fillStyle = CHARACTER_COLORS.mero.white;
    roundRectPath(ctx, 2.5, -28, 4.5, 5.5, 1.5);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.mero.highlight;
    ctx.fillRect(4, -27, 1.5, 1.5);
  }

  ctx.strokeStyle = CHARACTER_COLORS.mero.eye;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.5, -20);
  ctx.quadraticCurveTo(-1.5, -18, 0, -20);
  ctx.quadraticCurveTo(1.5, -18, 3.5, -20);
  ctx.stroke();

  ctx.restore();
}

export function drawKingNull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size = 64,
  time = 0
) {
  ctx.save();
  const hover = Math.sin(time * 2.2) * 5;
  ctx.translate(x, y + hover);
  const s = size / 64;
  ctx.scale(s, s);

  // Floating glitch pixels around King Null
  for (let i = 0; i < 6; i++) {
    const px = Math.sin(time * 2 + i * 1.4) * 42;
    const py = Math.cos(time * 1.7 + i * 1.9) * 34 - 16;
    ctx.fillStyle = i % 2 === 0 ? CHARACTER_COLORS.kingNull.red : CHARACTER_COLORS.kingNull.deepCrimson;
    ctx.fillRect(px, py, 4.5, 4.5);
  }

  // Cube body (charcoal + dark obsidian bevel)
  ctx.fillStyle = CHARACTER_COLORS.kingNull.bevel;
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 2;
  ctx.fillRect(-28, -46, 56, 56);
  ctx.strokeRect(-28, -46, 56, 56);

  // Right 3D obsidian face
  ctx.fillStyle = CHARACTER_COLORS.kingNull.body;
  ctx.beginPath();
  ctx.moveTo(28, -46);
  ctx.lineTo(38, -38);
  ctx.lineTo(38, 16);
  ctx.lineTo(28, 10);
  ctx.closePath();
  ctx.fill();

  // Jagged Null Crimson Red cracks (#FF1E42 & #B80F2E)
  ctx.strokeStyle = CHARACTER_COLORS.kingNull.red;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-26, -24);
  ctx.lineTo(-14, -18);
  ctx.lineTo(-18, -8);
  ctx.moveTo(26, -30);
  ctx.lineTo(14, -22);
  ctx.lineTo(18, -12);
  ctx.moveTo(-4, 10);
  ctx.lineTo(2, -2);
  ctx.lineTo(10, 8);
  ctx.stroke();

  // Jagged obsidian-charcoal crown base + glowing red 404
  ctx.fillStyle = CHARACTER_COLORS.kingNull.bevel;
  ctx.strokeStyle = CHARACTER_COLORS.kingNull.body;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-22, -52);
  ctx.lineTo(-24, -68);
  ctx.lineTo(-10, -58);
  ctx.lineTo(0, -74);
  ctx.lineTo(10, -58);
  ctx.lineTo(24, -68);
  ctx.lineTo(20, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = CHARACTER_COLORS.kingNull.red;
  ctx.font = '800 13px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('404', 0, -54);

  // Angry pixel brow
  ctx.strokeStyle = CHARACTER_COLORS.kingNull.body;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-18, -32);
  ctx.lineTo(0, -25);
  ctx.lineTo(18, -32);
  ctx.stroke();

  // Cyclops glowing crimson eye (#B80F2E rim, #FF1E42 iris, #FF5C77 core highlight)
  const blink = Math.sin(time * 1.4) > 0.96;
  ctx.fillStyle = CHARACTER_COLORS.kingNull.red;
  if (blink) {
    ctx.fillRect(-13, -19, 26, 3);
  } else {
    ctx.fillStyle = CHARACTER_COLORS.kingNull.deepCrimson;
    ctx.beginPath();
    ctx.arc(0, -18, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.kingNull.red;
    ctx.beginPath();
    ctx.arc(0, -18, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CHARACTER_COLORS.kingNull.coreHighlight;
    ctx.beginPath();
    ctx.arc(-3, -21, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.ellipse(0, -18, 2.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawGlitchCube(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: 1 | -1,
  hitFlash: number,
  time: number
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  const pulse = 1 + Math.sin(time * 6) * 0.03;
  ctx.scale(pulse, 1 / pulse);

  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#27272A';
  ctx.strokeStyle = '#52525B';
  ctx.lineWidth = 2;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Red cracks
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.2);
    ctx.lineTo(-w * 0.15, 0);
    ctx.moveTo(w * 0.35, -h * 0.35);
    ctx.lineTo(w * 0.12, -h * 0.1);
    ctx.stroke();

    // Angry red eyes
    const eyeShift = facing * 3;
    ctx.fillStyle = '#FF1E42';
    ctx.fillRect(-9 + eyeShift, -6, 6, 6);
    ctx.fillRect(3 + eyeShift, -6, 6, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7 + eyeShift, -5, 2, 2);
    ctx.fillRect(5 + eyeShift, -5, 2, 2);

    // Frown
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-6 + eyeShift, 7);
    ctx.quadraticCurveTo(eyeShift, 3, 6 + eyeShift, 7);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawArmoredGuard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  facing: 1 | -1,
  hp: number,
  hitFlash: number
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);

  // Heavy outer armor plate
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#18181B';
  ctx.strokeStyle = hp > 1 ? '#71717A' : '#FF1E42';
  ctx.lineWidth = 3;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Shoulder plates
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(-w / 2 - 4, -h / 2 + 4, 8, 16);
    ctx.fillRect(w / 2 - 4, -h / 2 + 4, 8, 16);

    // Visor slit
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-w * 0.35, -h * 0.2, w * 0.7, 10);

    // Glowing red eyes
    ctx.fillStyle = '#FF1E42';
    const shift = facing * 3;
    ctx.fillRect(-10 + shift, -h * 0.16, 7, 5);
    ctx.fillRect(3 + shift, -h * 0.16, 7, 5);

    // Armor crack if damaged
    if (hp === 1) {
      ctx.strokeStyle = '#FF1E42';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.4);
      ctx.lineTo(0, 0);
      ctx.lineTo(w * 0.25, h * 0.35);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function drawSpikeBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.save();
  ctx.translate(x, y);

  // Spikes along top
  const count = Math.max(2, Math.floor(w / 14));
  const sw = w / count;
  ctx.fillStyle = '#FF1E42';
  for (let i = 0; i < count; i++) {
    ctx.beginPath();
    ctx.moveTo(i * sw + 1, 2);
    ctx.lineTo(i * sw + sw / 2, -10);
    ctx.lineTo((i + 1) * sw - 1, 2);
    ctx.closePath();
    ctx.fill();
  }

  // Cube body
  ctx.fillStyle = '#27272A';
  ctx.strokeStyle = '#E60026';
  ctx.lineWidth = 2.5;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeRect(0, 0, w, h);

  // Scowling red eyes
  ctx.fillStyle = '#FF1E42';
  ctx.fillRect(w * 0.25, h * 0.34, 6, 5);
  ctx.fillRect(w * 0.6, h * 0.34, 6, 5);
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w * 0.28, h * 0.72);
  ctx.lineTo(w * 0.72, h * 0.72);
  ctx.stroke();

  ctx.restore();
}

export function drawBossCubeWarden(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  const shakeX = state === 'telegraph_slam' || state === 'telegraph_charge' ? Math.sin(time * 45) * 4 : 0;
  const squash = state === 'stunned' ? 0.9 : 1;
  ctx.translate(shakeX, 0);
  ctx.scale(1 / squash, squash);

  // Heavy Warden torso
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#18181B';
  ctx.strokeStyle = state === 'stunned' ? '#00B87C' : '#FF1E42';
  ctx.lineWidth = 4;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Huge shoulder pauldrons
    ctx.fillStyle = '#27272A';
    ctx.strokeStyle = '#52525B';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-w / 2 - 12, -h / 2 + 8, 16, 36);
    ctx.strokeRect(-w / 2 - 12, -h / 2 + 8, 16, 36);
    ctx.fillRect(w / 2 - 4, -h / 2 + 8, 16, 36);
    ctx.strokeRect(w / 2 - 4, -h / 2 + 8, 16, 36);

    // Cracks
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.35);
    ctx.lineTo(-w * 0.15, -h * 0.1);
    ctx.moveTo(w * 0.4, -h * 0.25);
    ctx.lineTo(w * 0.15, 0);
    ctx.moveTo(-w * 0.2, h * 0.45);
    ctx.lineTo(0, h * 0.18);
    ctx.lineTo(w * 0.25, h * 0.4);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = state === 'stunned' ? '#FFB800' : '#FF1E42';
    ctx.fillRect(-22, -20, 14, 10);
    ctx.fillRect(8, -20, 14, 10);

    // Vulnerable core on top when stunned
    if (state === 'stunned') {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, -h / 2 - 6, 12 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -h / 2 - 10, 8, 8);
    }
  }

  ctx.restore();
}

export function drawBossCrimsonStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  hitFlash: number,
  time: number,
  laserActive: boolean,
  laserAngle: number,
  floorY: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  const shakeX = state === 'telegraph_slam' ? Math.sin(time * 42) * 4 : 0;
  ctx.translate(shakeX, 0);

  // Hydraulic Stamp Body (Paper White + Crimson Armor)
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#27272A';
  ctx.strokeStyle = state === 'stunned' ? '#00B87C' : '#E60026';
  ctx.lineWidth = 4;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Bottom stamp platen
    ctx.fillStyle = '#E60026';
    ctx.fillRect(-w / 2 - 6, h / 2 - 14, w + 12, 14);

    // Hydraulic side pistons
    ctx.fillStyle = '#E4E4E7';
    ctx.fillRect(-w / 2 + 6, -h / 2 + 8, 12, h - 26);
    ctx.fillRect(w / 2 - 18, -h / 2 + 8, 12, h - 26);

    // Glowing crimson stamp emblem & eye slit
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-26, -12, 52, 18);
    ctx.fillStyle = state === 'stunned' ? '#FFB800' : '#FF1E42';
    ctx.fillRect(-16, -7, 10, 8);
    ctx.fillRect(6, -7, 10, 8);

    // Exposed top pressure valve when pinned & stunned
    if (state === 'stunned') {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, -h / 2 - 10, 13 + Math.sin(time * 10) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-5, -h / 2 - 15, 10, 10);
    }
  }
  ctx.restore();

  // Sweeping laser beam from stamp eye
  if (laserActive) {
    ctx.save();
    const ox = cx;
    const oy = cy;
    const len = Math.max(260, floorY - oy + 180);
    const tx = ox + Math.sin(laserAngle) * len;
    const ty = oy + Math.cos(laserAngle) * len;
    ctx.strokeStyle = 'rgba(255, 30, 66, 0.35)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawBossInkMonolith(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  shieldUp: boolean,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  // Towering Ink Monolith Slab
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#0B1633';
  ctx.strokeStyle = shieldUp ? '#2563EB' : '#00B87C';
  ctx.lineWidth = 4;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Glowing blue calligraphy glyph lines
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.28);
    ctx.lineTo(0, -h * 0.12);
    ctx.lineTo(w * 0.3, -h * 0.28);
    ctx.moveTo(-w * 0.25, h * 0.15);
    ctx.lineTo(w * 0.25, h * 0.15);
    ctx.stroke();

    // Monolith corrupt eye
    ctx.fillStyle = shieldUp ? '#2563EB' : '#FF1E42';
    ctx.beginPath();
    ctx.arc(0, -4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-4, -8, 8, 8);

    // Shield dome when protected
    if (shieldUp) {
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.85)';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 6]);
      ctx.rotate(time * 1.4);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(w, h) * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Cracking vulnerable crown when stunned
    if (!shieldUp || state === 'stunned') {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, -h / 2 - 8, 12 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -h / 2 - 12, 8, 8);
    }
  }

  ctx.restore();
}

export function drawBossKingNull(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  hitFlash: number,
  awakeningTriggered: boolean,
  time: number,
  stateTimer = 0,
  targetPos?: { x: number; y: number }
) {
  const cx = x + w / 2;
  const cy = y + h / 2;

  if (state === 'defeated') {
    // Shattering 404 crown & disintegrating Blood Weapon climax
    const prog = Math.min(1, Math.max(0, 1 - stateTimer / 1.4));
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, 1 - prog * 0.8);
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 + time * 1.4;
      const rad = 18 + prog * 95;
      ctx.fillStyle = i % 2 === 0 ? '#FF1E42' : '#52525B';
      ctx.fillRect(cx + Math.cos(ang) * rad - 5, cy - 28 + Math.sin(ang) * rad - 5, 10, 10);
    }
    // Crown shards flying upward
    ctx.fillStyle = '#FF1E42';
    ctx.font = '800 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('404', cx - prog * 26, cy - 42 - prog * 48);
    ctx.restore();
    return;
  }

  // Aura behind King Null
  ctx.save();
  ctx.fillStyle = hitFlash > 0 ? 'rgba(255,255,255,0.4)' : 'rgba(255, 30, 66, 0.16)';
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.82 + Math.sin(time * 6) * 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  drawKingNull(ctx, cx, cy + 16, w * 0.95, time);

  // Stolen Blood Weapon orbiting in front of King Null holding the Purple Particle (#A855F7)
  const wx = cx - w * 0.62;
  const wy = cy + 4 + Math.sin(time * 4) * 5;
  ctx.save();
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = '#FF1E42';
  ctx.lineWidth = 3;
  ctx.fillRect(wx - 16, wy - 16, 32, 32);
  ctx.strokeRect(wx - 16, wy - 16, 32, 32);
  ctx.fillStyle = awakeningTriggered ? '#C084FC' : '#A855F7';
  ctx.fillRect(wx - 7, wy - 7, 14, 14);

  // During Awakening first 1.4s: massive crimson-purple Blood Weapon beam hits Dot!
  if (state === 'awakening' && stateTimer > 1.4 && targetPos) {
    ctx.strokeStyle = 'rgba(255, 30, 66, 0.42)';
    ctx.lineWidth = 24 + Math.sin(time * 36) * 4;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(targetPos.x, targetPos.y);
    ctx.stroke();

    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(targetPos.x, targetPos.y);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(targetPos.x, targetPos.y);
    ctx.stroke();
  }
  ctx.restore();
}

// Mini-Boss 1: «المُدرّع الشائك» (Thorned Charger)
export function drawMiniBossThornedCharger(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  dir: 1 | -1,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  const shakeX = state === 'telegraph_charge' ? Math.sin(time * 52) * 3.5 : 0;
  const dizzyTilt = state === 'stunned' ? Math.sin(time * 12) * 0.08 : 0;
  ctx.translate(shakeX, 0);
  ctx.rotate(dizzyTilt);

  // Side Crimson Spikes (front & back protruding thorns)
  ctx.fillStyle = '#FF1E42';
  for (let i = -1; i <= 1; i++) {
    const sy = i * 16;
    // Left thorns
    ctx.beginPath();
    ctx.moveTo(-w / 2, sy - 6);
    ctx.lineTo(-w / 2 - 14, sy);
    ctx.lineTo(-w / 2, sy + 6);
    ctx.closePath();
    ctx.fill();
    // Right thorns
    ctx.beginPath();
    ctx.moveTo(w / 2, sy - 6);
    ctx.lineTo(w / 2 + 14, sy);
    ctx.lineTo(w / 2, sy + 6);
    ctx.closePath();
    ctx.fill();
  }

  // Top retractable thorn crest (retracts when stunned so Dot can stomp crystal core!)
  if (state !== 'stunned') {
    for (let sx = -w * 0.34; sx <= w * 0.34; sx += w * 0.34) {
      ctx.beginPath();
      ctx.moveTo(sx - 7, -h / 2);
      ctx.lineTo(sx, -h / 2 - 12);
      ctx.lineTo(sx + 7, -h / 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Heavy cracked charcoal-stone cube body
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#27272A';
  ctx.strokeStyle = state === 'stunned' ? '#00B87C' : '#52525B';
  ctx.lineWidth = 3.5;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2, -h / 2, w, h);

  if (hitFlash <= 0) {
    // Steaming glitch vents on sides
    const steam = Math.sin(time * 9) * 3;
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-w / 2 + 6, h * 0.14, 10, 14);
    ctx.fillRect(w / 2 - 16, h * 0.14, 10, 14);
    if (state === 'telegraph_charge' || state === 'charging') {
      ctx.fillStyle = 'rgba(255, 30, 66, 0.55)';
      ctx.fillRect(-w / 2 - 6, h * 0.08 + steam, 6, 6);
      ctx.fillRect(w / 2, h * 0.08 - steam, 6, 6);
    }

    // Cracks
    ctx.strokeStyle = '#FF1E42';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, -h * 0.32);
    ctx.lineTo(-w * 0.12, -h * 0.1);
    ctx.moveTo(w * 0.35, h * 0.28);
    ctx.lineTo(w * 0.1, h * 0.08);
    ctx.stroke();

    // Glowing Red Visor Slit & Eyes
    const shift = dir * 5;
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-w * 0.34, -12, w * 0.68, 12);
    ctx.fillStyle = state === 'stunned' ? '#FFB800' : '#FF1E42';
    ctx.fillRect(-14 + shift, -9, 9, 6);
    ctx.fillRect(4 + shift, -9, 9, 6);

    // Vulnerable glowing top crystal core when stunned
    if (state === 'stunned') {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, -h / 2 - 8, 11 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, -h / 2 - 12, 8, 8);
    }
  }

  ctx.restore();
}

// Mini-Boss 2: «مقصّ الرقابة» (Crimson Shears)
export function drawMiniBossCrimsonShears(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  const shakeX = state === 'telegraph_slam' ? Math.sin(time * 48) * 3.5 : 0;
  ctx.translate(shakeX, 0);

  const bladeSpread =
    state === 'stunned'
      ? 0.08
      : state === 'slamming'
        ? 0.05
        : 0.22 + Math.abs(Math.sin(time * 7.5)) * 0.32;

  // Dual articulated scissor blades pointing downward
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(0, -8);
    ctx.rotate(side * bladeSpread);
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#E4E4E7';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-side * 7, -6);
    ctx.lineTo(side * 10, -4);
    ctx.lineTo(side * 3, h * 0.56);
    ctx.lineTo(-side * 8, h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson cutting bevel edge
    ctx.fillStyle = '#E60026';
    ctx.beginPath();
    ctx.moveTo(-side * 7, 2);
    ctx.lineTo(-side * 4, 2);
    ctx.lineTo(side * 3, h * 0.54);
    ctx.lineTo(-side * 8, h * 0.44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Upper crimson handle loops
  ctx.strokeStyle = hitFlash > 0 ? '#FFFFFF' : '#E60026';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-18, -h * 0.34, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(18, -h * 0.34, 11, 0, Math.PI * 2);
  ctx.stroke();

  // Central Rivet Housing & Glowing Red Eye
  ctx.fillStyle = '#18181B';
  ctx.strokeStyle = state === 'stunned' ? '#00B87C' : '#E60026';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -12, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = state === 'stunned' ? '#FFB800' : '#FF1E42';
  ctx.beginPath();
  ctx.arc(0, -12, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-2, -14, 4, 4);

  // Exposed Brass Hinge Core on top when embedded in floor (stunned)
  if (state === 'stunned') {
    ctx.fillStyle = '#FFB800';
    ctx.beginPath();
    ctx.arc(0, -h / 2 - 4, 11 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-4, -h / 2 - 8, 8, 8);
  }

  ctx.restore();
}

// Mini-Boss 3: «بندول الأعماق» (Ink Stalker)
export function drawMiniBossInkStalker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  dir: 1 | -1,
  submerged: boolean,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const cy = y + h / 2;
  ctx.translate(cx, cy);

  if (submerged) {
    // Rippling bubbling dorsal fin peeking above ink surface
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#60A5FA';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-22, 14);
    ctx.lineTo(0, -14 + Math.sin(time * 16) * 3);
    ctx.lineTo(22, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  const flipped = state === 'stunned';
  if (flipped) {
    ctx.scale(1, -1);
  }

  // Spiked armored carapace
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#0B1633';
  ctx.strokeStyle = flipped ? '#00B87C' : '#2563EB';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2, h * 0.35);
  ctx.quadraticCurveTo(-w * 0.45, -h * 0.5, 0, -h * 0.48);
  ctx.quadraticCurveTo(w * 0.45, -h * 0.5, w / 2, h * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (hitFlash <= 0) {
    // Dorsal crimson-blue armor spikes
    ctx.fillStyle = '#FF1E42';
    for (let i = -1; i <= 1; i++) {
      const sx = i * 18;
      ctx.beginPath();
      ctx.moveTo(sx - 6, -h * 0.36);
      ctx.lineTo(sx, -h * 0.62);
      ctx.lineTo(sx + 6, -h * 0.36);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing Stalker Eyes
    const shift = dir * 6;
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(-12 + shift, -6, 8, 6);
    ctx.fillRect(4 + shift, -6, 8, 6);

    // Vulnerable luminous underbelly core exposed upward when flipped!
    if (flipped) {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, h * 0.34, 12 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-4, h * 0.34 - 4, 8, 8);
    }
  }

  ctx.restore();
}

// Mini-Boss 4: «ظلّ نيل ERR-01» (Null Sentinel)
export function drawMiniBossNullSentinel(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  state: string,
  dir: 1 | -1,
  hitFlash: number,
  time: number
) {
  ctx.save();
  const cx = x + w / 2;
  const bottomY = y + h;
  const tilt =
    state === 'charging'
      ? dir * 0.22
      : state === 'stunned'
        ? Math.sin(time * 10) * 0.08
        : dir * 0.08;

  ctx.translate(cx, bottomY);
  ctx.rotate(tilt);
  ctx.scale(dir, 1);

  // Glitch mirage aura behind sentinel
  ctx.fillStyle = state === 'stunned' ? 'rgba(0, 184, 124, 0.22)' : 'rgba(168, 85, 247, 0.18)';
  ctx.beginPath();
  ctx.arc(0, -h * 0.48, w * 0.72 + Math.sin(time * 10) * 3, 0, Math.PI * 2);
  ctx.fill();

  // Trailing 404 Glitch Scarf Ribbons
  const wave = Math.sin(time * 9) * 6;
  ctx.strokeStyle = '#FF1E42';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -h * 0.56);
  ctx.quadraticCurveTo(-28, -h * 0.62 + wave, -44, -h * 0.44 - wave * 0.6);
  ctx.stroke();
  ctx.strokeStyle = '#A855F7';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -h * 0.52);
  ctx.quadraticCurveTo(-24, -h * 0.42 - wave, -40, -h * 0.34 + wave);
  ctx.stroke();

  // Floating glitch pixel specks around trailing scarf
  ctx.fillStyle = '#FF1E42';
  ctx.fillRect(-48, -h * 0.5 + wave, 4, 4);
  ctx.fillStyle = '#A855F7';
  ctx.fillRect(-38, -h * 0.3 - wave, 4, 4);

  // Jagged Dark Cloak Silhouette
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#18181B';
  ctx.strokeStyle = state === 'stunned' ? '#00B87C' : '#FF1E42';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-16, -h * 0.56);
  ctx.lineTo(-22, -4);
  ctx.lineTo(-9, -9);
  ctx.lineTo(0, -2);
  ctx.lineTo(10, -9);
  ctx.lineTo(22, -4);
  ctx.lineTo(16, -h * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pointed Hooded Mirror-Helm (reminiscent of corrupted Dot silhouette)
  ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#27272A';
  ctx.strokeStyle = state === 'stunned' ? '#FFB800' : '#A855F7';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-18, -h * 0.56);
  ctx.bezierCurveTo(-22, -h * 0.85, -10, -h * 0.98, -17, -h * 1.12);
  ctx.bezierCurveTo(2, -h * 1.02, 20, -h * 0.84, 18, -h * 0.56);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (hitFlash <= 0) {
    // Black Face Opening & Glowing Crimson Eyes
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.ellipse(2, -h * 0.66, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = state === 'stunned' ? '#FFB800' : '#FF1E42';
    ctx.fillRect(-4, -h * 0.69, 5, 5);
    ctx.fillRect(5, -h * 0.69, 5, 5);

    // Subtle ERR-01 tag above hood during telegraph
    if (state === 'telegraph_charge' || state === 'telegraph_slam') {
      ctx.fillStyle = '#FF1E42';
      ctx.font = '800 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ERR-01', 0, -h * 1.16);
    }

    // Exposed glowing Solar/Emerald visor core when stunned!
    if (state === 'stunned') {
      ctx.fillStyle = '#00B87C';
      ctx.beginPath();
      ctx.arc(0, -h * 1.14, 10 + Math.sin(time * 12) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-3.5, -h * 1.14 - 3.5, 7, 7);
    }
  }

  ctx.restore();
}
