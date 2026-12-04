import { StageDef } from '../types/game';

export const WORLD4_STAGES: StageDef[] = [
  // STAGE 4-1: Rotating Solar Gears + Rhythmic Phase Platforms + Quick Companion Switcher
  {
    worldId: 4,
    stageNumber: 1,
    titleAr: 'بوابة برج الطيف',
    subtitleAr: 'بدّل بين الأرواح الثلاث وامتطِ التروس الذهبية الدوارة',
    width: 2750,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 2610, y: 440 },
    companion: 'miv',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 500, h: 160, kind: 'ground' },
      { id: 'gr1', x: 560, y: 390, w: 120, h: 120, kind: 'gear', gearRadius: 60, gearSpeed: 1.2 },
      { id: 'ph1', x: 760, y: 410, w: 150, h: 24, kind: 'phase', phasePeriod: 3.4, phaseOffset: 0 },
      { id: 'ph2', x: 980, y: 370, w: 150, h: 24, kind: 'phase', phasePeriod: 3.4, phaseOffset: 1.7 },
      { id: 'g2', x: 1220, y: 460, w: 660, h: 180, kind: 'ground' },
      { id: 'crk41', x: 1640, y: 330, w: 46, h: 130, kind: 'cracked' },
      { id: 'rf41', x: 1620, y: 290, w: 100, h: 40, kind: 'ruin' },
      { id: 'gr2', x: 1970, y: 380, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: -1.35 },
      { id: 'g3', x: 2190, y: 440, w: 560, h: 200, kind: 'ground' },
    ],
    crates: [],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'sp41_1', x: 1790, y: 452, w: 46, power: 820 },
    ],
    spikes: [
      { id: 'sk41_1', x: 1410, y: 442, w: 52, h: 18, kind: 'spikes' },
    ],
    skyRifts: [
      { id: 'sr41_1', x: 1320, y: 90, period: 3.6, phaseOffset: 0.5, width: 46 },
    ],
    pixels: [
      { id: 's41_star1', x: 620, y: 330, kind: 'star' },
      { id: 's41_star2', x: 1730, y: 410, kind: 'star' },
      { id: 's41_p1', x: 1055, y: 325, kind: 'shard' },
      { id: 's41_star3', x: 2035, y: 300, kind: 'star' },
    ],
    enemies: [
      { id: 'e41_1', type: 'glitch_cube', x: 1260, y: 424, patrolMinX: 1230, patrolMaxX: 1390, speed: 105 },
      { id: 'e41_2', type: 'armored_guard', x: 2300, y: 396, patrolMinX: 2230, patrolMaxX: 2520, speed: 88 },
    ],
    checkpoints: [
      { id: 'cp41_1', x: 1250, y: 460 },
      { id: 'cp41_e', x: 2230, y: 440, easyOnly: true },
    ],
    hints: [
      { x: 420, y: 390, textAr: 'استخدم زر تبديل الروح (Q) لاختيار مِيف أو رَفيف أو مِيرو في أي لحظة!' },
      { x: 1580, y: 390, textAr: 'بدّل إلى مِيرو لتحطيم الجدار المتصدّع أو إلى رَفيف للطيران!' },
    ],
    loreStones: [{ id: 'ls4_1', loreId: 'w4_l1', x: 320, y: 480 }],
  },

  // STAGE 4-2: Sky Rifts + Collapsing Paper Bridges + Rotating Gears
  {
    worldId: 4,
    stageNumber: 2,
    titleAr: 'شروخ السماء الذهبية',
    subtitleAr: 'تفادَ صواعق الشروخ الفاسدة واعبر التروس والورق المنهار',
    width: 2850,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 2710, y: 440 },
    companion: 'rafif',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 500, h: 160, kind: 'ground' },
      { id: 'col42_1', x: 580, y: 445, w: 130, h: 22, kind: 'collapse' },
      { id: 'gr42_1', x: 790, y: 375, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: 1.45 },
      { id: 'g2', x: 1010, y: 460, w: 700, h: 180, kind: 'ground' },
      { id: 'hi42', x: 1240, y: 280, w: 220, h: 24, kind: 'ruin' },
      { id: 'ph42_1', x: 1800, y: 420, w: 150, h: 24, kind: 'phase', phasePeriod: 3.0, phaseOffset: 0 },
      { id: 'col42_2', x: 2040, y: 390, w: 130, h: 22, kind: 'collapse' },
      { id: 'g3', x: 2260, y: 440, w: 590, h: 200, kind: 'ground' },
      { id: 'sw4_2', x: 2560, y: 320, w: 32, h: 120, kind: 'secret_wall' },
      { id: 'sw4_2r', x: 2550, y: 288, w: 120, h: 32, kind: 'ruin' },
    ],
    crates: [],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'sp42_1', x: 1140, y: 452, w: 46, power: 820 },
    ],
    spikes: [
      { id: 'sb42_1', x: 1510, y: 416, w: 44, h: 44, kind: 'spike_block' },
    ],
    skyRifts: [
      { id: 'sr42_1', x: 645, y: 70, period: 3.2, phaseOffset: 0.3, width: 44 },
      { id: 'sr42_2', x: 1360, y: 70, period: 3.2, phaseOffset: 1.6, width: 44 },
      { id: 'sr42_3', x: 2105, y: 70, period: 3.1, phaseOffset: 0.9, width: 44 },
    ],
    pixels: [
      { id: 's42_star1', x: 855, y: 295, kind: 'star' },
      { id: 's42_star2', x: 1350, y: 235, kind: 'star' },
      { id: 's42_p1', x: 1875, y: 370, kind: 'shard' },
      { id: 's42_star3', x: 2105, y: 335, kind: 'star' },
      { id: 's42_sec1', x: 2625, y: 400, kind: 'hidden' },
    ],
    enemies: [
      { id: 'e42_1', type: 'armored_guard', x: 1220, y: 416, patrolMinX: 1190, patrolMaxX: 1470, speed: 88 },
      { id: 'e42_2', type: 'glitch_cube', x: 2380, y: 404, patrolMinX: 2300, patrolMaxX: 2600, speed: 115 },
    ],
    checkpoints: [
      { id: 'cp42_1', x: 1050, y: 460 },
      { id: 'cp42_e', x: 2290, y: 440, easyOnly: true },
    ],
  },

  // STAGE 4-3: Triad Switch Puzzle (Miv Shield + Rafif Flight + Mero Smash)
  {
    worldId: 4,
    stageNumber: 3,
    titleAr: 'اختبار الأرواح الثلاث',
    subtitleAr: 'استخدم قدرات الأرواح الثلاثة معاً لفتح طريق القمة',
    width: 2950,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 2810, y: 440 },
    companion: 'miv',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 680, h: 160, kind: 'ground' },
      { id: 'ceil43', x: 380, y: 240, w: 260, h: 26, kind: 'stone' },
      { id: 'bu43_1', x: 770, y: 455, w: 160, h: 28, kind: 'buoyant' },
      { id: 'g2', x: 1020, y: 460, w: 660, h: 180, kind: 'ground' },
      { id: 'crk43', x: 1380, y: 330, w: 46, h: 130, kind: 'cracked' },
      { id: 'rf43', x: 1360, y: 290, w: 96, h: 40, kind: 'ruin' },
      { id: 'gate43', x: 1600, y: 310, w: 28, h: 150, kind: 'gate', gateId: 'g_43' },
      { id: 'rf43b', x: 1560, y: 270, w: 110, h: 40, kind: 'ruin' },
      { id: 'gr43_1', x: 1840, y: 360, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: 1.4 },
      { id: 'g3', x: 2150, y: 440, w: 800, h: 200, kind: 'ground' },
    ],
    crates: [
      { id: 'c43_1', x: 1160, y: 412, size: 46, material: 'stone' },
    ],
    plates: [
      { id: 'pl43_1', x: 1490, y: 450, w: 66, targetGateId: 'g_43' },
    ],
    seesaws: [],
    springs: [
      { id: 'sp43_1', x: 2220, y: 432, w: 46, power: 830 },
    ],
    spikes: [
      { id: 'sk43_1', x: 250, y: 462, w: 60, h: 18, kind: 'spikes' },
    ],
    lasers: [
      { id: 'ls43_1', x: 510, y: 266, dir: 'down', maxLength: 214, period: 3.0, onDuration: 2.0, phaseOffset: 0 },
    ],
    skyRifts: [
      { id: 'sr43_1', x: 2450, y: 70, period: 3.1, phaseOffset: 0.4, width: 46 },
    ],
    pixels: [
      { id: 's43_hid1', x: 580, y: 415, kind: 'hidden' },
      { id: 's43_star1', x: 850, y: 400, kind: 'star' },
      { id: 's43_star2', x: 1620, y: 225, kind: 'star' },
      { id: 's43_star3', x: 1905, y: 275, kind: 'star' },
    ],
    enemies: [
      { id: 'e43_1', type: 'armored_guard', x: 1210, y: 416, patrolMinX: 1120, patrolMaxX: 1350, speed: 86 },
      { id: 'e43_2', type: 'glitch_cube', x: 2360, y: 404, patrolMinX: 2280, patrolMaxX: 2640, speed: 120 },
    ],
    checkpoints: [
      { id: 'cp43_1', x: 1050, y: 460 },
      { id: 'cp43_2', x: 2190, y: 440 },
    ],
    loreStones: [{ id: 'ls4_2', loreId: 'w4_l2', x: 1100, y: 460 }],
  },

  // STAGE 4-4: Rhythmic Phase Ascent + Mini-Boss 4: «ظلّ نيل ERR-01» (Null Sentinel)
  {
    worldId: 4,
    stageNumber: 4,
    titleAr: 'نبض الطيف وظلّ نيل',
    subtitleAr: 'اعبر المنصّات المتلاشية ثم اهزم ظلّ نيل ERR-01 بتبديل الأرواح',
    width: 3350,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 3220, y: 440 },
    companion: 'miv',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 460, h: 160, kind: 'ground' },
      { id: 'ph44_1', x: 540, y: 435, w: 140, h: 24, kind: 'phase', phasePeriod: 3.2, phaseOffset: 0 },
      { id: 'ph44_2', x: 760, y: 385, w: 140, h: 24, kind: 'phase', phasePeriod: 3.2, phaseOffset: 1.6 },
      { id: 'ph44_3', x: 980, y: 335, w: 140, h: 24, kind: 'phase', phasePeriod: 3.2, phaseOffset: 0 },
      { id: 'g2', x: 1210, y: 460, w: 640, h: 180, kind: 'ground' },
      { id: 'gr44_1', x: 1940, y: 370, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: -1.5 },
      { id: 'ph44_4', x: 2150, y: 390, w: 140, h: 24, kind: 'phase', phasePeriod: 3.0, phaseOffset: 1.0 },
      { id: 'g3', x: 2370, y: 440, w: 980, h: 200, kind: 'ground' },
    ],
    crates: [],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'sp44_1', x: 1750, y: 452, w: 46, power: 820 },
    ],
    spikes: [
      { id: 'sk44_1', x: 1490, y: 442, w: 50, h: 18, kind: 'spikes' },
    ],
    pendulums: [
      { id: 'pd44_1', pivotX: 1410, pivotY: 200, length: 185, maxAngle: 0.65, speed: 2.3, bobRadius: 20 },
    ],
    skyRifts: [
      { id: 'sr44_1', x: 830, y: 70, period: 3.2, phaseOffset: 0.5, width: 44 },
    ],
    pixels: [
      { id: 's44_star1', x: 1050, y: 285, kind: 'star' },
      { id: 's44_star2', x: 1620, y: 410, kind: 'star' },
      { id: 's44_p1', x: 2005, y: 290, kind: 'shard' },
      { id: 's44_star3', x: 2220, y: 340, kind: 'star' },
    ],
    enemies: [
      { id: 'e44_1', type: 'armored_guard', x: 1270, y: 416, patrolMinX: 1230, patrolMaxX: 1460, speed: 92 },
    ],
    checkpoints: [
      { id: 'cp44_1', x: 1240, y: 460 },
      { id: 'cp44_2', x: 2410, y: 440 },
    ],
    boss: {
      id: 'null_sentinel',
      bossKind: 'null_sentinel',
      isMiniBoss: true,
      nameAr: 'ظلّ نيل ERR-01',
      x: 2920,
      y: 374,
      arenaMinX: 2470,
      arenaMaxX: 3090,
      floorY: 440,
    },
    hints: [
      { x: 2510, y: 375, textAr: 'استخدم درع مِيف لصدّ اندفاع الظل، ومِيرو أو رَفيف لتفادي انقضاضه!' },
    ],
  },

  // STAGE 4-5: High Gear Works + Laser Crates + Seesaw
  {
    worldId: 4,
    stageNumber: 5,
    titleAr: 'آليات السماء المكسورة',
    subtitleAr: 'توازَن بين الأرجوحات والتروس وحواجز الليزر',
    width: 3000,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 2860, y: 440 },
    companion: 'rafif',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 500, h: 160, kind: 'ground' },
      { id: 'g2', x: 960, y: 460, w: 720, h: 180, kind: 'ground' },
      { id: 'ceil45', x: 1220, y: 230, w: 300, h: 26, kind: 'stone' },
      { id: 'gr45_1', x: 1780, y: 365, w: 125, h: 125, kind: 'gear', gearRadius: 62, gearSpeed: 1.5 },
      { id: 'col45_1', x: 1990, y: 380, w: 130, h: 22, kind: 'collapse' },
      { id: 'gr45_2', x: 2200, y: 365, w: 125, h: 125, kind: 'gear', gearRadius: 62, gearSpeed: -1.5 },
      { id: 'g3', x: 2420, y: 440, w: 580, h: 200, kind: 'ground' },
    ],
    crates: [
      { id: 'c45_1', x: 1120, y: 412, size: 48, material: 'stone' },
    ],
    plates: [],
    seesaws: [
      { id: 'ss45_1', pivotX: 730, pivotY: 455, length: 320, maxAngle: 0.32 },
    ],
    springs: [
      { id: 'sp45_1', x: 1610, y: 452, w: 46, power: 820 },
    ],
    spikes: [
      { id: 'sb45_1', x: 2600, y: 396, w: 44, h: 44, kind: 'spike_block' },
    ],
    lasers: [
      { id: 'ls45_1', x: 1370, y: 256, dir: 'down', maxLength: 204, period: 2.8, onDuration: 1.7, phaseOffset: 0 },
    ],
    skyRifts: [
      { id: 'sr45_1', x: 2055, y: 70, period: 3.0, phaseOffset: 0.6, width: 46 },
    ],
    pixels: [
      { id: 's45_star1', x: 730, y: 370, kind: 'star' },
      { id: 's45_star2', x: 1370, y: 185, kind: 'star' },
      { id: 's45_p1', x: 1842, y: 285, kind: 'shard' },
      { id: 's45_star3', x: 2262, y: 285, kind: 'star' },
    ],
    enemies: [
      { id: 'e45_1', type: 'armored_guard', x: 1450, y: 416, patrolMinX: 1390, patrolMaxX: 1580, speed: 90 },
      { id: 'e45_2', type: 'glitch_cube', x: 2470, y: 404, patrolMinX: 2440, patrolMaxX: 2580, speed: 120 },
    ],
    checkpoints: [
      { id: 'cp45_1', x: 1000, y: 460 },
      { id: 'cp45_2', x: 2450, y: 440 },
    ],
    loreStones: [{ id: 'ls4_3', loreId: 'w4_l3', x: 1050, y: 460 }],
  },

  // STAGE 4-6: Spire Vertical Ascent combining Buoyant + Cracked + Gears
  {
    worldId: 4,
    stageNumber: 6,
    titleAr: 'صعود برج الطيف',
    subtitleAr: 'ارتقِ نحو قمة الملك نيل عبر تحديات العوالم المدمجة',
    width: 2450,
    height: 780,
    spawn: { x: 90, y: 600 },
    portal: { x: 2280, y: 240 },
    companion: 'mero',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 670, w: 580, h: 130, kind: 'ground' },
      { id: 'l46_1', x: 460, y: 530, w: 220, h: 24, kind: 'stone' },
      { id: 'bu46_1', x: 760, y: 470, w: 160, h: 28, kind: 'buoyant' },
      { id: 'l46_2', x: 1000, y: 420, w: 420, h: 26, kind: 'stone' },
      { id: 'crk46', x: 1260, y: 300, w: 46, h: 120, kind: 'cracked' },
      { id: 'gr46_1', x: 1500, y: 330, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: 1.5 },
      { id: 'ph46_1', x: 1730, y: 295, w: 150, h: 24, kind: 'phase', phasePeriod: 3.1, phaseOffset: 0.4 },
      { id: 'l46_3', x: 1960, y: 240, w: 490, h: 540, kind: 'ground' },
      { id: 'sw4_6', x: 2160, y: 120, w: 32, h: 120, kind: 'secret_wall' },
      { id: 'sw4_6r', x: 2150, y: 88, w: 110, h: 32, kind: 'ruin' },
    ],
    crates: [],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'sp46_1', x: 370, y: 662, w: 48, power: 840 },
      { id: 'sp46_2', x: 1350, y: 412, w: 48, power: 810 },
    ],
    spikes: [
      { id: 'sk46_1', x: 1120, y: 402, w: 48, h: 18, kind: 'spikes' },
    ],
    skyRifts: [
      { id: 'sr46_1', x: 840, y: 80, period: 3.1, phaseOffset: 0.2, width: 44 },
      { id: 'sr46_2', x: 1805, y: 60, period: 3.1, phaseOffset: 1.4, width: 44 },
    ],
    pixels: [
      { id: 's46_star1', x: 840, y: 415, kind: 'star' },
      { id: 's46_star2', x: 1340, y: 370, kind: 'star' },
      { id: 's46_p1', x: 1565, y: 250, kind: 'shard' },
      { id: 's46_star3', x: 1805, y: 245, kind: 'star' },
      { id: 's46_sec1', x: 2215, y: 200, kind: 'hidden' },
    ],
    enemies: [
      { id: 'e46_1', type: 'armored_guard', x: 1030, y: 376, patrolMinX: 1010, patrolMaxX: 1110, speed: 84 },
      { id: 'e46_2', type: 'glitch_cube', x: 2040, y: 204, patrolMinX: 1980, patrolMaxX: 2210, speed: 120 },
    ],
    checkpoints: [
      { id: 'cp46_1', x: 1030, y: 420 },
      { id: 'cp46_e', x: 2000, y: 240, easyOnly: true },
    ],
  },

  // STAGE 4-7: Summit Gauntlet directly before King Null's Throne
  {
    worldId: 4,
    stageNumber: 7,
    titleAr: 'عتبة العدم — 404',
    subtitleAr: 'المواجهة النهائية تقترب — وحّد قوى الأرواح لعبور القمة',
    width: 3100,
    height: 640,
    spawn: { x: 80, y: 400 },
    portal: { x: 2960, y: 440 },
    companion: 'miv',
    allowCompanionSwitch: true,
    platforms: [
      { id: 'g1', x: 0, y: 480, w: 460, h: 160, kind: 'ground' },
      { id: 'ph47_1', x: 540, y: 435, w: 140, h: 24, kind: 'phase', phasePeriod: 2.9, phaseOffset: 0 },
      { id: 'col47_1', x: 750, y: 405, w: 130, h: 22, kind: 'collapse' },
      { id: 'gr47_1', x: 960, y: 365, w: 130, h: 130, kind: 'gear', gearRadius: 65, gearSpeed: 1.6 },
      { id: 'g2', x: 1170, y: 460, w: 620, h: 180, kind: 'ground' },
      { id: 'crk47', x: 1580, y: 330, w: 46, h: 130, kind: 'cracked' },
      { id: 'rf47', x: 1560, y: 290, w: 100, h: 40, kind: 'ruin' },
      { id: 'bu47_1', x: 1880, y: 435, w: 160, h: 28, kind: 'buoyant' },
      { id: 'ph47_2', x: 2120, y: 400, w: 140, h: 24, kind: 'phase', phasePeriod: 2.9, phaseOffset: 1.45 },
      { id: 'g3', x: 2350, y: 440, w: 750, h: 200, kind: 'ground' },
    ],
    crates: [
      { id: 'c47_1', x: 1270, y: 412, size: 48, material: 'stone' },
    ],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'sp47_1', x: 1710, y: 452, w: 46, power: 830 },
      { id: 'sp47_2', x: 2440, y: 432, w: 46, power: 820 },
    ],
    spikes: [
      { id: 'sb47_1', x: 2670, y: 396, w: 44, h: 44, kind: 'spike_block' },
    ],
    lasers: [
      { id: 'ls47_1', x: 1440, y: 220, dir: 'down', maxLength: 240, period: 2.6, onDuration: 1.5, phaseOffset: 0 },
    ],
    pendulums: [
      { id: 'pd47_1', pivotX: 2560, pivotY: 195, length: 185, maxAngle: 0.65, speed: 2.4, bobRadius: 22 },
    ],
    skyRifts: [
      { id: 'sr47_1', x: 815, y: 70, period: 3.0, phaseOffset: 0.3, width: 44 },
      { id: 'sr47_2', x: 2190, y: 70, period: 3.0, phaseOffset: 1.5, width: 44 },
    ],
    pixels: [
      { id: 's47_star1', x: 1025, y: 285, kind: 'star' },
      { id: 's47_star2', x: 1650, y: 410, kind: 'star' },
      { id: 's47_p1', x: 1960, y: 380, kind: 'shard' },
      { id: 's47_star3', x: 2560, y: 300, kind: 'star' },
    ],
    enemies: [
      { id: 'e47_1', type: 'armored_guard', x: 1320, y: 416, patrolMinX: 1210, patrolMaxX: 1520, speed: 95 },
      { id: 'e47_2', type: 'glitch_cube', x: 2480, y: 404, patrolMinX: 2380, patrolMaxX: 2640, speed: 125 },
    ],
    checkpoints: [
      { id: 'cp47_1', x: 1200, y: 460 },
      { id: 'cp47_2', x: 2390, y: 440 },
    ],
    loreStones: [{ id: 'ls4_4', loreId: 'w4_l4', x: 1230, y: 460 }],
  },

  // STAGE 4-8 (STAGE 32): GRAND FINAL BOSS — King Null (404) + Mid-Fight Dot Awakening!
  {
    worldId: 4,
    stageNumber: 8,
    titleAr: 'الملك نيل — 404',
    subtitleAr: 'حطم سلاح الدماء واستعد البارتكل الأرجواني لتطهير العالم',
    width: 1280,
    height: 620,
    spawn: { x: 120, y: 420 },
    portal: { x: 1150, y: 490 },
    companion: 'miv',
    allowCompanionSwitch: true,
    isBoss: true,
    platforms: [
      { id: 'arena_l_edge', x: 0, y: 490, w: 300, h: 150, kind: 'ground' },
      { id: 'shatter_1', x: 300, y: 490, w: 220, h: 150, kind: 'shatterable' },
      { id: 'shatter_2', x: 520, y: 490, w: 240, h: 150, kind: 'shatterable' },
      { id: 'shatter_3', x: 760, y: 490, w: 220, h: 150, kind: 'shatterable' },
      { id: 'arena_r_edge', x: 980, y: 490, w: 300, h: 150, kind: 'ground' },
      { id: 'arena_l_ledge', x: 140, y: 345, w: 170, h: 22, kind: 'ruin' },
      { id: 'arena_r_ledge', x: 910, y: 345, w: 170, h: 22, kind: 'ruin' },
    ],
    crates: [
      { id: 'bc4_1', x: 200, y: 298, size: 44, material: 'stone' },
      { id: 'bc4_2', x: 960, y: 298, size: 44, material: 'stone' },
    ],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'bsp4_1', x: 65, y: 482, w: 48, power: 830 },
      { id: 'bsp4_2', x: 1120, y: 482, w: 48, power: 830 },
    ],
    spikes: [],
    pixels: [
      { id: 'b4_star1', x: 225, y: 265, kind: 'star' },
      { id: 'b4_star2', x: 640, y: 245, kind: 'star' },
      { id: 'b4_star3', x: 985, y: 265, kind: 'star' },
    ],
    enemies: [],
    checkpoints: [],
    boss: {
      id: 'king_null',
      bossKind: 'king_null',
      nameAr: 'الملك نيل — 404',
      x: 760,
      y: 260,
      arenaMinX: 140,
      arenaMaxX: 1050,
      floorY: 490,
    },
    hints: [
      { x: 480, y: 290, textAr: 'تفادَ كرات سلاح الدماء ثم اضرب الملك نيل عندما ينقضّ نحو الأرض!' },
    ],
  },
];
