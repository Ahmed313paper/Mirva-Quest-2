import { BossKind, CloakId, DifficultyId, SaveProgress } from '../types/game';
import { computeTotalStars } from '../utils/storage';

export interface CloakDef {
  id: CloakId;
  nameAr: string;
  descAr: string;
  unlockHintAr: string;
  accentHex: string;
  secondaryHex: string;
  trailColors: string[];
  prismatic?: boolean;
}

export const CLOAKS: CloakDef[] = [
  {
    id: 'emerald',
    nameAr: 'وشاح دوت الفضي',
    descAr: 'الوشاح الأبيض والفضي النقي — مظهر دوت الأصلي.',
    unlockHintAr: 'متاح منذ البداية',
    accentHex: '#CBD5E1',
    secondaryHex: '#F4F4F5',
    trailColors: ['#FFFFFF', '#E4E4E7', '#CBD5E1'],
  },
  {
    id: 'crimson',
    nameAr: 'وشاح القلعة القرمزي',
    descAr: 'منسوج من رايات القلعة القرمزية ووهج الحماية.',
    unlockHintAr: 'أكمل العالم الثاني (قلعة الصفحات)',
    accentHex: '#E60026',
    secondaryHex: '#FFE4E6',
    trailColors: ['#E60026', '#FFFFFF', '#FDA4AF'],
  },
  {
    id: 'ink_blue',
    nameAr: 'وشاح الحبر الأزرق',
    descAr: 'حبر كهربائي متلألئ من أعماق بحر ميرو.',
    unlockHintAr: 'أكمل العالم الثالث (بحر الحبر)',
    accentHex: '#2563EB',
    secondaryHex: '#DBEAFE',
    trailColors: ['#2563EB', '#60A5FA', '#FFFFFF'],
  },
  {
    id: 'purple_particle',
    nameAr: 'وشاح البارتكل الأرجواني',
    descAr: 'نسيج النواة المطهّرة يتوهج بشرارات بنفسجية.',
    unlockHintAr: 'اهزم الملك نيل في المرحلة 32',
    accentHex: '#A855F7',
    secondaryHex: '#F3E8FF',
    trailColors: ['#A855F7', '#C084FC', '#FFFFFF'],
  },
  {
    id: 'solar_prism',
    nameAr: 'أثر الطيف الذهبي',
    descAr: 'توهج منشوري ذهبي بألوان الطيف الكامل.',
    unlockHintAr: 'أكمل عالماً على الصعب أو اجمع 60+ نجمة',
    accentHex: '#FFB800',
    secondaryHex: '#FEF3C7',
    trailColors: ['#FFB800', '#FFD447', '#00B87C', '#2563EB', '#A855F7', '#FFFFFF'],
    prismatic: true,
  },
];

export function getCloakDef(id?: CloakId): CloakDef {
  return CLOAKS.find((c) => c.id === id) ?? CLOAKS[0];
}

export function isCloakUnlocked(progress: SaveProgress, id: CloakId): boolean {
  if (id === 'emerald') return true;
  if (id === 'crimson') return Boolean(progress.clearedStages['2-8']);
  if (id === 'ink_blue') return Boolean(progress.clearedStages['3-8']);
  if (id === 'purple_particle') {
    return Boolean(progress.purpleScarfUnlocked || progress.clearedStages['4-8']);
  }
  if (id === 'solar_prism') {
    const anyWorldHardCleared =
      Boolean(progress.hardCleared['1-8']) ||
      Boolean(progress.hardCleared['2-8']) ||
      Boolean(progress.hardCleared['3-8']) ||
      Boolean(progress.hardCleared['4-8']);
    return anyWorldHardCleared || computeTotalStars(progress) >= 60;
  }
  return false;
}

export function getStageParTime(worldId: number, stageNumber: number): number {
  if (stageNumber === 8) {
    return worldId === 4 ? 115 : 85;
  }
  if (stageNumber === 4) {
    return 68 + worldId * 6;
  }
  return 44 + worldId * 5 + stageNumber * 3;
}

export function evaluateStageMedals(
  worldId: number,
  stageNumber: number,
  elapsedTime: number,
  damageTaken: number
): { noDamage: boolean; speedrun: boolean; parTime: number } {
  const parTime = getStageParTime(worldId, stageNumber);
  return {
    noDamage: damageTaken === 0,
    speedrun: elapsedTime <= parTime,
    parTime,
  };
}

export interface BossIntroMeta {
  kind: BossKind;
  nameAr: string;
  epithetAr: string;
  accentHex: string;
  notches: number[];
}

export const BOSS_INTRO_META: Record<BossKind, BossIntroMeta> = {
  thorned_charger: {
    kind: 'thorned_charger',
    nameAr: 'المُدرّع الشائك',
    epithetAr: 'كاسر الجدران — زعيم منتصف الوادي',
    accentHex: '#00B87C',
    notches: [0.5],
  },
  cube_warden: {
    kind: 'cube_warden',
    nameAr: 'حارس المكعبات',
    epithetAr: 'حامي البوابة الفاسدة',
    accentHex: '#FF1E42',
    notches: [0.5],
  },
  crimson_shears: {
    kind: 'crimson_shears',
    nameAr: 'مقصّ الرقابة',
    epithetAr: 'قاضية الجسور الورقية',
    accentHex: '#E60026',
    notches: [0.5],
  },
  crimson_stamp: {
    kind: 'crimson_stamp',
    nameAr: 'آلة الختم القرمزية',
    epithetAr: 'قاضية المخطوطات',
    accentHex: '#E60026',
    notches: [0.5],
  },
  ink_stalker: {
    kind: 'ink_stalker',
    nameAr: 'بندول الأعماق',
    epithetAr: 'مفترس الموج الكهربائي',
    accentHex: '#2563EB',
    notches: [0.5],
  },
  ink_monolith: {
    kind: 'ink_monolith',
    nameAr: 'مكعب الحبر الفاسد',
    epithetAr: 'سيد الأعماق',
    accentHex: '#2563EB',
    notches: [0.5],
  },
  null_sentinel: {
    kind: 'null_sentinel',
    nameAr: 'ظلّ نيل ERR-01',
    epithetAr: 'حارس الطيف المكسور',
    accentHex: '#A855F7',
    notches: [0.5],
  },
  king_null: {
    kind: 'king_null',
    nameAr: 'الملك نيل',
    epithetAr: 'سيّد العدم 404',
    accentHex: '#FF1E42',
    notches: [0.6, 0.3],
  },
};

export function getBossIntroMeta(kind?: BossKind): BossIntroMeta {
  return BOSS_INTRO_META[kind ?? 'cube_warden'];
}

export type BestiaryEntryId =
  | 'glitch_cube'
  | 'armored_guard'
  | 'spike_block'
  | BossKind;

export interface BestiaryEntryDef {
  id: BestiaryEntryId;
  category: 'enemy' | 'miniboss' | 'boss';
  worldId: number;
  nameAr: string;
  epithetAr: string;
  tipAr: string;
  accentHex: string;
}

export const BESTIARY_ENTRIES: BestiaryEntryDef[] = [
  {
    id: 'glitch_cube',
    category: 'enemy',
    worldId: 1,
    nameAr: 'مكعب الخلل',
    epithetAr: 'طليعة العدم الصامت',
    tipAr: 'اقفز فوق رأسه مباشرة لتحطيمه أو صدّه بدرع ميف.',
    accentHex: '#FF1E42',
  },
  {
    id: 'armored_guard',
    category: 'enemy',
    worldId: 1,
    nameAr: 'الحارس المدرّع',
    epithetAr: 'درع الحجر المتشقق',
    tipAr: 'يحتاج إلى قفزتين فوق رأسه أو صدمة ميرو لشلّ حركته.',
    accentHex: '#71717A',
  },
  {
    id: 'spike_block',
    category: 'enemy',
    worldId: 2,
    nameAr: 'كتلة الأشواك',
    epithetAr: 'حاجز النصل المتحرك',
    tipAr: 'لا يمكن القفز فوق أشواكه! تجاوزه بالتحليق أو صدمة ميرو.',
    accentHex: '#E60026',
  },
  {
    id: 'thorned_charger',
    category: 'miniboss',
    worldId: 1,
    nameAr: 'المُدرّع الشائك',
    epithetAr: 'زعيم منتصف الوادي (1-4)',
    tipAr: 'تصدّى لاندفاعه بدرع ميف أو دعه يرتطم بالجدار لينكشف قلبه.',
    accentHex: '#00B87C',
  },
  {
    id: 'cube_warden',
    category: 'boss',
    worldId: 1,
    nameAr: 'حارس المكعبات',
    epithetAr: 'حامي البوابة الفاسدة (1-8)',
    tipAr: 'اقفز فوق موجته الصادمة واضرب نواته الخضراء عند دواره.',
    accentHex: '#00B87C',
  },
  {
    id: 'crimson_shears',
    category: 'miniboss',
    worldId: 2,
    nameAr: 'مقصّ الرقابة',
    epithetAr: 'قاضية الجسور الورقية (2-4)',
    tipAr: 'يغرس نصليه في الأرض بعد الانقضاض؛ اغتنم لحظة تعثره.',
    accentHex: '#E60026',
  },
  {
    id: 'crimson_stamp',
    category: 'boss',
    worldId: 2,
    nameAr: 'آلة الختم القرمزية',
    epithetAr: 'قاضية المخطوطات (2-8)',
    tipAr: 'حلّق بجناح رفيف لتفادي شعاع الليزر وارتداد الختم.',
    accentHex: '#E60026',
  },
  {
    id: 'ink_stalker',
    category: 'miniboss',
    worldId: 3,
    nameAr: 'بندول الأعماق',
    epithetAr: 'مفترس الموج الكهربائي (3-4)',
    tipAr: 'استخدم صدمة ميرو فور خروجه من الحبر لتقلب درعه.',
    accentHex: '#2563EB',
  },
  {
    id: 'ink_monolith',
    category: 'boss',
    worldId: 3,
    nameAr: 'مكعب الحبر الفاسد',
    epithetAr: 'سيد الأعماق (3-8)',
    tipAr: 'اكسر درعه الأزرق بصدمة ميرو ثم اقفز فوق نواته المضيئة.',
    accentHex: '#2563EB',
  },
  {
    id: 'null_sentinel',
    category: 'miniboss',
    worldId: 4,
    nameAr: 'ظلّ نيل ERR-01',
    epithetAr: 'حارس الطيف المكسور (4-4)',
    tipAr: 'بدّل بين درع ميف لصدّ اندفاعه وتحليق رفيف أو صدمة ميرو.',
    accentHex: '#A855F7',
  },
  {
    id: 'king_null',
    category: 'boss',
    worldId: 4,
    nameAr: 'الملك نيل — 404',
    epithetAr: 'سيّد العدم (4-8)',
    tipAr: 'عند انخفاض صحته يوقظ دوت «تطهير البارتكل» لعكس كرات الدم وبناء الأرضية.',
    accentHex: '#FF1E42',
  },
];

export interface BossRushEntry {
  index: number;
  bossKind: BossKind;
  worldId: number;
  nameAr: string;
  epithetAr: string;
  hpByDifficulty: Record<DifficultyId, number>;
}

export const BOSS_RUSH_GAUNTLET: BossRushEntry[] = [
  {
    index: 1,
    bossKind: 'thorned_charger',
    worldId: 1,
    nameAr: 'المُدرّع الشائك',
    epithetAr: 'كاسر الجدران',
    hpByDifficulty: { easy: 2, normal: 3, hard: 4 },
  },
  {
    index: 2,
    bossKind: 'cube_warden',
    worldId: 1,
    nameAr: 'حارس المكعبات',
    epithetAr: 'حامي البوابة الفاسدة',
    hpByDifficulty: { easy: 4, normal: 5, hard: 6 },
  },
  {
    index: 3,
    bossKind: 'crimson_shears',
    worldId: 2,
    nameAr: 'مقصّ الرقابة',
    epithetAr: 'قاضية الجسور الورقية',
    hpByDifficulty: { easy: 2, normal: 3, hard: 4 },
  },
  {
    index: 4,
    bossKind: 'crimson_stamp',
    worldId: 2,
    nameAr: 'آلة الختم القرمزية',
    epithetAr: 'قاضية المخطوطات',
    hpByDifficulty: { easy: 4, normal: 5, hard: 6 },
  },
  {
    index: 5,
    bossKind: 'ink_stalker',
    worldId: 3,
    nameAr: 'بندول الأعماق',
    epithetAr: 'مفترس الموج الكهربائي',
    hpByDifficulty: { easy: 2, normal: 3, hard: 4 },
  },
  {
    index: 6,
    bossKind: 'ink_monolith',
    worldId: 3,
    nameAr: 'مكعب الحبر الفاسد',
    epithetAr: 'سيد الأعماق',
    hpByDifficulty: { easy: 5, normal: 6, hard: 7 },
  },
  {
    index: 7,
    bossKind: 'null_sentinel',
    worldId: 4,
    nameAr: 'ظلّ نيل ERR-01',
    epithetAr: 'حارس الطيف المكسور',
    hpByDifficulty: { easy: 3, normal: 4, hard: 5 },
  },
  {
    index: 8,
    bossKind: 'king_null',
    worldId: 4,
    nameAr: 'الملك نيل — 404',
    epithetAr: 'سيّد العدم',
    hpByDifficulty: { easy: 8, normal: 10, hard: 12 },
  },
];

export function formatSpeedrunTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.floor((safe * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
}
