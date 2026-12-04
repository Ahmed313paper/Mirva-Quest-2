import { evaluateStageMedals, isCloakUnlocked } from '../engine/cloaks';
import {
  CloakId,
  CompanionAbility,
  DifficultyConfig,
  DifficultyId,
  PerformanceMode,
  SaveProgress,
  TouchSize,
} from '../types/game';

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  easy: {
    id: 'easy',
    labelAr: 'سهل',
    hearts: 5,
    enemySpeedScale: 0.78,
    abilityCooldown: 8,
    extraCheckpoints: true,
    bossHp: 4,
  },
  normal: {
    id: 'normal',
    labelAr: 'متوسط',
    hearts: 3,
    enemySpeedScale: 1.0,
    abilityCooldown: 12,
    extraCheckpoints: false,
    bossHp: 5,
  },
  hard: {
    id: 'hard',
    labelAr: 'صعب',
    hearts: 2,
    enemySpeedScale: 1.25,
    abilityCooldown: 18,
    extraCheckpoints: false,
    bossHp: 6,
  },
};

export const STORAGE_KEY = 'mivra_quest_save_v1';

const VALID_CLOAKS: CloakId[] = ['emerald', 'crimson', 'ink_blue', 'purple_particle', 'solar_prism'];
const VALID_TOUCH_SIZES: TouchSize[] = ['small', 'medium', 'large'];
const VALID_PERF_MODES: PerformanceMode[] = ['high', 'balanced'];
const VALID_COMPANIONS: CompanionAbility[] = ['miv', 'rafif', 'mero', 'rewrite'];

export function createDefaultProgress(): SaveProgress {
  return {
    difficulty: 'normal',
    sfxEnabled: true,
    musicEnabled: true,
    hapticsEnabled: true,
    storySeen: false,
    unlockedWorld: 1,
    clearedStages: {},
    stageStars: {},
    hardCleared: {},
    rescuedCompanions: [],
    discoveredLore: [],
    bossRushUnlocked: false,
    purpleScarfUnlocked: false,
    noDamageMedals: {},
    speedMedals: {},
    bestStageTimes: {},
    equippedCloak: 'emerald',
    defeatedBestiary: {},
    bossRushBestTime: null,
    bossRushHighest: 0,
    touchSize: 'medium',
    touchOpacity: 85,
    performanceMode: 'high',
  };
}

export function sanitizeProgress(parsed: Partial<SaveProgress>): SaveProgress {
  const base = createDefaultProgress();
  const difficulty: DifficultyId =
    parsed.difficulty === 'easy' || parsed.difficulty === 'hard' || parsed.difficulty === 'normal'
      ? parsed.difficulty
      : base.difficulty;

  const unlockedWorld =
    typeof parsed.unlockedWorld === 'number' && parsed.unlockedWorld >= 1 && parsed.unlockedWorld <= 4
      ? Math.floor(parsed.unlockedWorld)
      : base.unlockedWorld;

  const clearedStages: Record<string, boolean> = {};
  if (parsed.clearedStages && typeof parsed.clearedStages === 'object') {
    for (const [k, v] of Object.entries(parsed.clearedStages)) {
      if (typeof v === 'boolean' && v) clearedStages[k] = true;
    }
  }

  const stageStars: Record<string, number> = {};
  if (parsed.stageStars && typeof parsed.stageStars === 'object') {
    for (const [k, v] of Object.entries(parsed.stageStars)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        stageStars[k] = Math.max(0, Math.min(3, Math.floor(v)));
      }
    }
  }

  const hardCleared: Record<string, boolean> = {};
  if (parsed.hardCleared && typeof parsed.hardCleared === 'object') {
    for (const [k, v] of Object.entries(parsed.hardCleared)) {
      if (typeof v === 'boolean' && v) hardCleared[k] = true;
    }
  }

  const noDamageMedals: Record<string, boolean> = {};
  if (parsed.noDamageMedals && typeof parsed.noDamageMedals === 'object') {
    for (const [k, v] of Object.entries(parsed.noDamageMedals)) {
      if (typeof v === 'boolean' && v) noDamageMedals[k] = true;
    }
  }

  const speedMedals: Record<string, boolean> = {};
  if (parsed.speedMedals && typeof parsed.speedMedals === 'object') {
    for (const [k, v] of Object.entries(parsed.speedMedals)) {
      if (typeof v === 'boolean' && v) speedMedals[k] = true;
    }
  }

  const bestStageTimes: Record<string, number> = {};
  if (parsed.bestStageTimes && typeof parsed.bestStageTimes === 'object') {
    for (const [k, v] of Object.entries(parsed.bestStageTimes)) {
      if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
        bestStageTimes[k] = Math.round(v * 100) / 100;
      }
    }
  }

  const defeatedBestiary: Record<string, number> = {};
  if (parsed.defeatedBestiary && typeof parsed.defeatedBestiary === 'object') {
    for (const [k, v] of Object.entries(parsed.defeatedBestiary)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        defeatedBestiary[k] = Math.floor(v);
      }
    }
  }

  const rescuedCompanions = Array.isArray(parsed.rescuedCompanions)
    ? parsed.rescuedCompanions.filter((c): c is CompanionAbility => VALID_COMPANIONS.includes(c))
    : [];

  const discoveredLore = Array.isArray(parsed.discoveredLore)
    ? Array.from(new Set(parsed.discoveredLore.filter((l): l is string => typeof l === 'string')))
    : [];

  const finishedCampaign = Boolean(parsed.bossRushUnlocked || clearedStages['4-8']);
  const touchOpacity =
    typeof parsed.touchOpacity === 'number' && Number.isFinite(parsed.touchOpacity)
      ? Math.max(40, Math.min(100, Math.round(parsed.touchOpacity)))
      : 85;

  const candidate: SaveProgress = {
    ...base,
    difficulty,
    sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : base.sfxEnabled,
    musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : base.musicEnabled,
    hapticsEnabled: typeof parsed.hapticsEnabled === 'boolean' ? parsed.hapticsEnabled : base.hapticsEnabled,
    storySeen: Boolean(parsed.storySeen),
    unlockedWorld,
    clearedStages,
    stageStars,
    hardCleared,
    rescuedCompanions,
    discoveredLore,
    bossRushUnlocked: finishedCampaign,
    purpleScarfUnlocked: Boolean(parsed.purpleScarfUnlocked || clearedStages['4-8']),
    noDamageMedals,
    speedMedals,
    bestStageTimes,
    defeatedBestiary,
    bossRushBestTime:
      typeof parsed.bossRushBestTime === 'number' && Number.isFinite(parsed.bossRushBestTime) && parsed.bossRushBestTime > 0
        ? Math.round(parsed.bossRushBestTime * 100) / 100
        : null,
    bossRushHighest:
      typeof parsed.bossRushHighest === 'number' && Number.isFinite(parsed.bossRushHighest)
        ? Math.max(0, Math.min(8, Math.floor(parsed.bossRushHighest)))
        : 0,
    touchSize: VALID_TOUCH_SIZES.includes(parsed.touchSize as TouchSize)
      ? (parsed.touchSize as TouchSize)
      : 'medium',
    touchOpacity,
    performanceMode: VALID_PERF_MODES.includes(parsed.performanceMode as PerformanceMode)
      ? (parsed.performanceMode as PerformanceMode)
      : 'high',
    equippedCloak: 'emerald',
  };

  const requestedCloak = VALID_CLOAKS.includes(parsed.equippedCloak as CloakId)
    ? (parsed.equippedCloak as CloakId)
    : 'emerald';
  candidate.equippedCloak = isCloakUnlocked(candidate, requestedCloak) ? requestedCloak : 'emerald';

  return candidate;
}

export function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createDefaultProgress();
    }
    return sanitizeProgress(parsed);
  } catch {
    return createDefaultProgress();
  }
}

export function saveProgress(progress: SaveProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors in private mode
  }
}

export function stageKey(worldId: number, stageNumber: number): string {
  return `${worldId}-${stageNumber}`;
}

export function isStageUnlocked(progress: SaveProgress, worldId: number, stageNumber: number): boolean {
  if (worldId > progress.unlockedWorld) return false;
  if (stageNumber <= 1) return true;
  return Boolean(progress.clearedStages[stageKey(worldId, stageNumber - 1)]);
}

export function getAbilityMaxCooldown(
  difficulty: DifficultyConfig,
  companion: 'miv' | 'rafif' | 'mero' | 'rewrite'
): number {
  if (companion === 'rewrite') {
    if (difficulty.id === 'easy') return 4.5;
    if (difficulty.id === 'hard') return 9;
    return 6;
  }
  return difficulty.abilityCooldown;
}

export function computeTotalStars(progress: SaveProgress): number {
  return Object.values(progress.stageStars).reduce((acc, s) => acc + (Number(s) || 0), 0);
}

export function computeMedalCounts(progress: SaveProgress): { noDamage: number; speedrun: number } {
  const noDamage = Object.values(progress.noDamageMedals ?? {}).filter(Boolean).length;
  const speedrun = Object.values(progress.speedMedals ?? {}).filter(Boolean).length;
  return { noDamage, speedrun };
}

export function hasHardFinalCrown(progress: SaveProgress): boolean {
  return Boolean(progress.hardCleared['4-8']);
}

export function recordDiscoveredLore(progress: SaveProgress, loreId: string): SaveProgress {
  const existing = progress.discoveredLore ?? [];
  if (existing.includes(loreId)) return progress;
  return {
    ...progress,
    discoveredLore: [...existing, loreId],
  };
}

export function mergeBestiaryKills(
  progress: SaveProgress,
  kills: Record<string, number> | undefined
): SaveProgress {
  if (!kills) return progress;
  const nextMap = { ...(progress.defeatedBestiary ?? {}) };
  let changed = false;
  for (const [id, count] of Object.entries(kills)) {
    if (count > 0) {
      nextMap[id] = (nextMap[id] ?? 0) + count;
      changed = true;
    }
  }
  if (!changed) return progress;
  return {
    ...progress,
    defeatedBestiary: nextMap,
  };
}

export function applyStageVictory(
  progress: SaveProgress,
  worldId: number,
  stageNumber: number,
  stars: number,
  isHard: boolean,
  rescuedCompanion?: 'miv' | 'rafif' | 'mero' | 'rewrite',
  runMetrics?: {
    elapsedTime: number;
    damageTaken: number;
    defeatedEntities?: Record<string, number>;
  }
): SaveProgress {
  const key = stageKey(worldId, stageNumber);
  const prevStars = progress.stageStars[key] ?? 0;
  const nextStars = Math.max(prevStars, Math.min(3, Math.max(0, stars)));
  const unlockedWorld =
    stageNumber === 8 && worldId >= progress.unlockedWorld && worldId < 4
      ? worldId + 1
      : progress.unlockedWorld;

  const rescued = [...progress.rescuedCompanions];
  if (rescuedCompanion && !rescued.includes(rescuedCompanion)) {
    rescued.push(rescuedCompanion);
  }

  const finishedCampaign = key === '4-8' || Boolean(progress.clearedStages['4-8']);

  const noDamageMedals = { ...(progress.noDamageMedals ?? {}) };
  const speedMedals = { ...(progress.speedMedals ?? {}) };
  const bestStageTimes = { ...(progress.bestStageTimes ?? {}) };

  if (runMetrics) {
    const evalRes = evaluateStageMedals(
      worldId,
      stageNumber,
      runMetrics.elapsedTime,
      runMetrics.damageTaken
    );
    if (evalRes.noDamage) noDamageMedals[key] = true;
    if (evalRes.speedrun) speedMedals[key] = true;
    const prevBest = bestStageTimes[key];
    if (prevBest === undefined || runMetrics.elapsedTime < prevBest) {
      bestStageTimes[key] = Math.round(runMetrics.elapsedTime * 100) / 100;
    }
  }

  const withVictory: SaveProgress = {
    ...progress,
    unlockedWorld,
    clearedStages: { ...progress.clearedStages, [key]: true },
    stageStars: { ...progress.stageStars, [key]: nextStars },
    hardCleared: isHard ? { ...progress.hardCleared, [key]: true } : progress.hardCleared,
    rescuedCompanions: rescued,
    bossRushUnlocked: finishedCampaign || progress.bossRushUnlocked,
    purpleScarfUnlocked: finishedCampaign || progress.purpleScarfUnlocked,
    noDamageMedals,
    speedMedals,
    bestStageTimes,
  };

  return mergeBestiaryKills(withVictory, runMetrics?.defeatedEntities);
}

export function applyBossRushResult(
  progress: SaveProgress,
  clearedAll: boolean,
  bossesClearedCount: number,
  elapsedTime: number,
  defeatedEntities?: Record<string, number>
): SaveProgress {
  const prevBest = progress.bossRushBestTime ?? null;
  const nextBest = clearedAll
    ? prevBest === null || elapsedTime < prevBest
      ? Math.round(elapsedTime * 100) / 100
      : prevBest
    : prevBest;
  const nextHighest = Math.max(progress.bossRushHighest ?? 0, bossesClearedCount);

  return mergeBestiaryKills(
    {
      ...progress,
      bossRushBestTime: nextBest,
      bossRushHighest: nextHighest,
    },
    defeatedEntities
  );
}

export interface SaveBackupEnvelope {
  app: 'mivra-quest';
  version: 1;
  exportedAt: string;
  data: SaveProgress;
}

export function exportSavePayload(progress: SaveProgress): string {
  const envelope: SaveBackupEnvelope = {
    app: 'mivra-quest',
    version: 1,
    exportedAt: new Date().toISOString(),
    data: sanitizeProgress(progress),
  };
  return JSON.stringify(envelope, null, 2);
}

export function encodeSaveBase64(progress: SaveProgress): string {
  const compact = JSON.stringify({
    app: 'mivra-quest',
    version: 1,
    data: sanitizeProgress(progress),
  });
  const bytes = new TextEncoder().encode(compact);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function importSaveData(
  rawInput: string
): { ok: true; progress: SaveProgress } | { ok: false; errorAr: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, errorAr: 'الحقل فارغ! الصق نص الحفظ أو اختر ملف JSON.' };
  }

  let jsonText = trimmed;
  if (!trimmed.startsWith('{')) {
    try {
      const bin = atob(trimmed);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      jsonText = new TextDecoder().decode(bytes);
    } catch {
      return { ok: false, errorAr: 'تنسيق نص الحفظ غير صالح.' };
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, errorAr: 'تعذّر قراءة بيانات الحفظ (JSON غير صالح).' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorAr: 'بنية ملف الحفظ غير متوافقة.' };
  }

  const obj = parsed as Record<string, unknown>;
  let payload: Partial<SaveProgress> | null = null;

  if (obj.app === 'mivra-quest' && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data)) {
    payload = obj.data as Partial<SaveProgress>;
  } else if (
    typeof obj.unlockedWorld === 'number' &&
    obj.clearedStages &&
    typeof obj.clearedStages === 'object'
  ) {
    payload = obj as Partial<SaveProgress>;
  }

  if (!payload) {
    return { ok: false, errorAr: 'ملف الحفظ لا ينتمي إلى MIVRA Quest.' };
  }

  if (
    payload.unlockedWorld !== undefined &&
    (typeof payload.unlockedWorld !== 'number' || payload.unlockedWorld < 1 || payload.unlockedWorld > 4)
  ) {
    return { ok: false, errorAr: 'بيانات التقدم تالفة (رقم العالم غير صحيح).' };
  }

  return { ok: true, progress: sanitizeProgress(payload) };
}
