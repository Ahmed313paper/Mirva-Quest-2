import { soundEngine } from '../audio/soundEngine';
import { LORE_FRAGMENTS } from '../levels/loreData';
import {
  BossProjectile,
  CloakId,
  ColorWave,
  CompanionAbility,
  DifficultyConfig,
  DotPlayer,
  GameStatus,
  HudSnapshot,
  InputState,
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
import { getAbilityMaxCooldown } from '../utils/storage';
import { getBossIntroMeta, getCloakDef } from './cloaks';
import { RenderWorldState, SpiritMood } from './renderer';

export const GRAVITY = 1550;
export const MAX_FALL_SPEED = 880;
export const RUN_SPEED = 305;
export const GROUND_ACCEL = 3500;
export const GROUND_DECEL = 4200;
export const AIR_ACCEL = 2400;
export const JUMP_VELOCITY = -590;
export const MERO_SUPER_LEAP_VELOCITY = -715;
export const COYOTE_TIME = 0.11;
export const JUMP_BUFFER_TIME = 0.11;
export const SHIELD_DURATION = 3.0;
export const FLIGHT_DURATION = 3.0;
export const MERO_CHARGE_DURATION = 3.0;
export const COOLDOWN_REDUCTION_PER_EVENT = 2.0;

export function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function seesawSurfaceY(ss: RuntimeSeesaw, worldX: number): number {
  const dx = worldX - ss.pivotX;
  return ss.pivotY + Math.tan(ss.angle) * dx - 6;
}

export function isStompCollision(
  playerPrevBottom: number,
  playerVy: number,
  enemyTop: number,
  enemyHeight: number
): boolean {
  return playerVy > 0 && playerPrevBottom <= enemyTop + enemyHeight * 0.55;
}

const PARTICLE_POOL_SIZE = 220;
const WAVE_POOL_SIZE = 14;
const SWITCH_ORDER: CompanionAbility[] = ['miv', 'rafif', 'mero'];

export class GameSimulation {
  public stage: StageDef;
  public difficulty: DifficultyConfig;
  public status: GameStatus = 'playing';

  public player: DotPlayer;
  public activeCompanion: CompanionAbility;
  public allowCompanionSwitch: boolean;

  public platforms: RuntimePlatform[] = [];
  public crates: RuntimeCrate[] = [];
  public plates: RuntimePlate[] = [];
  public seesaws: RuntimeSeesaw[] = [];
  public springs: RuntimeSpring[] = [];
  public lasers: RuntimeLaser[] = [];
  public inkDrops: RuntimeInkDrop[] = [];
  public pendulums: RuntimePendulum[] = [];
  public skyRifts: RuntimeSkyRift[] = [];
  public projectiles: BossProjectile[] = [];
  public pixels: RuntimePixel[] = [];
  public enemies: RuntimeEnemy[] = [];
  public boss: RuntimeBoss | null = null;

  public hearts: number;
  public maxHearts: number;
  public starsCollected = 0;
  public totalStars = 0;
  public shardsCollected = 0;
  public pixelCombo = 0;
  public comboTimer = 0;
  public abilityCooldown = 0;
  public abilityMaxCooldown: number;
  public elapsedTime = 0;
  public damageTaken = 0;
  public companionRescued = false;
  public bossCageBroken = false;
  public awakeningBannerAr: string | null = null;
  private bossVictoryDelay = 0;
  private slowMoTimer = 0;
  private flightTrailAccum = 0;

  public respawnPoint: { x: number; y: number };
  public activatedCheckpoints = new Set<string>();
  public restoredZones: Array<{ x: number; y: number; radius: number }> = [];
  public activatedLoreStones = new Set<string>();
  public activeLore: { id: string; titleAr: string; textAr: string } | null = null;
  public newlyDiscoveredLoreId: string | null = null;
  public spiritMood: SpiritMood = 'normal';
  public spiritTarget: { x: number; y: number } | null = null;
  public purpleScarfUnlocked: boolean;
  public equippedCloak: CloakId;
  public performanceMode: PerformanceMode;
  public isBossRush: boolean;
  public startAwakened: boolean;
  public bossIntroTimer = 0;
  public bossIntroBanner: { nameAr: string; epithetAr: string; accentHex: string } | null = null;
  public defeatedEntities: Record<string, number> = {};

  public particles: Particle[] = [];
  private particleCursor = 0;
  public colorWaves: ColorWave[] = [];
  private waveCursor = 0;

  public cameraX = 0;
  public cameraY = 0;
  public trauma = 0;
  public hitstopTimer = 0;
  public time = 0;
  private activeHintAr: string | null = null;
  private accumulator = 0;
  private blinkCooldown = 2.6;
  private lastStrideCount = 0;
  private landingSettleTimer = 0;
  private shieldBurstTimer = 0;
  private skidCooldown = 0;
  private lastGroundSurface: 'grass' | 'stone' | 'paper' | 'ink' = 'grass';
  private whooshCooldown = 0;
  private inkSplashCooldown = 0;
  private laserZapCooldown = 0;
  private secretPingCooldown = 0;
  private lastCrystalIndex = -1;

  constructor(
    stage: StageDef,
    difficulty: DifficultyConfig,
    optionsOrPurple:
      | boolean
      | {
          purpleScarfUnlocked?: boolean;
          equippedCloak?: CloakId;
          performanceMode?: PerformanceMode;
          isBossRush?: boolean;
          startAwakened?: boolean;
          initialHearts?: number;
        } = false
  ) {
    const opts =
      typeof optionsOrPurple === 'boolean'
        ? { purpleScarfUnlocked: optionsOrPurple }
        : optionsOrPurple;
    this.stage = stage;
    this.difficulty = difficulty;
    this.purpleScarfUnlocked = Boolean(opts.purpleScarfUnlocked);
    this.equippedCloak = opts.equippedCloak ?? 'emerald';
    this.performanceMode = opts.performanceMode ?? 'high';
    this.isBossRush = Boolean(opts.isBossRush);
    this.startAwakened = Boolean(opts.startAwakened);
    this.activeCompanion = this.startAwakened ? 'rewrite' : stage.companion;
    this.allowCompanionSwitch = Boolean(stage.allowCompanionSwitch || this.isBossRush);
    this.maxHearts = difficulty.hearts;
    this.hearts =
      typeof opts.initialHearts === 'number'
        ? Math.max(1, Math.min(difficulty.hearts, opts.initialHearts))
        : difficulty.hearts;
    this.abilityMaxCooldown = getAbilityMaxCooldown(difficulty, this.activeCompanion);
    this.respawnPoint = { x: stage.spawn.x, y: stage.spawn.y };

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 4,
        color: '#00B87C',
        alpha: 1,
        life: 0,
        maxLife: 0.5,
        gravity: 300,
      });
    }

    for (let i = 0; i < WAVE_POOL_SIZE; i++) {
      this.colorWaves.push({
        active: false,
        x: 0,
        y: 0,
        radius: 0,
        maxRadius: 300,
        alpha: 1,
        color: '#00B87C',
      });
    }

    this.player = this.createPlayer(stage.spawn.x, stage.spawn.y);
    if (this.startAwakened) {
      this.player.awakened = true;
    }
    this.initEntities();
    this.restoredZones.push({ x: stage.spawn.x + 20, y: stage.spawn.y + 20, radius: 175 });
  }

  private createPlayer(x: number, y: number): DotPlayer {
    const scarf = Array.from({ length: 7 }, (_, i) => ({
      x: x + 16 - i * 5.5,
      y: y + 22,
    }));
    return {
      x,
      y,
      w: 32,
      h: 48,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      pushing: false,
      invulnTimer: 0,
      hurtTimer: 0,
      blinkTimer: 0,
      squashX: 1,
      squashY: 1,
      walkCycle: 0,
      shieldTimer: 0,
      flightTimer: 0,
      meroChargeTimer: 0,
      rewriteActiveTimer: 0,
      awakened: false,
      scarf,
    };
  }

  private initEntities() {
    this.platforms = this.stage.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
      openProgress: 0,
      isOpen: false,
      collapseTimer: 0,
      respawnTimer: 0,
      broken: false,
      dipOffset: 0,
      dipVel: 0,
      phaseSolid: true,
      phaseCountdown: (p.phasePeriod ?? 3.2) * 0.5,
      gearAngle: 0,
      prevGearAngle: 0,
    }));

    this.crates = this.stage.crates.map((c) => ({
      ...c,
      vx: 0,
      vy: 0,
      grounded: false,
    }));

    this.plates = this.stage.plates.map((pl) => ({
      ...pl,
      pressed: false,
      pressDepth: 0,
    }));

    this.seesaws = this.stage.seesaws.map((ss) => ({
      ...ss,
      angle: 0,
      angVel: 0,
    }));

    this.springs = this.stage.springs.map((sp) => ({
      ...sp,
      compress: 0,
    }));

    this.lasers = (this.stage.lasers ?? []).map((ls) => ({
      ...ls,
      active: false,
      telegraph: false,
      currentLength: ls.maxLength,
    }));

    this.inkDrops = (this.stage.inkDrops ?? []).map((id) => ({
      ...id,
      xPos: id.x,
      yPos: id.baseY,
      vy: 0,
      radius: 12,
    }));

    this.pendulums = (this.stage.pendulums ?? []).map((pd) => ({
      ...pd,
      angle: 0,
      bobX: pd.pivotX,
      bobY: pd.pivotY + pd.length,
    }));

    this.skyRifts = (this.stage.skyRifts ?? []).map((rf) => ({
      ...rf,
      telegraph: false,
      firing: false,
      boltY: rf.y,
    }));

    this.pixels = this.stage.pixels.map((px, idx) => ({
      ...px,
      collected: false,
      bobOffset: idx * 0.65,
      revealed: px.kind !== 'hidden',
    }));
    this.totalStars = this.pixels.filter((p) => p.kind === 'star').length;

    this.enemies = this.stage.enemies.map((e) => ({
      id: e.id,
      type: e.type,
      x: e.x,
      y: e.y,
      w: e.type === 'armored_guard' ? 44 : 36,
      h: e.type === 'armored_guard' ? 44 : 36,
      vx: (e.speed ?? (e.type === 'armored_guard' ? 75 : 95)) * this.difficulty.enemySpeedScale,
      vy: 0,
      hp: e.type === 'armored_guard' ? 2 : 1,
      maxHp: e.type === 'armored_guard' ? 2 : 1,
      patrolMinX: e.patrolMinX,
      patrolMaxX: e.patrolMaxX,
      dir: 1,
      hitFlash: 0,
      koTimer: 0,
      stunTimer: 0,
      alive: true,
      blinkTimer: 0,
      facing: 1,
    }));

    if (this.stage.boss) {
      const b = this.stage.boss;
      const bossKind = b.bossKind ?? 'cube_warden';
      const isMini = Boolean(b.isMiniBoss);
      const miniDefaultHp =
        bossKind === 'null_sentinel'
          ? this.difficulty.id === 'easy'
            ? 3
            : this.difficulty.id === 'hard'
              ? 5
              : 4
          : this.difficulty.id === 'easy'
            ? 2
            : this.difficulty.id === 'hard'
              ? 4
              : 3;
      const kingDefaultHp =
        this.difficulty.id === 'easy' ? 9 : this.difficulty.id === 'hard' ? 12 : 10;
      const defaultHp = isMini
        ? miniDefaultHp
        : bossKind === 'king_null'
          ? kingDefaultHp
          : bossKind === 'ink_monolith'
            ? this.difficulty.bossHp + 1
            : this.difficulty.bossHp;
      const maxHp = b.hpOverride ?? defaultHp;
      const sizeW =
        bossKind === 'king_null'
          ? 92
          : bossKind === 'ink_monolith'
            ? 88
            : bossKind === 'thorned_charger'
              ? 64
              : bossKind === 'crimson_shears'
                ? 66
                : bossKind === 'ink_stalker'
                  ? 70
                  : bossKind === 'null_sentinel'
                    ? 60
                    : 84;
      const sizeH =
        bossKind === 'ink_monolith'
          ? 112
          : bossKind === 'king_null'
            ? 92
            : bossKind === 'thorned_charger'
              ? 64
              : bossKind === 'crimson_shears'
                ? 74
                : bossKind === 'ink_stalker'
                  ? 52
                  : bossKind === 'null_sentinel'
                    ? 66
                    : 84;
      this.boss = {
        id: b.id,
        nameAr: b.nameAr,
        bossKind,
        isMiniBoss: isMini,
        activated: Boolean(this.stage.isBoss),
        flippedTimer: 0,
        submerged: false,
        x: b.x,
        y: b.y,
        w: sizeW,
        h: sizeH,
        vx: 0,
        vy: 0,
        hp: maxHp,
        maxHp,
        arenaMinX: b.arenaMinX,
        arenaMaxX: b.arenaMaxX,
        floorY: b.floorY,
        state: 'idle',
        stateTimer: isMini ? 0.9 : 1.3,
        dir: -1,
        hitFlash: 0,
        shockwaveX: b.x + sizeW / 2,
        shockwaveRadius: 0,
        shockwaveActive: false,
        laserActive: false,
        laserAngle: 0,
        shieldUp: bossKind === 'ink_monolith',
        shieldStunTimer: 0,
        awakeningTriggered: false,
        defeatTimer: 0,
      };
      if (this.stage.isBoss) {
        this.triggerBossIntro(this.boss);
      }
    }
  }

  private triggerBossIntro(b: RuntimeBoss) {
    const meta = getBossIntroMeta(b.bossKind);
    this.bossIntroTimer = 1.6;
    this.bossIntroBanner = {
      nameAr: meta.nameAr,
      epithetAr: meta.epithetAr,
      accentHex: meta.accentHex,
    };
    soundEngine.playBossIntro();
  }

  private getTrailColors(): string[] {
    if (this.equippedCloak === 'emerald' || this.equippedCloak === 'purple_particle') {
      // Radiant Purple (~75%) + White (~25%) square pixel particles for Dot movement
      return ['#A855F7', '#C084FC', '#9333EA', '#FFFFFF'];
    }
    return getCloakDef(this.equippedCloak).trailColors;
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speed = 180,
    size = 5,
    gravity = 420
  ) {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % this.particles.length;
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.35 + Math.random() * 0.75);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - speed * 0.3;
      p.size = size * (0.7 + Math.random() * 0.7);
      p.color = colors[i % colors.length];
      p.alpha = 1;
      p.maxLife = 0.35 + Math.random() * 0.35;
      p.life = p.maxLife;
      p.gravity = gravity;
    }
  }

  public triggerColorWave(x: number, y: number, maxRadius = 280, color = '#00B87C') {
    const w = this.colorWaves[this.waveCursor];
    this.waveCursor = (this.waveCursor + 1) % this.colorWaves.length;
    w.active = true;
    w.x = x;
    w.y = y;
    w.radius = 12;
    w.maxRadius = maxRadius;
    w.alpha = 0.9;
    w.color = color;

    this.restoredZones.push({ x, y, radius: maxRadius * 0.92 });
    if (this.restoredZones.length > 36) {
      this.restoredZones.shift();
    }
  }

  public stepFrame(rawDt: number, input: InputState, viewW: number, viewH: number): GameStatus {
    const clampedDt = Math.min(rawDt, 0.05);
    const scale = this.slowMoTimer > 0 ? 0.35 : 1.0;
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - clampedDt);
    }
    const dt = clampedDt * scale;
    this.time += dt;

    this.trauma = Math.max(0, this.trauma - clampedDt * 2.2);
    this.updateParticlesAndWaves(dt);

    if (this.status !== 'playing') {
      input.jumpJustPressed = false;
      input.abilityJustPressed = false;
      input.switchCompanionPressed = false;
      return this.status;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= clampedDt;
      return this.status;
    }

    const FIXED_DT = 1 / 60;
    this.accumulator += dt;
    let stepped = false;
    while (this.accumulator >= FIXED_DT) {
      this.stepSimulation(FIXED_DT, input);
      input.jumpJustPressed = false;
      input.abilityJustPressed = false;
      input.switchCompanionPressed = false;
      this.accumulator -= FIXED_DT;
      stepped = true;
    }
    if (!stepped) {
      input.jumpJustPressed = false;
      input.abilityJustPressed = false;
      input.switchCompanionPressed = false;
    }

    this.updateCamera(clampedDt, viewW, viewH);
    return this.status;
  }

  private updateParticlesAndWaves(dt: number) {
    for (const pt of this.particles) {
      if (!pt.active) continue;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.alpha = pt.life / pt.maxLife;
    }

    for (const w of this.colorWaves) {
      if (!w.active) continue;
      w.radius += 520 * dt;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      if (w.radius >= w.maxRadius) {
        w.active = false;
      }
    }
  }

  public cycleCompanion() {
    if (!this.allowCompanionSwitch) return;
    if (this.player.awakened && !this.isBossRush) return;
    const order: CompanionAbility[] = this.isBossRush
      ? ['rewrite', 'miv', 'rafif', 'mero']
      : SWITCH_ORDER;
    const idx = order.indexOf(this.activeCompanion);
    this.activeCompanion = order[(idx + 1) % order.length];
    this.abilityMaxCooldown = getAbilityMaxCooldown(this.difficulty, this.activeCompanion);
    this.abilityCooldown = Math.min(this.abilityCooldown, this.abilityMaxCooldown);
  }

  private breakSecretWall(pf: RuntimePlatform) {
    if (pf.kind !== 'secret_wall' || pf.broken) return;
    pf.broken = true;
    this.trauma = Math.min(1, this.trauma + 0.42);
    soundEngine.playSecretWallShatter();
    this.spawnParticles(
      pf.x + pf.w / 2,
      pf.y + pf.h / 2,
      22,
      ['#A855F7', '#FF1E42', '#FFFFFF', '#00B87C'],
      240,
      6,
      360
    );
    this.triggerColorWave(pf.x + pf.w / 2, pf.y + pf.h / 2, 220, '#A855F7');
    for (const px of this.pixels) {
      if (!px.collected && px.kind === 'hidden') {
        const dist = Math.hypot(px.x - (pf.x + pf.w / 2), px.y - (pf.y + pf.h / 2));
        if (dist <= 260) px.revealed = true;
      }
    }
  }

  private activateCompanionAbility() {
    const p = this.player;
    this.abilityMaxCooldown = getAbilityMaxCooldown(this.difficulty, this.activeCompanion);
    this.abilityCooldown = this.abilityMaxCooldown;

    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    for (const pf of this.platforms) {
      if (pf.kind === 'secret_wall' && !pf.broken) {
        const dist = Math.hypot(pf.x + pf.w / 2 - pcx, pf.y + pf.h / 2 - pcy);
        if (dist <= 185) {
          this.breakSecretWall(pf);
        }
      }
    }

    if (this.activeCompanion === 'miv') {
      p.shieldTimer = SHIELD_DURATION;
      this.shieldBurstTimer = 0.35;
      soundEngine.playCompanionShield();
      this.spawnParticles(pcx, pcy, 18, ['#00B87C', '#34D399', '#FFFFFF'], 210, 6, 120);
      this.triggerColorWave(pcx, pcy, 260, '#00B87C');
      for (const px of this.pixels) {
        if (!px.collected && px.kind === 'hidden') {
          const dist = Math.hypot(px.x - pcx, px.y - pcy);
          if (dist <= 360) px.revealed = true;
        }
      }
    } else if (this.activeCompanion === 'rafif') {
      p.flightTimer = FLIGHT_DURATION;
      p.vy = Math.min(p.vy, -240);
      p.grounded = false;
      soundEngine.playRafifFlight();
      this.spawnParticles(pcx, pcy, 18, ['#FFFFFF', '#FFE600', '#FFF066'], 200, 6, 90);
      this.triggerColorWave(pcx, pcy, 240, '#FFD000');
    } else if (this.activeCompanion === 'mero') {
      p.vy = MERO_SUPER_LEAP_VELOCITY;
      p.grounded = false;
      p.meroChargeTimer = MERO_CHARGE_DURATION;
      p.squashX = 0.78;
      p.squashY = 1.26;
      soundEngine.playMeroShockwave();
      this.spawnParticles(pcx, p.y + p.h, 16, ['#2563EB', '#60A5FA', '#FFFFFF'], 220, 6, 260);
      this.triggerColorWave(pcx, p.y + p.h, 210, '#2563EB');
    } else if (this.activeCompanion === 'rewrite') {
      this.triggerPixelRewrite();
    }
  }

  private triggerMeroLandingShockwave() {
    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h;
    p.meroChargeTimer = 0;
    this.trauma = Math.min(1, this.trauma + 0.48);
    soundEngine.playMeroShockwave();
    this.spawnParticles(cx, cy, 24, ['#2563EB', '#60A5FA', '#FFFFFF'], 280, 6, 300);
    this.triggerColorWave(cx, cy, 250, '#2563EB');

    // 1. Shatter cracked barriers & secret glitch walls
    for (const pf of this.platforms) {
      if (pf.kind === 'cracked' && !pf.broken) {
        const dist = Math.hypot(pf.x + pf.w / 2 - cx, pf.y + pf.h / 2 - cy);
        if (dist <= 230) {
          pf.broken = true;
          this.spawnParticles(pf.x + pf.w / 2, pf.y + pf.h / 2, 18, ['#2563EB', '#FFFFFF'], 220, 6, 380);
        }
      } else if (pf.kind === 'secret_wall' && !pf.broken) {
        const dist = Math.hypot(pf.x + pf.w / 2 - cx, pf.y + pf.h / 2 - cy);
        if (dist <= 230) {
          this.breakSecretWall(pf);
        }
      }
    }

    // 2. Stun or defeat nearby enemies
    for (const en of this.enemies) {
      if (!en.alive || en.koTimer > 0) continue;
      const dist = Math.hypot(en.x + en.w / 2 - cx, en.y + en.h / 2 - cy);
      if (dist <= 190) {
        if (en.type === 'glitch_cube') {
          this.killEnemy(en);
        } else {
          en.stunTimer = 2.6;
          en.hitFlash = 0.14;
        }
      }
    }

    // 3. Forcefully shove nearby crates
    for (const c of this.crates) {
      const dx = c.x + c.size / 2 - cx;
      const dy = c.y + c.size / 2 - cy;
      if (Math.hypot(dx, dy) <= 210) {
        c.vx = (dx >= 0 ? 1 : -1) * 320;
        c.vy = -140;
      }
    }

    // 4. Pull in nearby MIVRA pixels
    for (const px of this.pixels) {
      if (!px.collected && Math.hypot(px.x - cx, px.y - cy) <= 240) {
        px.x = cx;
        px.y = cy - 20;
      }
    }

    // 5. Stun World 3 Ink Monolith shield, flip Ink Stalker, or disrupt Null Sentinel plunge
    if (this.boss && this.boss.state !== 'defeated') {
      const b = this.boss;
      const bDist = Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy);
      if (b.bossKind === 'ink_monolith' && bDist <= 280) {
        b.shieldUp = false;
        b.shieldStunTimer = 3.2;
        b.state = 'stunned';
        b.stateTimer = 3.2;
        b.hitFlash = 0.14;
      } else if (b.bossKind === 'ink_stalker' && bDist <= 275) {
        b.activated = true;
        b.submerged = false;
        b.y = b.floorY - b.h;
        b.vy = 0;
        b.state = 'stunned';
        b.stateTimer = 2.3;
        b.flippedTimer = 2.3;
        b.hitFlash = 0.14;
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 16, ['#2563EB', '#60A5FA', '#00B87C'], 220, 6, 320);
      } else if (b.bossKind === 'null_sentinel' && bDist <= 270) {
        b.activated = true;
        b.y = b.floorY - b.h;
        b.vy = 0;
        b.state = 'stunned';
        b.stateTimer = 2.2;
        b.hitFlash = 0.14;
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 16, ['#A855F7', '#FFB800', '#00B87C'], 220, 6, 300);
      }
    }
  }

  private triggerPixelRewrite() {
    const p = this.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    this.slowMoTimer = 0.45;
    p.rewriteActiveTimer = 0.65;
    p.invulnTimer = Math.max(p.invulnTimer, 0.9);
    this.trauma = Math.min(1, this.trauma + 0.5);
    soundEngine.playPixelRewrite();
    this.spawnParticles(cx, cy, 32, ['#C084FC', '#A855F7', '#E9D5FF', '#FFFFFF'], 310, 7, 140);
    this.triggerColorWave(cx, cy, 560, '#C084FC');
    this.triggerColorWave(cx, cy, 420, '#A855F7');

    // 1. Rebuild shattered arena floor platforms in shimmering purple-white pixels
    for (const pf of this.platforms) {
      if (pf.kind === 'shatterable' && pf.broken) {
        pf.broken = false;
        pf.respawnTimer = 0;
        this.spawnParticles(pf.x + pf.w / 2, pf.y, 16, ['#A855F7', '#C084FC', '#F3E8FF'], 190, 5, 220);
      }
    }

    // 2. Convert every Blood Weapon projectile into homing Purity Pixels targeting King Null
    let convertedCount = 0;
    for (const pr of this.projectiles) {
      if (pr.alive && !pr.converted) {
        pr.converted = true;
        convertedCount++;
      }
    }

    // Spawn 1 guaranteed Purity Pixel burst if no active enemy orbs were flying
    if (convertedCount === 0 && this.boss && this.boss.state !== 'defeated') {
      this.projectiles.push({
        id: `purity_${Math.round(this.time * 1000)}`,
        x: cx,
        y: cy - 12,
        vx: 0,
        vy: -160,
        radius: 10,
        converted: true,
        alive: true,
      });
    }
  }

  public stepSimulation(dt: number, input: InputState) {
    this.elapsedTime += dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.pixelCombo = 0;
    }

    const p = this.player;
    p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    p.shieldTimer = Math.max(0, p.shieldTimer - dt);
    p.flightTimer = Math.max(0, p.flightTimer - dt);
    p.meroChargeTimer = Math.max(0, p.meroChargeTimer - dt);
    p.rewriteActiveTimer = Math.max(0, p.rewriteActiveTimer - dt);
    this.abilityCooldown = Math.max(0, this.abilityCooldown - dt);
    this.landingSettleTimer = Math.max(0, this.landingSettleTimer - dt);
    this.shieldBurstTimer = Math.max(0, this.shieldBurstTimer - dt);
    this.skidCooldown = Math.max(0, this.skidCooldown - dt);
    this.whooshCooldown = Math.max(0, this.whooshCooldown - dt);
    this.inkSplashCooldown = Math.max(0, this.inkSplashCooldown - dt);
    this.laserZapCooldown = Math.max(0, this.laserZapCooldown - dt);
    this.secretPingCooldown = Math.max(0, this.secretPingCooldown - dt);
    if (this.bossIntroTimer > 0) {
      this.bossIntroTimer = Math.max(0, this.bossIntroTimer - dt);
      if (this.bossIntroTimer <= 0) {
        this.bossIntroBanner = null;
      }
    }

    // Blinking animation
    this.blinkCooldown -= dt;
    if (this.blinkCooldown <= 0) {
      p.blinkTimer = 0.13;
      this.blinkCooldown = 2.4 + Math.random() * 2.5;
    }
    p.blinkTimer = Math.max(0, p.blinkTimer - dt);

    p.squashX += (1 - p.squashX) * Math.min(1, dt * 16);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 16);

    if (input.switchCompanionPressed) {
      this.cycleCompanion();
    }

    if (input.abilityJustPressed && this.abilityCooldown <= 0) {
      this.activateCompanionAbility();
    }

    // Update moving, collapsing, buoyant, gear, and phasing platforms + gates
    this.updatePlatformsAndGates(dt);

    // Snappy Hornet-style horizontal movement & crisp turn-around skid
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      const reversing = Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== moveDir;
      if (reversing && p.grounded && Math.abs(p.vx) > 135 && this.skidCooldown <= 0) {
        this.skidCooldown = 0.15;
        soundEngine.playSkid();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h - 2, 3, this.getTrailColors(), 75, 3, 210);
      }
      p.facing = moveDir as 1 | -1;
      const baseAccel = p.grounded ? GROUND_ACCEL : AIR_ACCEL;
      const accel = reversing ? baseAccel * 1.7 : baseAccel;
      p.vx += moveDir * accel * dt;
      const maxSpd = p.flightTimer > 0 ? RUN_SPEED * 1.15 : RUN_SPEED;
      if (Math.abs(p.vx) > maxSpd) p.vx = moveDir * maxSpd;
    } else {
      const decel = p.grounded ? GROUND_DECEL : AIR_ACCEL * 0.85;
      if (Math.abs(p.vx) <= decel * dt) p.vx = 0;
      else p.vx -= Math.sign(p.vx) * decel * dt;
    }

    if (p.grounded && Math.abs(p.vx) > 30) {
      p.walkCycle += Math.abs(p.vx) * dt * 0.088;
      const strideCount = Math.floor(p.walkCycle / Math.PI);
      if (strideCount > this.lastStrideCount) {
        this.lastStrideCount = strideCount;
        if (Math.abs(p.vx) > 85) {
          soundEngine.playFootstep(this.lastGroundSurface);
          this.spawnParticles(p.x + p.w / 2 - p.facing * 5, p.y + p.h - 1, 2, this.getTrailColors(), 48, 2.8, 180);
        }
      }
      if (this.stage.worldId === 4 && Math.abs(p.vx) > 85) {
        const crystalIdx = Math.floor((p.x + p.w / 2) / 140);
        if (crystalIdx !== this.lastCrystalIndex) {
          this.lastCrystalIndex = crystalIdx;
          soundEngine.playCrystalShimmer();
          this.spawnParticles(p.x + p.w / 2, p.y + p.h - 4, 3, ['#FFB800', '#FFFFFF'], 65, 2.5, 90);
        }
      }
    } else if (!p.grounded || Math.abs(p.vx) <= 20) {
      this.lastStrideCount = Math.floor(p.walkCycle / Math.PI);
    }

    // Coyote time & jump buffer
    if (p.grounded) p.coyoteTimer = COYOTE_TIME;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (input.jumpJustPressed) p.jumpBufferTimer = JUMP_BUFFER_TIME;
    else p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);

    if (p.flightTimer > 0) {
      // Rafif 3s Origami Flight / Controlled Glide
      if (input.jumpHeld) {
        p.vy = Math.max(p.vy - 1350 * dt, -255);
      } else {
        p.vy = Math.min(90, p.vy + GRAVITY * 0.25 * dt);
      }
      p.grounded = false;
      this.flightTrailAccum += dt;
      if (this.flightTrailAccum >= 0.07) {
        this.flightTrailAccum = 0;
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 2, ['#FFFFFF', '#FFE600', '#FFF066'], 40, 4, 30);
      }
    } else {
      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = JUMP_VELOCITY;
        p.grounded = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.squashX = 0.8;
        p.squashY = 1.24;
        soundEngine.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, 6, this.getTrailColors(), 120, 4, 240);
      }

      if (!input.jumpHeld && p.vy < -160 && p.meroChargeTimer <= 0) {
        p.vy *= 0.84;
      }

      p.vy = Math.min(MAX_FALL_SPEED, p.vy + GRAVITY * dt);
    }

    const prevBottom = p.y + p.h;
    const wasGrounded = p.grounded;
    const preLandingVy = p.vy;
    p.pushing = false;

    p.x += p.vx * dt;
    p.x = Math.max(0, Math.min(this.stage.width - p.w, p.x));
    this.resolvePlayerX();

    p.y += p.vy * dt;
    p.grounded = false;
    this.resolvePlayerY(wasGrounded, preLandingVy);

    if (!wasGrounded && p.grounded && p.meroChargeTimer > 0) {
      this.triggerMeroLandingShockwave();
    }

    this.updateCrates(dt);
    this.updatePlates(dt);
    this.updateSeesaws(dt);
    this.updateSprings(dt);
    this.updateLasers(dt);
    this.updateInkDrops(dt);
    this.updatePendulums(dt);
    this.updateSkyRifts(dt);
    this.updateScarf(dt);
    this.checkSpikes();
    this.updateEnemies(dt, prevBottom);

    if (this.boss) {
      this.updateBoss(dt, prevBottom);
    }
    this.updateProjectiles(dt);
    this.updatePixels(dt);
    this.checkCheckpoints();
    this.checkLoreStones();
    this.updateSpiritMood();

    // Active hint proximity
    this.activeHintAr = null;
    if (this.stage.hints) {
      for (const h of this.stage.hints) {
        if (Math.abs(p.x + p.w / 2 - h.x) < 165 && Math.abs(p.y - h.y) < 165) {
          this.activeHintAr = h.textAr;
          break;
        }
      }
    }

    if (p.y > this.stage.height + 90) {
      this.damagePlayer(1, true);
    }

    if (!this.stage.isBoss) {
      const miniBossBlocking = Boolean(this.boss?.isMiniBoss && this.boss.state !== 'defeated');
      const distPortal = Math.hypot(p.x + p.w / 2 - this.stage.portal.x, p.y + p.h / 2 - (this.stage.portal.y - 36));
      if (!miniBossBlocking && distPortal < 46) {
        this.status = 'victory';
        soundEngine.playVictory();
      }
    } else if (this.boss && this.boss.state === 'defeated') {
      this.bossVictoryDelay -= dt;
      if (this.bossVictoryDelay <= 0) {
        this.status = 'victory';
        if (this.stage.worldId === 4) {
          soundEngine.playGrandEndingFanfare();
        } else {
          soundEngine.playVictory();
        }
      }
    }
  }

  private updatePlatformsAndGates(dt: number) {
    const openGateIds = new Set<string>();
    for (const pl of this.plates) {
      if (pl.pressed) openGateIds.add(pl.targetGateId);
    }

    for (const pf of this.platforms) {
      const oldX = pf.x;
      const oldY = pf.y;

      if (pf.kind === 'moving') {
        const speed = pf.moveSpeed ?? 1.4;
        const range = pf.moveRange ?? 120;
        const t = (Math.sin(this.time * speed) + 1) * 0.5;
        if (pf.moveAxis === 'y') {
          pf.y = pf.baseY + t * range;
        } else {
          pf.x = pf.baseX + t * range;
        }
      } else if (pf.kind === 'gate') {
        pf.isOpen = Boolean(pf.gateId && openGateIds.has(pf.gateId));
        const target = pf.isOpen ? 1 : 0;
        pf.openProgress += (target - pf.openProgress) * Math.min(1, dt * 8);
      } else if (pf.kind === 'collapse') {
        if (pf.broken) {
          pf.respawnTimer -= dt;
          if (pf.respawnTimer <= 0) {
            pf.broken = false;
            pf.collapseTimer = 0;
          }
        } else if (pf.collapseTimer > 0) {
          pf.collapseTimer -= dt;
          if (pf.collapseTimer <= 0) {
            pf.broken = true;
            pf.respawnTimer = 3.0;
            soundEngine.playPaperCollapse();
            this.spawnParticles(pf.x + pf.w / 2, pf.y, 10, ['#FFFFFF', '#E60026'], 140, 5, 360);
          }
        }
      } else if (pf.kind === 'shatterable') {
        if (pf.broken) {
          pf.respawnTimer -= dt;
          if (pf.respawnTimer <= 0) {
            pf.broken = false;
          }
        }
      } else if (pf.kind === 'buoyant') {
        // Spring-damper bobbing toward baseY
        const springForce = -pf.dipOffset * 18;
        pf.dipVel += springForce * dt;
        pf.dipVel *= Math.pow(0.08, dt);
        pf.dipOffset = Math.max(-6, Math.min(26, pf.dipOffset + pf.dipVel * dt));
        pf.y = pf.baseY + pf.dipOffset;
        if (pf.dipTimer && pf.dipTimer > 0) {
          pf.dipTimer = Math.max(0, pf.dipTimer - dt);
        }
      } else if (pf.kind === 'phase') {
        const period = pf.phasePeriod ?? 3.2;
        const half = period * 0.5;
        const cycle = (this.time + (pf.phaseOffset ?? 0)) % period;
        pf.phaseSolid = cycle < half;
        pf.phaseCountdown = pf.phaseSolid ? half - cycle : period - cycle;
      } else if (pf.kind === 'gear') {
        pf.prevGearAngle = pf.gearAngle;
        pf.gearAngle += (pf.gearSpeed ?? 1.2) * dt;
      }

      pf.dx = pf.x - oldX;
      pf.dy = pf.y - oldY;
    }
  }

  private isPlatformSolid(pf: RuntimePlatform): boolean {
    if (pf.broken) return false;
    if (pf.kind === 'gate' && pf.openProgress > 0.72) return false;
    if (pf.kind === 'phase' && !pf.phaseSolid) return false;
    return true;
  }

  private resolvePlayerX() {
    const p = this.player;
    for (const pf of this.platforms) {
      if (!this.isPlatformSolid(pf)) continue;
      if (pf.kind === 'gear') continue;
      if (aabbOverlap(p.x, p.y, p.w, p.h, pf.x, pf.y, pf.w, pf.h)) {
        if (p.vx > 0) p.x = pf.x - p.w;
        else if (p.vx < 0) p.x = pf.x + pf.w;
        p.vx = 0;
      }
    }

    for (const c of this.crates) {
      if (aabbOverlap(p.x, p.y + 4, p.w, p.h - 8, c.x, c.y, c.size, c.size)) {
        if (p.vx > 0 && p.x + p.w / 2 < c.x + c.size / 2) {
          c.vx = Math.min(170, p.vx * 0.72);
          p.x = c.x - p.w;
          p.pushing = true;
          soundEngine.playPushEffort();
        } else if (p.vx < 0 && p.x + p.w / 2 > c.x + c.size / 2) {
          c.vx = Math.max(-170, p.vx * 0.72);
          p.x = c.x + c.size;
          p.pushing = true;
          soundEngine.playPushEffort();
        }
      }
    }
  }

  private resolvePlayerY(wasGrounded: boolean, preLandingVy: number) {
    const p = this.player;
    for (const pf of this.platforms) {
      if (!this.isPlatformSolid(pf)) continue;
      if (pf.kind === 'gear') {
        const cx = pf.x + pf.w / 2;
        const cy = pf.y + pf.h / 2;
        const r = pf.gearRadius ?? Math.min(pf.w, pf.h) / 2;
        const pcx = p.x + p.w / 2;
        if (Math.abs(pcx - cx) <= r * 0.92 && p.vy >= 0) {
          const topY = cy - Math.sqrt(Math.max(0, r * r - (pcx - cx) * (pcx - cx)));
          if (p.y + p.h >= topY - 4 && p.y + p.h <= topY + 22) {
            p.y = topY - p.h;
            p.vy = 0;
            p.grounded = true;
            this.lastGroundSurface = 'stone';
            const dAngle = pf.gearAngle - pf.prevGearAngle;
            p.x += dAngle * r * 0.55;
          }
        }
        continue;
      }

      if (aabbOverlap(p.x, p.y, p.w, p.h, pf.x, pf.y, pf.w, pf.h)) {
        if (p.vy >= 0) {
          p.y = pf.y - p.h;
          const surface: 'grass' | 'stone' | 'paper' | 'ink' =
            pf.kind === 'collapse'
              ? 'paper'
              : pf.kind === 'buoyant'
                ? 'ink'
                : pf.kind === 'stone' || pf.kind === 'ruin' || pf.kind === 'moving' || pf.kind === 'phase'
                  ? 'stone'
                  : 'grass';
          this.lastGroundSurface = surface;

          if (!wasGrounded && preLandingVy > 110) {
            const norm = Math.min(1, preLandingVy / 650);
            p.squashX = 1 + norm * 0.24;
            p.squashY = 1 - norm * 0.22;
            this.landingSettleTimer = 0.24;
            soundEngine.playLand(preLandingVy, surface);
            this.spawnParticles(
              p.x + p.w / 2,
              p.y + p.h,
              4 + Math.round(norm * 4),
              ['#FFFFFF', '#00B87C'],
              95 + norm * 65,
              3.5,
              220
            );
          }
          p.vy = 0;
          p.grounded = true;
          p.x += pf.dx;

          if (pf.kind === 'collapse' && pf.collapseTimer === 0) {
            pf.collapseTimer = 0.65;
            soundEngine.playPaperFlutter();
            this.spawnParticles(pf.x + pf.w / 2, pf.y + 4, 6, ['#FFFFFF', '#E60026'], 110, 4, 220);
          } else if (pf.kind === 'buoyant') {
            pf.dipVel += 22;
            pf.dipTimer = 0.75;
            if (!wasGrounded && preLandingVy > 110) {
              soundEngine.playInkSplash();
              this.spawnParticles(p.x + p.w / 2, pf.y + pf.h, 8, ['#2563EB', '#60A5FA', '#FFFFFF'], 135, 4, 280);
            }
          }
        } else {
          p.y = pf.y + pf.h;
          p.vy = 0;
        }
      }
    }

    for (const c of this.crates) {
      if (aabbOverlap(p.x + 2, p.y, p.w - 4, p.h, c.x, c.y, c.size, c.size)) {
        if (p.vy >= 0 && p.y + p.h - p.vy * (1 / 60) <= c.y + 14) {
          p.y = c.y - p.h;
          this.lastGroundSurface = 'stone';
          if (!wasGrounded && preLandingVy > 130) {
            const norm = Math.min(1, preLandingVy / 650);
            p.squashX = 1 + norm * 0.2;
            p.squashY = 1 - norm * 0.18;
            this.landingSettleTimer = 0.2;
            soundEngine.playLand(preLandingVy, 'stone');
          }
          p.vy = 0;
          p.grounded = true;
          p.x += c.vx * (1 / 60);
        }
      }
    }

    for (const ss of this.seesaws) {
      const cx = p.x + p.w / 2;
      if (cx >= ss.pivotX - ss.length / 2 - 8 && cx <= ss.pivotX + ss.length / 2 + 8) {
        const surfY = seesawSurfaceY(ss, cx);
        if (p.vy >= 0 && p.y + p.h >= surfY - 6 && p.y + p.h <= surfY + 22) {
          p.y = surfY - p.h;
          this.lastGroundSurface = 'stone';
          p.vy = 0;
          p.grounded = true;
        }
      }
    }
  }

  private updateCrates(dt: number) {
    for (const c of this.crates) {
      c.vy = Math.min(MAX_FALL_SPEED, c.vy + GRAVITY * dt);
      c.vx *= Math.pow(0.01, dt);
      if (Math.abs(c.vx) < 4) c.vx = 0;

      c.x += c.vx * dt;
      c.x = Math.max(0, Math.min(this.stage.width - c.size, c.x));
      for (const pf of this.platforms) {
        if (!this.isPlatformSolid(pf) || pf.kind === 'gear') continue;
        if (aabbOverlap(c.x, c.y, c.size, c.size, pf.x, pf.y, pf.w, pf.h)) {
          if (pf.kind === 'secret_wall' && Math.abs(c.vx) > 45) {
            this.breakSecretWall(pf);
            continue;
          }
          if (c.vx > 0) c.x = pf.x - c.size;
          else if (c.vx < 0) c.x = pf.x + pf.w;
          c.vx = 0;
        }
      }

      c.y += c.vy * dt;
      c.grounded = false;
      for (const pf of this.platforms) {
        if (!this.isPlatformSolid(pf) || pf.kind === 'gear') continue;
        if (aabbOverlap(c.x, c.y, c.size, c.size, pf.x, pf.y, pf.w, pf.h)) {
          if (c.vy >= 0) {
            c.y = pf.y - c.size;
            c.vy = 0;
            c.grounded = true;
            c.x += pf.dx;
            if (pf.kind === 'buoyant') {
              pf.dipVel += 26;
            }
          } else {
            c.y = pf.y + pf.h;
            c.vy = 0;
          }
        }
      }

      for (const ss of this.seesaws) {
        const cx = c.x + c.size / 2;
        if (cx >= ss.pivotX - ss.length / 2 && cx <= ss.pivotX + ss.length / 2) {
          const surfY = seesawSurfaceY(ss, cx);
          if (c.vy >= 0 && c.y + c.size >= surfY - 6 && c.y + c.size <= surfY + 22) {
            c.y = surfY - c.size;
            c.vy = 0;
            c.grounded = true;
          }
        }
      }

      if (c.vy > 120) {
        for (const en of this.enemies) {
          if (!en.alive || en.koTimer > 0) continue;
          if (aabbOverlap(c.x, c.y, c.size, c.size, en.x, en.y, en.w, en.h)) {
            this.killEnemy(en);
          }
        }
        if (this.boss && this.boss.state !== 'defeated') {
          const b = this.boss;
          if (aabbOverlap(c.x, c.y, c.size, c.size, b.x, b.y, b.w, b.h)) {
            this.damageBoss(1);
            c.vy = -220;
          }
        }
      }
    }
  }

  private updatePlates(dt: number) {
    const p = this.player;
    for (const pl of this.plates) {
      const wasPressed = pl.pressed;
      let isPressed = aabbOverlap(p.x, p.y, p.w, p.h + 4, pl.x, pl.y - 4, pl.w, 16);
      if (!isPressed) {
        for (const c of this.crates) {
          if (aabbOverlap(c.x, c.y, c.size, c.size + 4, pl.x, pl.y - 4, pl.w, 16)) {
            isPressed = true;
            break;
          }
        }
      }
      pl.pressed = isPressed;
      const targetDepth = isPressed ? 6 : 0;
      pl.pressDepth += (targetDepth - pl.pressDepth) * Math.min(1, dt * 15);
      if (isPressed && !wasPressed) {
        soundEngine.playGateUnlock();
        this.triggerColorWave(pl.x + pl.w / 2, pl.y, 180, '#00B87C');
      }
    }
  }

  private updateSeesaws(dt: number) {
    const p = this.player;
    for (const ss of this.seesaws) {
      let torque = 0;
      const px = p.x + p.w / 2;
      if (p.grounded && Math.abs(px - ss.pivotX) <= ss.length / 2) {
        const surfY = seesawSurfaceY(ss, px);
        if (Math.abs(p.y + p.h - surfY) < 12) {
          torque += ((px - ss.pivotX) / (ss.length / 2)) * 2.8;
        }
      }
      for (const c of this.crates) {
        const cx = c.x + c.size / 2;
        if (c.grounded && Math.abs(cx - ss.pivotX) <= ss.length / 2) {
          const surfY = seesawSurfaceY(ss, cx);
          if (Math.abs(c.y + c.size - surfY) < 12) {
            torque += ((cx - ss.pivotX) / (ss.length / 2)) * 3.2;
          }
        }
      }
      torque -= ss.angle * 1.1;
      ss.angVel += torque * dt;
      ss.angVel *= Math.pow(0.08, dt);
      ss.angle += ss.angVel * dt;
      const maxA = ss.maxAngle ?? 0.32;
      if (ss.angle > maxA) {
        ss.angle = maxA;
        ss.angVel = 0;
      } else if (ss.angle < -maxA) {
        ss.angle = -maxA;
        ss.angVel = 0;
      }
    }
  }

  private updateSprings(dt: number) {
    const p = this.player;
    for (const sp of this.springs) {
      sp.compress = Math.max(0, sp.compress - dt * 5);
      if (p.vy >= -40 && aabbOverlap(p.x, p.y, p.w, p.h, sp.x, sp.y - 6, sp.w, 16)) {
        p.vy = -(sp.power ?? 820);
        p.grounded = false;
        p.squashX = 0.76;
        p.squashY = 1.28;
        sp.compress = 1;
        if (sp.style === 'paperclip' || this.stage.worldId === 2) {
          soundEngine.playPaperclipBoing();
          this.spawnParticles(sp.x + sp.w / 2, sp.y, 10, ['#E60026', '#FFFFFF'], 190, 5, 300);
        } else {
          soundEngine.playSpring();
          this.spawnParticles(sp.x + sp.w / 2, sp.y, 10, ['#00B87C', '#FFFFFF'], 190, 5, 300);
        }
      }
    }
  }

  private updateLasers(_dt: number) {
    const p = this.player;
    for (const ls of this.lasers) {
      const wasActive = ls.active;
      const cycle = (this.time + (ls.phaseOffset ?? 0)) % ls.period;
      ls.active = cycle < ls.onDuration;
      ls.telegraph = !ls.active && cycle > ls.period - 0.55;

      if (ls.active && !wasActive && this.laserZapCooldown <= 0 && Math.abs(ls.x - p.x) < 580) {
        this.laserZapCooldown = 0.25;
        soundEngine.playLaserZap();
      }

      // Raycast against crates and solid platforms
      let hitLen = ls.maxLength;
      let blockedByCrate = false;
      if (ls.dir === 'down') {
        for (const c of this.crates) {
          if (ls.x >= c.x && ls.x <= c.x + c.size && c.y >= ls.y) {
            const d = c.y - ls.y;
            if (d < hitLen) {
              hitLen = d;
              blockedByCrate = true;
            }
          }
        }
        for (const pf of this.platforms) {
          if (!this.isPlatformSolid(pf)) continue;
          if (ls.x >= pf.x && ls.x <= pf.x + pf.w && pf.y >= ls.y) {
            hitLen = Math.min(hitLen, pf.y - ls.y);
          }
        }
      } else if (ls.dir === 'right') {
        for (const c of this.crates) {
          if (ls.y >= c.y && ls.y <= c.y + c.size && c.x >= ls.x) {
            const d = c.x - ls.x;
            if (d < hitLen) {
              hitLen = d;
              blockedByCrate = true;
            }
          }
        }
      } else if (ls.dir === 'left') {
        for (const c of this.crates) {
          if (ls.y >= c.y && ls.y <= c.y + c.size && c.x + c.size <= ls.x) {
            const d = ls.x - (c.x + c.size);
            if (d < hitLen) {
              hitLen = d;
              blockedByCrate = true;
            }
          }
        }
      }
      ls.currentLength = Math.max(8, hitLen);

      if (ls.active && blockedByCrate && Math.random() < 0.35) {
        const dx = ls.dir === 'right' ? 1 : ls.dir === 'left' ? -1 : 0;
        const dy = ls.dir === 'down' ? 1 : 0;
        this.spawnParticles(
          ls.x + dx * ls.currentLength,
          ls.y + dy * ls.currentLength,
          2,
          ['#FFFFFF', '#FF1E42', '#FFB800'],
          130,
          3.5,
          240
        );
      }

      if (ls.active && p.shieldTimer <= 0 && p.invulnTimer <= 0) {
        const bx = ls.dir === 'left' ? ls.x - ls.currentLength : ls.x - 6;
        const by = ls.dir === 'down' ? ls.y : ls.y - 6;
        const bw = ls.dir === 'down' ? 12 : ls.currentLength;
        const bh = ls.dir === 'down' ? ls.currentLength : 12;
        if (aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 8, bx, by, bw, bh)) {
          this.damagePlayer(1, false);
          p.vy = -320;
        }
      }
    }
  }

  private updateInkDrops(_dt: number) {
    const p = this.player;
    for (const idr of this.inkDrops) {
      const prevY = idr.yPos;
      const t = ((this.time + (idr.phaseOffset ?? 0)) % idr.period) / idr.period;
      // Parabolic jump arc 4 * t * (1 - t)
      const arc = 4 * t * (1 - t);
      idr.xPos = idr.x;
      idr.yPos = idr.baseY - arc * idr.peakHeight;
      idr.vy = (idr.yPos - prevY) * 60;

      if ((t < 0.04 || t > 0.96) && this.inkSplashCooldown <= 0 && Math.abs(idr.x - p.x) < 460) {
        this.inkSplashCooldown = 0.45;
        soundEngine.playInkSplash();
        this.spawnParticles(idr.xPos, idr.baseY - 10, 5, ['#2563EB', '#60A5FA'], 130, 3.5, 280);
      }

      if (p.shieldTimer <= 0 && p.invulnTimer <= 0) {
        if (Math.hypot(p.x + p.w / 2 - idr.xPos, p.y + p.h / 2 - idr.yPos) < idr.radius + 14) {
          this.damagePlayer(1, false);
          p.vy = -340;
        }
      }
    }
  }

  private updatePendulums(_dt: number) {
    const p = this.player;
    for (const pd of this.pendulums) {
      const prevAngle = pd.angle;
      pd.angle = Math.sin(this.time * pd.speed) * pd.maxAngle;
      if (
        prevAngle * pd.angle <= 0 &&
        prevAngle !== pd.angle &&
        this.whooshCooldown <= 0 &&
        Math.abs(pd.pivotX - p.x) < 420
      ) {
        this.whooshCooldown = 0.5;
        soundEngine.playPendulumWhoosh();
      }
      pd.bobX = pd.pivotX + Math.sin(pd.angle) * pd.length;
      pd.bobY = pd.pivotY + Math.cos(pd.angle) * pd.length;
      const br = pd.bobRadius ?? 20;

      if (p.shieldTimer <= 0 && p.invulnTimer <= 0) {
        if (Math.hypot(p.x + p.w / 2 - pd.bobX, p.y + p.h / 2 - pd.bobY) < br + 14) {
          this.damagePlayer(1, false);
          p.vy = -340;
          p.vx = (p.x + p.w / 2 < pd.bobX ? -1 : 1) * 220;
        }
      }
    }
  }

  private updateSkyRifts(_dt: number) {
    const p = this.player;
    for (const rf of this.skyRifts) {
      const cycle = (this.time + (rf.phaseOffset ?? 0)) % rf.period;
      rf.firing = cycle < 0.6;
      rf.telegraph = !rf.firing && cycle > rf.period - 0.75;
      if (rf.firing && p.shieldTimer <= 0 && p.invulnTimer <= 0) {
        if (aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 8, rf.x - 10, rf.y + 8, 20, this.stage.height - rf.y)) {
          this.damagePlayer(1, false);
          p.vy = -320;
        }
      }
    }
  }

  private updateScarf(dt: number) {
    const p = this.player;
    const anchorX = p.x + p.w / 2 - p.facing * 6;
    const anchorY = p.y + 22;
    p.scarf[0].x = anchorX;
    p.scarf[0].y = anchorY;

    const segLen = 5.6;
    const fallLift = p.grounded ? 0 : Math.max(-70, Math.min(35, -p.vy * 0.14));
    const speedTail = Math.abs(p.vx) * 0.25;

    for (let i = 1; i < p.scarf.length; i++) {
      const prev = p.scarf[i - 1];
      const cur = p.scarf[i];
      cur.x -= p.facing * (58 + speedTail) * dt;
      cur.y += (Math.sin(this.time * 10.5 + i * 0.85) * 34 + fallLift) * dt;

      const dx = cur.x - prev.x;
      const dy = cur.y - prev.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      if (dist > segLen) {
        cur.x = prev.x + (dx / dist) * segLen;
        cur.y = prev.y + (dy / dist) * segLen;
      }
    }
  }

  private checkSpikes() {
    const p = this.player;
    if (p.shieldTimer > 0 || p.invulnTimer > 0) return;
    for (const sk of this.stage.spikes) {
      if (aabbOverlap(p.x + 4, p.y + 4, p.w - 8, p.h - 6, sk.x + 2, sk.y + 4, sk.w - 4, sk.h - 4)) {
        this.damagePlayer(1, false);
        p.vy = -380;
        p.vx = -p.facing * 200;
        return;
      }
    }
  }

  private updateEnemies(dt: number, prevPlayerBottom: number) {
    const p = this.player;
    for (const en of this.enemies) {
      if (!en.alive) continue;
      en.hitFlash = Math.max(0, en.hitFlash - dt);

      if (en.koTimer > 0) {
        en.koTimer -= dt;
        en.y += 140 * dt;
        if (en.koTimer <= 0) en.alive = false;
        continue;
      }

      if (en.stunTimer > 0) {
        en.stunTimer -= dt;
      } else {
        en.x += en.vx * en.dir * dt;
        if (en.x <= en.patrolMinX) {
          en.x = en.patrolMinX;
          en.dir = 1;
        } else if (en.x + en.w >= en.patrolMaxX) {
          en.x = en.patrolMaxX - en.w;
          en.dir = -1;
        }
        en.facing = en.dir;
      }

      if (aabbOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, en.x, en.y, en.w, en.h)) {
        if (en.type !== 'spike_block' && isStompCollision(prevPlayerBottom, p.vy, en.y, en.h)) {
          p.vy = -460;
          p.grounded = false;
          p.squashX = 1.18;
          p.squashY = 0.82;
          en.hp -= 1;
          en.hitFlash = 0.08;
          this.hitstopTimer = 0.045;
          this.trauma = Math.min(1, this.trauma + 0.35);
          soundEngine.playStomp();

          if (en.hp <= 0) {
            this.killEnemy(en);
          } else {
            this.spawnParticles(en.x + en.w / 2, en.y + 8, 10, ['#FFFFFF', '#FF1E42'], 180, 5, 380);
          }
        } else if (en.stunTimer > 0) {
          // Stunned enemy doesn't deal contact damage
        } else if (p.shieldTimer > 0) {
          if (en.type === 'glitch_cube') {
            this.killEnemy(en);
          } else {
            p.vx = (p.x < en.x ? -1 : 1) * 240;
          }
        } else if (p.invulnTimer <= 0) {
          this.damagePlayer(1, false);
          p.vy = -340;
          p.vx = (p.x < en.x ? -1 : 1) * 220;
        }
      }
    }
  }

  private killEnemy(en: RuntimeEnemy) {
    en.koTimer = 0.32;
    this.defeatedEntities[en.type] = (this.defeatedEntities[en.type] ?? 0) + 1;
    this.abilityCooldown = Math.max(0, this.abilityCooldown - COOLDOWN_REDUCTION_PER_EVENT);
    this.spawnParticles(en.x + en.w / 2, en.y + en.h / 2, 18, ['#FF1E42', '#52525B', '#FFFFFF'], 240, 6, 420);
    this.triggerColorWave(en.x + en.w / 2, en.y + en.h / 2, 260, '#00B87C');
  }

  private updateBoss(dt: number, prevPlayerBottom: number) {
    const b = this.boss;
    if (!b || b.state === 'defeated') return;

    const p = this.player;
    if (!b.activated) {
      if (p.x + p.w >= b.arenaMinX - 80 || this.stage.isBoss) {
        b.activated = true;
        this.triggerBossIntro(b);
      } else {
        return;
      }
    }

    b.hitFlash = Math.max(0, b.hitFlash - dt);
    b.stateTimer -= dt;
    if (b.flippedTimer && b.flippedTimer > 0) {
      b.flippedTimer = Math.max(0, b.flippedTimer - dt);
    }

    // Boss shockwave expansion
    if (b.shockwaveActive) {
      b.shockwaveRadius += 380 * dt;
      const distX = Math.abs(p.x + p.w / 2 - b.shockwaveX);
      const onFloor = p.y + p.h > b.floorY - 26;
      if (Math.abs(distX - b.shockwaveRadius) < 18 && onFloor) {
        if (p.shieldTimer <= 0 && p.invulnTimer <= 0 && p.flightTimer <= 0) {
          this.damagePlayer(1, false);
          p.vy = -360;
        }
      }
      if (b.shockwaveRadius > 540) {
        b.shockwaveActive = false;
      }
    }

    // King Null Mid-Fight Awakening Sequence (2.8s total: 1.4s Blood Weapon Beam -> 1.4s Awakening Absorption)
    if (b.bossKind === 'king_null' && b.state === 'awakening') {
      const centerX = (b.arenaMinX + b.arenaMaxX - b.w) * 0.5;
      b.x += (centerX - b.x) * Math.min(1, dt * 6);
      b.y = b.floorY - 240 + Math.sin(this.time * 4) * 8;
      if (b.stateTimer <= 1.4 && !p.awakened) {
        p.awakened = true;
        this.slowMoTimer = 0.45;
        this.activeCompanion = 'rewrite';
        this.abilityMaxCooldown = getAbilityMaxCooldown(this.difficulty, 'rewrite');
        this.abilityCooldown = 0;
        this.awakeningBannerAr = 'لم أكن بلا قدرة... أنا الصفحة النقية!';
        soundEngine.playPixelRewrite();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 34, ['#C084FC', '#A855F7', '#E9D5FF', '#FFFFFF'], 300, 7, 120);
        this.triggerColorWave(p.x + p.w / 2, p.y + p.h / 2, 460, '#C084FC');
        this.triggerColorWave(p.x + p.w / 2, p.y + p.h / 2, 340, '#A855F7');
      }
      if (b.stateTimer <= 0) {
        this.awakeningBannerAr = null;
        b.state = 'idle';
        b.stateTimer = 0.9;
      }
      return;
    }

    if (b.bossKind === 'crimson_stamp') {
      this.updateBossCrimsonStamp(b, dt);
    } else if (b.bossKind === 'ink_monolith') {
      this.updateBossInkMonolith(b, dt);
    } else if (b.bossKind === 'king_null') {
      this.updateBossKingNull(b, dt);
    } else if (b.bossKind === 'thorned_charger') {
      this.updateBossThornedCharger(b, dt);
    } else if (b.bossKind === 'crimson_shears') {
      this.updateBossCrimsonShears(b, dt);
    } else if (b.bossKind === 'ink_stalker') {
      this.updateBossInkStalker(b, dt);
    } else if (b.bossKind === 'null_sentinel') {
      this.updateBossNullSentinel(b, dt);
    } else {
      this.updateBossCubeWarden(b, dt);
    }

    // Submerged Ink Stalker ignores physical stomp/contact while diving under ink
    if (b.submerged) return;

    // Player collision with Boss
    if (aabbOverlap(p.x + 2, p.y + 2, p.w - 4, p.h - 4, b.x, b.y, b.w, b.h)) {
      const canStomp =
        (b.bossKind === 'cube_warden' && b.state === 'stunned') ||
        (b.bossKind === 'thorned_charger' && b.state === 'stunned') ||
        (b.bossKind === 'crimson_shears' && b.state === 'stunned') ||
        (b.bossKind === 'ink_stalker' && b.state === 'stunned') ||
        (b.bossKind === 'null_sentinel' && b.state === 'stunned') ||
        (b.bossKind === 'crimson_stamp' && b.state === 'stunned') ||
        (b.bossKind === 'ink_monolith' && !b.shieldUp) ||
        (b.bossKind === 'king_null' && (b.state === 'stunned' || p.awakened));
      if (canStomp && isStompCollision(prevPlayerBottom, p.vy, b.y, b.h)) {
        p.vy = -540;
        p.grounded = false;
        this.damageBoss(1);
      } else if (
        (b.bossKind === 'thorned_charger' || b.bossKind === 'null_sentinel') &&
        b.state === 'charging' &&
        p.shieldTimer > 0
      ) {
        // Miv's Emerald Shield deflects Charger/Sentinel sprint and stuns it!
        this.trauma = Math.min(1, this.trauma + 0.55);
        soundEngine.playBossSlam();
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 20, ['#00B87C', '#FFFFFF', '#FF1E42'], 260, 6, 360);
        b.state = 'stunned';
        b.stateTimer = 2.2;
        p.vx = -b.dir * 190;
        p.vy = -220;
      } else if (p.shieldTimer > 0 || p.flightTimer > 0) {
        p.vx = (p.x < b.x + b.w / 2 ? -1 : 1) * 280;
        p.vy = -260;
      } else if (p.invulnTimer <= 0) {
        this.damagePlayer(1, false);
        p.vy = -380;
        p.vx = (p.x < b.x + b.w / 2 ? -1 : 1) * 260;
      }
    }
  }

  // Mini-Boss 4: «ظلّ نيل ERR-01» (Null Sentinel)
  private updateBossNullSentinel(b: RuntimeBoss, dt: number) {
    const p = this.player;
    switch (b.state) {
      case 'idle':
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 145 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          b.dir = p.x < b.x ? -1 : 1;
          b.state = Math.random() < 0.55 ? 'telegraph_charge' : 'telegraph_slam';
          b.stateTimer = 0.55;
        }
        break;
      case 'telegraph_charge':
        if (Math.random() < 0.45) {
          this.spawnParticles(b.x + b.w / 2, b.floorY - 8, 2, ['#FF1E42', '#A855F7'], 130, 4, 240);
        }
        if (b.stateTimer <= 0) {
          b.state = 'charging';
          b.stateTimer = 1.05;
        }
        break;
      case 'charging':
        b.x += b.dir * 405 * this.difficulty.enemySpeedScale * dt;
        if (b.x <= b.arenaMinX || b.x + b.w >= b.arenaMaxX || b.stateTimer <= 0) {
          b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
          this.trauma = Math.min(1, this.trauma + 0.35);
          soundEngine.playBossSlam();
          b.state = 'stunned';
          b.stateTimer = 1.65;
        }
        break;
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = -590;
          b.stateTimer = 1.5;
        }
        break;
      case 'slamming': {
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 165 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 22;
          this.trauma = Math.min(1, this.trauma + 0.5);
          soundEngine.playBossSlam();
          this.spawnParticles(b.x + b.w / 2, b.floorY, 16, ['#A855F7', '#FF1E42', '#FFFFFF'], 240, 5, 380);
          b.state = 'stunned';
          b.stateTimer = 2.2;
        }
        break;
      }
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 0.85;
        }
        break;
    }
  }

  // Mini-Boss 1: «المُدرّع الشائك» (Thorned Charger)
  private updateBossThornedCharger(b: RuntimeBoss, dt: number) {
    const p = this.player;
    switch (b.state) {
      case 'idle':
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 62 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          b.dir = p.x < b.x ? -1 : 1;
          b.state = 'telegraph_charge';
          b.stateTimer = 0.65;
        }
        break;
      case 'telegraph_charge':
        // Scrapes the ground with red sparks for 0.65s
        if (Math.random() < 0.45) {
          this.spawnParticles(b.x + (b.dir === 1 ? 8 : b.w - 8), b.floorY - 4, 2, ['#FF1E42', '#FFB800'], 120, 4, 300);
        }
        if (b.stateTimer <= 0) {
          b.state = 'charging';
          b.stateTimer = 1.45;
        }
        break;
      case 'charging':
        b.x += b.dir * 390 * this.difficulty.enemySpeedScale * dt;
        if (b.x <= b.arenaMinX || b.x + b.w >= b.arenaMaxX || b.stateTimer <= 0) {
          b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
          this.trauma = Math.min(1, this.trauma + 0.55);
          soundEngine.playBossSlam();
          this.spawnParticles(b.x + (b.dir === 1 ? b.w : 0), b.floorY - 24, 18, ['#52525B', '#FF1E42', '#FFFFFF'], 240, 6, 440);
          b.state = 'stunned';
          b.stateTimer = 2.2;
        }
        break;
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 0.95;
        }
        break;
    }
  }

  // Mini-Boss 2: «مقصّ الرقابة» (Crimson Shears)
  private updateBossCrimsonShears(b: RuntimeBoss, dt: number) {
    const p = this.player;
    switch (b.state) {
      case 'idle': {
        const hoverY = b.floorY - 210 + Math.sin(this.time * 3.2) * 14;
        b.y += (hoverY - b.y) * Math.min(1, dt * 5);
        const targetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - b.w / 2));
        b.x += Math.sign(targetX - b.x) * 165 * this.difficulty.enemySpeedScale * dt;

        // Snip elevated paper bridges when gliding over them!
        for (const pf of this.platforms) {
          if (pf.kind === 'collapse' && !pf.broken && pf.collapseTimer === 0) {
            if (aabbOverlap(b.x, b.y, b.w, b.h + 24, pf.x, pf.y - 10, pf.w, pf.h + 20)) {
              pf.collapseTimer = 0.35;
              soundEngine.playPaperFlutter();
              this.spawnParticles(pf.x + pf.w / 2, pf.y, 8, ['#FFFFFF', '#E60026'], 140, 4, 240);
            }
          }
        }

        if (b.stateTimer <= 0) {
          b.state = 'telegraph_slam';
          b.stateTimer = 0.65;
        }
        break;
      }
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = 720;
          b.stateTimer = 1.0;
        }
        break;
      case 'slamming':
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 24;
          this.trauma = Math.min(1, this.trauma + 0.5);
          soundEngine.playBossSlam();
          this.spawnParticles(b.x + b.w / 2, b.floorY, 16, ['#E60026', '#FFFFFF'], 240, 5, 400);
          b.state = 'stunned';
          b.stateTimer = 2.0;
        }
        break;
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 1.15;
        }
        break;
    }
  }

  // Mini-Boss 3: «بندول الأعماق» (Ink Stalker)
  private updateBossInkStalker(b: RuntimeBoss, dt: number) {
    const p = this.player;
    switch (b.state) {
      case 'idle':
        b.submerged = false;
        b.y = b.floorY - b.h;
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 125 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          b.state = 'telegraph_slam';
          b.stateTimer = 0.75;
          b.submerged = true;
          soundEngine.playInkSplash();
          this.spawnParticles(b.x + b.w / 2, b.floorY, 12, ['#2563EB', '#60A5FA'], 160, 5, 280);
        }
        break;
      case 'telegraph_slam': {
        b.submerged = true;
        b.y = b.floorY - 18;
        const targetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - b.w / 2));
        b.x += Math.sign(targetX - b.x) * 210 * this.difficulty.enemySpeedScale * dt;
        if (Math.random() < 0.4) {
          this.spawnParticles(b.x + b.w / 2, b.floorY - 6, 2, ['#2563EB', '#60A5FA', '#FF1E42'], 95, 4, 220);
        }
        if (b.stateTimer <= 0) {
          b.submerged = false;
          b.state = 'slamming';
          b.vy = -520;
          b.stateTimer = 1.3;
          soundEngine.playInkSplash();
        }
        break;
      }
      case 'slamming':
        b.submerged = false;
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 20;
          this.trauma = Math.min(1, this.trauma + 0.45);
          soundEngine.playBossSlam();
          this.spawnParticles(b.x + b.w / 2, b.floorY, 18, ['#2563EB', '#FF1E42', '#FFFFFF'], 240, 5, 380);
          b.state = 'idle';
          b.stateTimer = 1.35;
        }
        break;
      case 'stunned':
        b.submerged = false;
        b.y = b.floorY - b.h;
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 1.1;
        }
        break;
    }
  }

  private updateBossCubeWarden(b: RuntimeBoss, dt: number) {
    const p = this.player;
    switch (b.state) {
      case 'idle':
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 55 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          b.state = Math.random() < 0.55 ? 'telegraph_slam' : 'telegraph_charge';
          b.stateTimer = 0.65;
        }
        break;
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = -520;
          b.stateTimer = 1.5;
        }
        break;
      case 'slamming':
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 24;
          this.trauma = Math.min(1, this.trauma + 0.55);
          soundEngine.playBossSlam();
          this.spawnParticles(b.x + b.w / 2, b.floorY, 20, ['#FF1E42', '#3F3F46'], 260, 7, 480);
          b.state = 'stunned';
          b.stateTimer = 2.2;
        }
        break;
      case 'telegraph_charge':
        b.dir = p.x < b.x ? -1 : 1;
        if (b.stateTimer <= 0) {
          b.state = 'charging';
          b.stateTimer = 1.25;
        }
        break;
      case 'charging':
        b.x += b.dir * 340 * this.difficulty.enemySpeedScale * dt;
        if (b.x <= b.arenaMinX || b.x + b.w >= b.arenaMaxX || b.stateTimer <= 0) {
          b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
          this.trauma = Math.min(1, this.trauma + 0.4);
          soundEngine.playBossSlam();
          b.state = 'stunned';
          b.stateTimer = 2.1;
        }
        break;
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 1.1;
        }
        break;
    }
  }

  private updateBossCrimsonStamp(b: RuntimeBoss, dt: number) {
    const p = this.player;
    b.laserActive = false;

    switch (b.state) {
      case 'idle': {
        const hoverY = b.floorY - 220 + Math.sin(this.time * 3) * 14;
        b.y += (hoverY - b.y) * Math.min(1, dt * 5);
        const targetX = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, p.x - b.w / 2));
        b.x += Math.sign(targetX - b.x) * 145 * this.difficulty.enemySpeedScale * dt;
        if (b.stateTimer <= 0) {
          b.state = Math.random() < 0.62 ? 'telegraph_slam' : 'laser_sweep';
          b.stateTimer = b.state === 'laser_sweep' ? 2.1 : 0.65;
          b.laserAngle = -0.65;
        }
        break;
      }
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = 680;
          b.stateTimer = 1.0;
        }
        break;
      case 'slamming':
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 24;
          this.trauma = Math.min(1, this.trauma + 0.55);
          soundEngine.playBossSlam();
          b.state = 'stunned';
          b.stateTimer = 2.3;
        }
        break;
      case 'laser_sweep': {
        b.laserActive = true;
        b.laserAngle += 0.65 * dt;
        const ox = b.x + b.w / 2;
        const oy = b.y + b.h / 2;
        if (p.shieldTimer <= 0 && p.invulnTimer <= 0) {
          const px = p.x + p.w / 2 - ox;
          const py = p.y + p.h / 2 - oy;
          if (py > 0) {
            const beamX = Math.tan(b.laserAngle) * py;
            if (Math.abs(px - beamX) < 20) {
              this.damagePlayer(1, false);
              p.vy = -300;
            }
          }
        }
        if (b.stateTimer <= 0) {
          b.laserActive = false;
          b.state = 'idle';
          b.stateTimer = 1.2;
        }
        break;
      }
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 1.2;
        }
        break;
    }
  }

  private updateBossInkMonolith(b: RuntimeBoss, dt: number) {
    const p = this.player;
    if (!b.shieldUp) {
      b.shieldStunTimer -= dt;
      if (b.shieldStunTimer <= 0) {
        b.shieldUp = true;
      }
    }

    switch (b.state) {
      case 'idle':
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 65 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          b.state = 'telegraph_slam';
          b.stateTimer = 0.65;
        }
        break;
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = -440;
          b.stateTimer = 1.5;
        }
        break;
      case 'slamming':
        b.vy += GRAVITY * dt;
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 24;
          this.trauma = Math.min(1, this.trauma + 0.5);
          soundEngine.playBossSlam();
          // Launch 2 ink orbs across the arena
          this.projectiles.push(
            {
              id: `ink_${Math.round(this.time * 100)}_l`,
              x: b.x,
              y: b.y + b.h - 24,
              vx: -230 * this.difficulty.enemySpeedScale,
              vy: -120,
              radius: 10,
              converted: false,
              alive: true,
            },
            {
              id: `ink_${Math.round(this.time * 100)}_r`,
              x: b.x + b.w,
              y: b.y + b.h - 24,
              vx: 230 * this.difficulty.enemySpeedScale,
              vy: -120,
              radius: 10,
              converted: false,
              alive: true,
            }
          );
          b.state = 'idle';
          b.stateTimer = 1.6;
        }
        break;
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.shieldUp = true;
          b.state = 'idle';
          b.stateTimer = 1.3;
        }
        break;
    }
  }

  private updateBossKingNull(b: RuntimeBoss, dt: number) {
    const p = this.player;
    const hoverY = b.floorY - 230 + Math.sin(this.time * 2.4) * 18;

    switch (b.state) {
      case 'idle':
        b.y += (hoverY - b.y) * Math.min(1, dt * 4);
        b.dir = p.x < b.x ? -1 : 1;
        b.x += b.dir * 105 * this.difficulty.enemySpeedScale * dt;
        b.x = Math.max(b.arenaMinX, Math.min(b.arenaMaxX - b.w, b.x));
        if (b.stateTimer <= 0) {
          if (Math.random() < 0.65) {
            // Fire aimed Blood Weapon orb bursts
            const burstCount = b.awakeningTriggered ? 3 : 2;
            const ox = b.x + b.w / 2;
            const oy = b.y + b.h / 2;
            const tx = p.x + p.w / 2;
            const ty = p.y + p.h / 2;
            const baseAng = Math.atan2(ty - oy, tx - ox);
            const spd = (b.awakeningTriggered ? 280 : 240) * this.difficulty.enemySpeedScale;
            for (let i = 0; i < burstCount; i++) {
              const ang = baseAng + (i - (burstCount - 1) / 2) * 0.24;
              this.projectiles.push({
                id: `null_orb_${Math.round(this.time * 1000)}_${i}`,
                x: ox,
                y: oy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 11,
                converted: false,
                alive: true,
              });
            }
            b.stateTimer = b.awakeningTriggered ? 1.55 : 1.7;
          } else {
            b.state = 'telegraph_slam';
            b.stateTimer = 0.6;
          }
        }
        break;
      case 'telegraph_slam':
        if (b.stateTimer <= 0) {
          b.state = 'slamming';
          b.vy = 620;
          b.stateTimer = 1.1;
        }
        break;
      case 'slamming':
        b.y += b.vy * dt;
        if (b.y + b.h >= b.floorY) {
          b.y = b.floorY - b.h;
          b.vy = 0;
          b.shockwaveActive = true;
          b.shockwaveX = b.x + b.w / 2;
          b.shockwaveRadius = 24;
          this.trauma = Math.min(1, this.trauma + 0.6);
          soundEngine.playBossSlam();

          // Shatter a floor shatterable segment near impact
          for (const pf of this.platforms) {
            if (pf.kind === 'shatterable' && !pf.broken && Math.abs(pf.x + pf.w / 2 - (b.x + b.w / 2)) < 210) {
              pf.broken = true;
              pf.respawnTimer = 8.0;
              this.spawnParticles(pf.x + pf.w / 2, pf.y, 14, ['#FF1E42', '#3F3F46'], 200, 5, 360);
              break;
            }
          }

          b.state = 'stunned';
          b.stateTimer = 1.9;
        }
        break;
      case 'stunned':
        if (b.stateTimer <= 0) {
          b.state = 'idle';
          b.stateTimer = 1.1;
        }
        break;
    }
  }

  private updateProjectiles(dt: number) {
    const p = this.player;
    const b = this.boss;

    for (const pr of this.projectiles) {
      if (!pr.alive) continue;

      if (pr.converted && b && b.state !== 'defeated') {
        // Home swiftly into King Null's cyclops eye with radiant purple trail
        const tx = b.x + b.w / 2;
        const ty = b.y + b.h * 0.42;
        const dx = tx - pr.x;
        const dy = ty - pr.y;
        const dist = Math.hypot(dx, dy) || 1;
        pr.vx = (dx / dist) * 580;
        pr.vy = (dy / dist) * 580;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        this.spawnParticles(pr.x, pr.y, 1, ['#A855F7', '#D8B4FE', '#F3E8FF'], 35, 3.5, 0);
        if (dist < 42) {
          pr.alive = false;
          this.damageBoss(1);
        }
        continue;
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.x < -60 || pr.x > this.stage.width + 60 || pr.y < -60 || pr.y > this.stage.height + 60) {
        pr.alive = false;
        continue;
      }

      if (p.shieldTimer > 0) {
        if (Math.hypot(p.x + p.w / 2 - pr.x, p.y + p.h / 2 - pr.y) < 38) {
          pr.alive = false;
          this.spawnParticles(pr.x, pr.y, 8, ['#00B87C', '#FFFFFF'], 160, 4, 180);
        }
      } else if (p.invulnTimer <= 0) {
        if (Math.hypot(p.x + p.w / 2 - pr.x, p.y + p.h / 2 - pr.y) < pr.radius + 14) {
          pr.alive = false;
          this.damagePlayer(1, false);
          p.vy = -290;
        }
      }
    }

    if (this.projectiles.length > 40) {
      this.projectiles = this.projectiles.filter((pr) => pr.alive);
    }
  }

  private damageBoss(dmg: number) {
    const b = this.boss;
    if (!b || b.state === 'defeated') return;
    b.hp -= dmg;
    b.hitFlash = 0.12;
    this.hitstopTimer = 0.06;
    this.trauma = Math.min(1, this.trauma + 0.55);
    soundEngine.playStomp();
    this.spawnParticles(b.x + b.w / 2, b.y + 12, 22, ['#00B87C', '#FFFFFF', '#FF1E42'], 280, 7, 360);
    this.triggerColorWave(b.x + b.w / 2, b.y + b.h / 2, 340, '#00B87C');

    // King Null Mid-Fight Awakening at 60% HP (2.8s sequence)
    if (b.bossKind === 'king_null' && !b.awakeningTriggered && b.hp > 0 && b.hp <= Math.ceil(b.maxHp * 0.6)) {
      b.awakeningTriggered = true;
      b.state = 'awakening';
      b.stateTimer = 2.8;
      this.projectiles = [];
      this.awakeningBannerAr = 'أنت مجرد فراغ بلا قدرة!';
      soundEngine.playLaserZap();
      return;
    }

    if (b.hp > 0) {
      b.state = 'idle';
      b.stateTimer = 1.0;
      if (b.bossKind === 'ink_monolith') b.shieldUp = true;
      if (!b.isMiniBoss && b.hp <= Math.ceil(b.maxHp / 2) && this.enemies.filter((e) => e.alive).length < 2) {
        this.enemies.push({
          id: `boss_minion_${Math.round(this.time * 100)}`,
          type: 'glitch_cube',
          x: b.arenaMinX + 40,
          y: b.floorY - 36,
          w: 34,
          h: 34,
          vx: 105 * this.difficulty.enemySpeedScale,
          vy: 0,
          hp: 1,
          maxHp: 1,
          patrolMinX: b.arenaMinX + 10,
          patrolMaxX: b.arenaMaxX - 10,
          dir: 1,
          hitFlash: 0,
          koTimer: 0,
          stunTimer: 0,
          alive: true,
          blinkTimer: 0,
          facing: 1,
        });
      }
    } else {
      b.state = 'defeated';
      b.shockwaveActive = false;
      b.laserActive = false;
      this.projectiles = [];
      this.defeatedEntities[b.bossKind] = (this.defeatedEntities[b.bossKind] ?? 0) + 1;
      if (b.isMiniBoss) {
        soundEngine.playGateUnlock();
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 34, ['#00B87C', '#FFFFFF', '#FFB800'], 320, 7, 300);
        this.triggerColorWave(this.stage.portal.x, this.stage.portal.y, 800, '#00B87C');
      } else {
        this.bossCageBroken = true;
        this.companionRescued = true;
        this.starsCollected = this.totalStars;
        this.bossVictoryDelay = 1.25;
        soundEngine.playCompanionShield();
        this.spawnParticles(b.x + b.w / 2, b.y + b.h / 2, 54, ['#00B87C', '#FFFFFF', '#A855F7', '#FFB800'], 380, 8, 260);
        this.triggerColorWave(this.stage.portal.x, this.stage.portal.y, 1400, '#00B87C');
      }
    }
  }

  private updatePixels(dt: number) {
    const p = this.player;
    const pxCenter = p.x + p.w / 2;
    const pyCenter = p.y + p.h / 2;

    for (const px of this.pixels) {
      if (px.collected) continue;
      if (px.kind === 'hidden' && !px.revealed && p.shieldTimer <= 0) continue;

      const dist = Math.hypot(px.x - pxCenter, px.y - pyCenter);
      if ((p.shieldTimer > 0 || p.meroChargeTimer > 0) && dist < 210) {
        px.x += ((pxCenter - px.x) / Math.max(1, dist)) * 380 * dt;
        px.y += ((pyCenter - px.y) / Math.max(1, dist)) * 380 * dt;
      }

      if (dist < 28) {
        px.collected = true;
        this.pixelCombo += 1;
        this.comboTimer = 1.8;
        this.abilityCooldown = Math.max(0, this.abilityCooldown - COOLDOWN_REDUCTION_PER_EVENT);

        if (px.kind === 'star') {
          this.starsCollected += 1;
          soundEngine.playPixelPickup(this.pixelCombo, true);
          this.spawnParticles(px.x, px.y, 14, ['#FFB800', '#FFFFFF', '#00B87C'], 220, 6, 260);
          this.triggerColorWave(px.x, px.y, 290, '#FFB800');
        } else {
          this.shardsCollected += 1;
          soundEngine.playPixelPickup(this.pixelCombo, false);
          this.spawnParticles(px.x, px.y, 8, ['#00B87C', '#FFFFFF'], 160, 5, 220);
          this.triggerColorWave(px.x, px.y, 190, '#00B87C');
        }
      }
    }
  }

  private checkCheckpoints() {
    const p = this.player;
    for (const cp of this.stage.checkpoints) {
      if (cp.easyOnly && !this.difficulty.extraCheckpoints) continue;
      if (this.activatedCheckpoints.has(cp.id)) continue;
      if (Math.abs(p.x + p.w / 2 - cp.x) < 34 && Math.abs(p.y + p.h - cp.y) < 72) {
        this.activatedCheckpoints.add(cp.id);
        this.respawnPoint = { x: cp.x - p.w / 2, y: cp.y - p.h - 4 };
        soundEngine.playCheckpoint();
        this.spawnParticles(cp.x, cp.y - 45, 16, ['#00B87C', '#FFFFFF'], 200, 5, 220);
        this.triggerColorWave(cp.x, cp.y - 40, 350, '#00B87C');
      }
    }
  }

  public damagePlayer(amount: number, fromPit: boolean) {
    const p = this.player;
    if (!fromPit && (p.shieldTimer > 0 || p.invulnTimer > 0)) return;

    this.hearts = Math.max(0, this.hearts - amount);
    this.damageTaken += amount;
    this.hitstopTimer = 0.05;
    this.trauma = Math.min(1, this.trauma + 0.5);
    p.hurtTimer = 0.45;
    p.invulnTimer = 1.2;
    soundEngine.playHurt();
    this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, 14, ['#FF1E42', '#FFFFFF'], 220, 5, 360);

    if (this.hearts <= 0) {
      this.status = 'defeat';
      soundEngine.playDefeat();
      return;
    }

    if (fromPit) {
      p.x = this.respawnPoint.x;
      p.y = this.respawnPoint.y;
      p.vx = 0;
      p.vy = 0;
      p.flightTimer = 0;
    } else {
      p.vy = Math.min(p.vy, -320);
      p.vx = p.vx === 0 ? -p.facing * 180 : p.vx;
    }
  }

  private updateCamera(dt: number, viewW: number, viewH: number) {
    const p = this.player;
    const lookAhead = p.facing * 65;
    let targetX = p.x + p.w / 2 + lookAhead - viewW * 0.42;
    let targetY = p.y + p.h / 2 - viewH * 0.56;

    if (this.boss && this.boss.activated && this.boss.state !== 'defeated') {
      const arenaCenterX = (this.boss.arenaMinX + this.boss.arenaMaxX) * 0.5;
      targetX = arenaCenterX - viewW * 0.5;
      targetY = Math.min(this.boss.floorY - viewH * 0.84, targetY);
    }

    const maxCamX = Math.max(0, this.stage.width - viewW);
    const maxCamY = Math.max(0, this.stage.height - viewH);
    const clampedX = Math.max(0, Math.min(maxCamX, targetX));
    const clampedY = Math.max(0, Math.min(maxCamY, targetY));

    this.cameraX += (clampedX - this.cameraX) * Math.min(1, dt * 7.5);
    this.cameraY += (clampedY - this.cameraY) * Math.min(1, dt * 6.5);
  }

  private checkLoreStones() {
    const stones = this.stage.loreStones;
    if (!stones || stones.length === 0) {
      this.activeLore = null;
      return;
    }
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h;
    let nearby: { id: string; titleAr: string; textAr: string } | null = null;

    for (const stone of stones) {
      const dist = Math.hypot(pcx - stone.x, pcy - stone.y);
      if (dist <= 76) {
        const frag = LORE_FRAGMENTS[stone.loreId];
        if (frag) {
          nearby = { id: frag.id, titleAr: frag.titleAr, textAr: frag.textAr };
        }
        if (!this.activatedLoreStones.has(stone.id)) {
          this.activatedLoreStones.add(stone.id);
          this.newlyDiscoveredLoreId = stone.loreId;
          soundEngine.playLoreWhisper();
          this.spawnParticles(stone.x, stone.y - 24, 14, ['#00B87C', '#FFB800', '#FFFFFF'], 140, 4, 140);
        }
        break;
      }
    }
    this.activeLore = nearby;
  }

  private updateSpiritMood() {
    const p = this.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    const miniBossAlive = Boolean(this.boss?.isMiniBoss && this.boss.state !== 'defeated');
    const portalDist = Math.hypot(pcx - this.stage.portal.x, pcy - (this.stage.portal.y - 36));

    if (this.status === 'victory' || (!this.stage.isBoss && !miniBossAlive && portalDist <= 220)) {
      this.spiritMood = 'victory_joy';
      this.spiritTarget = { x: this.stage.portal.x, y: this.stage.portal.y - 44 };
      return;
    }

    if (this.boss && this.boss.activated && this.boss.state !== 'defeated') {
      this.spiritMood = 'boss_tension';
      this.spiritTarget = null;
      return;
    }

    // Secret Sense: detect unbroken secret walls or uncollected hidden pixels within 260px
    let nearestSecret: { x: number; y: number; dist: number } | null = null;
    for (const pf of this.platforms) {
      if (pf.kind === 'secret_wall' && !pf.broken) {
        const cx = pf.x + pf.w / 2;
        const cy = pf.y + pf.h / 2;
        const d = Math.hypot(cx - pcx, cy - pcy);
        if (d <= 260 && (!nearestSecret || d < nearestSecret.dist)) {
          nearestSecret = { x: cx, y: cy, dist: d };
        }
      }
    }
    for (const px of this.pixels) {
      if (!px.collected && px.kind === 'hidden') {
        const d = Math.hypot(px.x - pcx, px.y - pcy);
        if (d <= 260 && (!nearestSecret || d < nearestSecret.dist)) {
          nearestSecret = { x: px.x, y: px.y, dist: d };
        }
      }
    }

    if (nearestSecret) {
      this.spiritMood = 'secret_sense';
      this.spiritTarget = { x: nearestSecret.x, y: nearestSecret.y };
      if (this.secretPingCooldown <= 0) {
        this.secretPingCooldown = 3.2;
        soundEngine.playSecretPing();
      }
      return;
    }

    this.spiritMood = 'normal';
    this.spiritTarget = null;
  }

  public getRenderState(): RenderWorldState {
    const shakeMag = this.trauma * this.trauma * 12;
    return {
      stage: this.stage,
      player: this.player,
      activeCompanion: this.activeCompanion,
      platforms: this.platforms,
      crates: this.crates,
      plates: this.plates,
      seesaws: this.seesaws,
      springs: this.springs,
      lasers: this.lasers,
      inkDrops: this.inkDrops,
      pendulums: this.pendulums,
      skyRifts: this.skyRifts,
      projectiles: this.projectiles,
      pixels: this.pixels,
      enemies: this.enemies,
      boss: this.boss,
      activatedCheckpoints: this.activatedCheckpoints,
      activatedLoreStones: this.activatedLoreStones,
      activeLore: this.activeLore,
      spiritMood: this.spiritMood,
      spiritTarget: this.spiritTarget,
      purpleScarfUnlocked: this.purpleScarfUnlocked,
      equippedCloak: this.equippedCloak,
      performanceMode: this.performanceMode,
      particles: this.particles,
      colorWaves: this.colorWaves,
      restoredZones: this.restoredZones,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      shakeX: (Math.random() * 2 - 1) * shakeMag,
      shakeY: (Math.random() * 2 - 1) * shakeMag,
      time: this.time,
      extraCheckpoints: this.difficulty.extraCheckpoints,
      bossCageBroken: this.bossCageBroken,
      isBossRush: this.isBossRush,
      dotExtras: {
        alertFall: !this.player.grounded && this.player.vy > 360,
        sprintFactor: Math.min(1, Math.abs(this.player.vx) / RUN_SPEED),
        landingSettle: this.landingSettleTimer / 0.24,
        shieldBurst: this.shieldBurstTimer / 0.35,
      },
    };
  }

  public getActiveHint(): string | null {
    return this.activeHintAr;
  }

  public getHudSnapshot(): HudSnapshot {
    const activeBuffTimer = Math.max(
      this.player.shieldTimer,
      this.player.flightTimer,
      this.player.meroChargeTimer,
      this.player.rewriteActiveTimer
    );
    return {
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      starsCollected: this.starsCollected,
      totalStars: this.totalStars,
      shardsCollected: this.shardsCollected,
      abilityCooldown: this.abilityCooldown,
      abilityMaxCooldown: this.abilityMaxCooldown,
      abilityActiveTimer: activeBuffTimer,
      activeCompanion: this.activeCompanion,
      allowCompanionSwitch: this.allowCompanionSwitch && (!this.player.awakened || this.isBossRush),
      awakened: this.player.awakened,
      awakeningBannerAr: this.awakeningBannerAr,
      bossHp: this.boss ? Math.max(0, this.boss.hp) : 0,
      bossMaxHp:
        this.boss && (this.stage.isBoss || (this.boss.isMiniBoss && this.boss.activated)) && this.boss.state !== 'defeated'
          ? this.boss.maxHp
          : 0,
      bossNameAr: this.boss ? this.boss.nameAr : '',
      bossKind: this.boss ? this.boss.bossKind : undefined,
      bossIntroBanner: this.bossIntroTimer > 0 ? this.bossIntroBanner : null,
      status: this.status,
      elapsedTime: this.elapsedTime,
      damageTaken: this.damageTaken,
      companionRescued: this.companionRescued,
      activeHintAr: this.activeHintAr,
      activeLore: this.activeLore,
      newlyDiscoveredLoreId: this.newlyDiscoveredLoreId,
      defeatedEntities: { ...this.defeatedEntities },
    };
  }
}
