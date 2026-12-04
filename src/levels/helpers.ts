import {
  CheckpointDef,
  CrateDef,
  EnemyDef,
  InkDropDef,
  LaserDef,
  LoreStoneDef,
  PendulumDef,
  PixelCollectibleDef,
  PlatformDef,
  PressurePlateDef,
  SeesawDef,
  SpikeDef,
  SpringDef,
  StageHintDef,
} from '../types/game';

export const plat = (
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  kind: PlatformDef['kind'] = 'ground',
  extra?: Partial<PlatformDef>
): PlatformDef => ({ id, x, y, w, h, kind, ...extra });

export const crate = (
  id: string,
  x: number,
  y: number,
  size = 46,
  material: 'wood' | 'stone' = 'stone'
): CrateDef => ({ id, x, y, size, material });

export const plate = (
  id: string,
  x: number,
  y: number,
  targetGateId: string,
  w = 66
): PressurePlateDef => ({ id, x, y, w, targetGateId });

export const seesaw = (
  id: string,
  pivotX: number,
  pivotY: number,
  length = 300,
  maxAngle = 0.3
): SeesawDef => ({ id, pivotX, pivotY, length, maxAngle });

export const spring = (
  id: string,
  x: number,
  y: number,
  power = 810,
  style: 'emerald' | 'paperclip' = 'emerald',
  w = 46
): SpringDef => ({ id, x, y, w, power, style });

export const spike = (
  id: string,
  x: number,
  y: number,
  w = 48,
  h = 18,
  kind: 'spikes' | 'spike_block' = 'spikes'
): SpikeDef => ({ id, x, y, w, h, kind });

export const laser = (
  id: string,
  x: number,
  y: number,
  dir: 'down' | 'right' | 'left',
  maxLength: number,
  period = 3.0,
  onDuration = 1.7,
  phaseOffset = 0
): LaserDef => ({ id, x, y, dir, maxLength, period, onDuration, phaseOffset });

export const inkDrop = (
  id: string,
  x: number,
  baseY: number,
  peakHeight: number,
  period = 2.5,
  phaseOffset = 0
): InkDropDef => ({ id, x, baseY, peakHeight, period, phaseOffset });

export const pendulum = (
  id: string,
  pivotX: number,
  pivotY: number,
  length = 180,
  maxAngle = 0.62,
  speed = 2.2,
  bobRadius = 21
): PendulumDef => ({ id, pivotX, pivotY, length, maxAngle, speed, bobRadius });

export const pixel = (
  id: string,
  x: number,
  y: number,
  kind: 'star' | 'shard' | 'hidden' = 'shard',
  color?: string
): PixelCollectibleDef => ({ id, x, y, kind, color });

export const enemy = (
  id: string,
  type: EnemyDef['type'],
  x: number,
  y: number,
  patrolMinX: number,
  patrolMaxX: number,
  speed?: number
): EnemyDef => ({ id, type, x, y, patrolMinX, patrolMaxX, speed });

export const cp = (
  id: string,
  x: number,
  y: number,
  easyOnly = false
): CheckpointDef => ({ id, x, y, easyOnly });

export const hint = (x: number, y: number, textAr: string): StageHintDef => ({
  x,
  y,
  textAr,
});

export const lore = (id: string, loreId: string, x: number, y: number): LoreStoneDef => ({
  id,
  loreId,
  x,
  y,
});
