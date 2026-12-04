export type CompanionAbility = 'miv' | 'rafif' | 'mero' | 'rewrite';

export type CloakId = 'emerald' | 'crimson' | 'ink_blue' | 'purple_particle' | 'solar_prism';

export type TouchSize = 'small' | 'medium' | 'large';

export type PerformanceMode = 'high' | 'balanced';

export type DifficultyId = 'easy' | 'normal' | 'hard';

export interface DifficultyConfig {
  id: DifficultyId;
  labelAr: string;
  hearts: number;
  enemySpeedScale: number;
  abilityCooldown: number;
  extraCheckpoints: boolean;
  bossHp: number;
}

export type AppScreen =
  | 'loading'
  | 'menu'
  | 'worlds'
  | 'story'
  | 'playing'
  | 'bossrush'
  | 'ending';

export type GameStatus = 'playing' | 'paused' | 'victory' | 'defeat';

export interface Vec2 {
  x: number;
  y: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind?:
    | 'ground'
    | 'stone'
    | 'ruin'
    | 'gate'
    | 'moving'
    | 'collapse'
    | 'buoyant'
    | 'cracked'
    | 'secret_wall'
    | 'gear'
    | 'phase'
    | 'shatterable';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  gateId?: string;
  phasePeriod?: number;
  phaseOffset?: number;
  gearRadius?: number;
  gearSpeed?: number;
}

export interface CrateDef {
  id: string;
  x: number;
  y: number;
  size: number;
  material?: 'wood' | 'stone';
}

export interface PressurePlateDef {
  id: string;
  x: number;
  y: number;
  w: number;
  targetGateId: string;
}

export interface SeesawDef {
  id: string;
  pivotX: number;
  pivotY: number;
  length: number;
  maxAngle?: number;
}

export interface SpringDef {
  id: string;
  x: number;
  y: number;
  w: number;
  power?: number;
  style?: 'emerald' | 'paperclip';
}

export interface SpikeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: 'spikes' | 'spike_block';
}

export interface LaserDef {
  id: string;
  x: number;
  y: number;
  dir: 'down' | 'right' | 'left';
  maxLength: number;
  period: number;
  onDuration: number;
  phaseOffset?: number;
}

export interface InkDropDef {
  id: string;
  x: number;
  baseY: number;
  peakHeight: number;
  period: number;
  phaseOffset?: number;
}

export interface PendulumDef {
  id: string;
  pivotX: number;
  pivotY: number;
  length: number;
  maxAngle: number;
  speed: number;
  bobRadius?: number;
}

export interface SkyRiftDef {
  id: string;
  x: number;
  y: number;
  period: number;
  phaseOffset?: number;
  width?: number;
}

export interface PixelCollectibleDef {
  id: string;
  x: number;
  y: number;
  kind: 'star' | 'shard' | 'hidden';
  color?: string;
}

export interface EnemyDef {
  id: string;
  type: 'glitch_cube' | 'armored_guard' | 'spike_block';
  x: number;
  y: number;
  patrolMinX: number;
  patrolMaxX: number;
  speed?: number;
}

export interface CheckpointDef {
  id: string;
  x: number;
  y: number;
  easyOnly?: boolean;
}

export type BossKind =
  | 'cube_warden'
  | 'crimson_stamp'
  | 'ink_monolith'
  | 'king_null'
  | 'thorned_charger'
  | 'crimson_shears'
  | 'ink_stalker'
  | 'null_sentinel';

export interface BossDef {
  id: string;
  nameAr: string;
  bossKind?: BossKind;
  isMiniBoss?: boolean;
  x: number;
  y: number;
  arenaMinX: number;
  arenaMaxX: number;
  floorY: number;
  hpOverride?: number;
}

export interface StageHintDef {
  x: number;
  y: number;
  textAr: string;
}

export interface LoreStoneDef {
  id: string;
  loreId: string;
  x: number;
  y: number;
}

export interface StageDef {
  worldId: number;
  stageNumber: number;
  titleAr: string;
  subtitleAr: string;
  width: number;
  height: number;
  spawn: Vec2;
  portal: Vec2;
  companion: CompanionAbility;
  allowCompanionSwitch?: boolean;
  isBoss?: boolean;
  platforms: PlatformDef[];
  crates: CrateDef[];
  plates: PressurePlateDef[];
  seesaws: SeesawDef[];
  springs: SpringDef[];
  spikes: SpikeDef[];
  lasers?: LaserDef[];
  inkDrops?: InkDropDef[];
  pendulums?: PendulumDef[];
  skyRifts?: SkyRiftDef[];
  pixels: PixelCollectibleDef[];
  enemies: EnemyDef[];
  checkpoints: CheckpointDef[];
  boss?: BossDef;
  hints?: StageHintDef[];
  loreStones?: LoreStoneDef[];
}

export interface WorldMeta {
  id: number;
  nameAr: string;
  subtitleAr: string;
  accentHex: string;
  companion: CompanionAbility;
  companionNameAr: string;
  companionSkillAr: string;
  implemented: boolean;
  stagesCount: number;
}

export interface SaveProgress {
  difficulty: DifficultyId;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  hapticsEnabled: boolean;
  storySeen: boolean;
  unlockedWorld: number;
  clearedStages: Record<string, boolean>;
  stageStars: Record<string, number>;
  hardCleared: Record<string, boolean>;
  rescuedCompanions: CompanionAbility[];
  discoveredLore?: string[];
  bossRushUnlocked?: boolean;
  purpleScarfUnlocked?: boolean;
  noDamageMedals?: Record<string, boolean>;
  speedMedals?: Record<string, boolean>;
  bestStageTimes?: Record<string, number>;
  equippedCloak?: CloakId;
  defeatedBestiary?: Record<string, number>;
  bossRushBestTime?: number | null;
  bossRushHighest?: number;
  touchSize?: TouchSize;
  touchOpacity?: number;
  performanceMode?: PerformanceMode;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface ColorWave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface RuntimePlatform extends PlatformDef {
  baseX: number;
  baseY: number;
  dx: number;
  dy: number;
  openProgress: number;
  isOpen: boolean;
  collapseTimer: number;
  respawnTimer: number;
  broken: boolean;
  dipOffset: number;
  dipVel: number;
  dipTimer?: number;
  phaseSolid: boolean;
  phaseCountdown: number;
  gearAngle: number;
  prevGearAngle: number;
}

export interface RuntimeCrate extends CrateDef {
  vx: number;
  vy: number;
  grounded: boolean;
}

export interface RuntimePlate extends PressurePlateDef {
  pressed: boolean;
  pressDepth: number;
}

export interface RuntimeSeesaw extends SeesawDef {
  angle: number;
  angVel: number;
}

export interface RuntimeSpring extends SpringDef {
  compress: number;
}

export interface RuntimeLaser extends LaserDef {
  active: boolean;
  telegraph: boolean;
  currentLength: number;
}

export interface RuntimeInkDrop extends InkDropDef {
  xPos: number;
  yPos: number;
  vy: number;
  radius: number;
}

export interface RuntimePendulum extends PendulumDef {
  angle: number;
  bobX: number;
  bobY: number;
}

export interface RuntimeSkyRift extends SkyRiftDef {
  telegraph: boolean;
  firing: boolean;
  boltY: number;
}

export interface BossProjectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  converted: boolean;
  alive: boolean;
}

export interface RuntimePixel extends PixelCollectibleDef {
  collected: boolean;
  bobOffset: number;
  revealed: boolean;
}

export interface RuntimeEnemy {
  id: string;
  type: 'glitch_cube' | 'armored_guard' | 'spike_block';
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  patrolMinX: number;
  patrolMaxX: number;
  dir: 1 | -1;
  hitFlash: number;
  koTimer: number;
  stunTimer: number;
  alive: boolean;
  blinkTimer: number;
  facing: 1 | -1;
}

export interface RuntimeBoss {
  id: string;
  nameAr: string;
  bossKind: BossKind;
  isMiniBoss?: boolean;
  activated?: boolean;
  flippedTimer?: number;
  submerged?: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  arenaMinX: number;
  arenaMaxX: number;
  floorY: number;
  state: 'idle' | 'telegraph_slam' | 'slamming' | 'stunned' | 'telegraph_charge' | 'charging' | 'laser_sweep' | 'awakening' | 'defeated';
  stateTimer: number;
  dir: 1 | -1;
  hitFlash: number;
  shockwaveX: number;
  shockwaveRadius: number;
  shockwaveActive: boolean;
  laserActive: boolean;
  laserAngle: number;
  shieldUp: boolean;
  shieldStunTimer: number;
  awakeningTriggered: boolean;
  defeatTimer: number;
}

export interface ScarfNode {
  x: number;
  y: number;
}

export interface DotPlayer {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  pushing: boolean;
  invulnTimer: number;
  hurtTimer: number;
  blinkTimer: number;
  squashX: number;
  squashY: number;
  walkCycle: number;
  shieldTimer: number;
  flightTimer: number;
  meroChargeTimer: number;
  rewriteActiveTimer: number;
  awakened: boolean;
  scarf: ScarfNode[];
}

export interface HudSnapshot {
  hearts: number;
  maxHearts: number;
  starsCollected: number;
  totalStars: number;
  shardsCollected: number;
  abilityCooldown: number;
  abilityMaxCooldown: number;
  abilityActiveTimer: number;
  activeCompanion: CompanionAbility;
  allowCompanionSwitch: boolean;
  awakened: boolean;
  awakeningBannerAr: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossNameAr: string;
  bossKind?: BossKind;
  bossIntroBanner?: {
    nameAr: string;
    epithetAr: string;
    accentHex: string;
  } | null;
  status: GameStatus;
  elapsedTime: number;
  damageTaken: number;
  companionRescued: boolean;
  activeHintAr: string | null;
  activeLore?: { id: string; titleAr: string; textAr: string } | null;
  newlyDiscoveredLoreId?: string | null;
  defeatedEntities?: Record<string, number>;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  abilityJustPressed: boolean;
  switchCompanionPressed?: boolean;
}
