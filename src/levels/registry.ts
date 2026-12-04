import { StageDef, WorldMeta } from '../types/game';
import { WORLD1_STAGES } from './world1';
import { WORLD2_STAGES } from './world2';
import { WORLD3_STAGES } from './world3';
import { WORLD4_STAGES } from './world4';

export const WORLDS_META: WorldMeta[] = [
  {
    id: 1,
    nameAr: 'وادي ميرفا',
    subtitleAr: 'المروج الزمردية وروح مِيف',
    accentHex: '#00B87C',
    companion: 'miv',
    companionNameAr: 'درع مِيف',
    companionSkillAr: 'درع أوراق زمردي 3ث + جذب البكسلات',
    implemented: true,
    stagesCount: 8,
  },
  {
    id: 2,
    nameAr: 'قلعة الصفحات',
    subtitleAr: 'الأبراج القرمزية وروح رَفيف',
    accentHex: '#E60026',
    companion: 'rafif',
    companionNameAr: 'تحليق رَفيف',
    companionSkillAr: 'طيران أوريغامي 3ث وانزلاق فوق الفجوات والليزر',
    implemented: true,
    stagesCount: 8,
  },
  {
    id: 3,
    nameAr: 'بحر الحبر',
    subtitleAr: 'الأعماق الزرقاء وروح مِيرو',
    accentHex: '#2563EB',
    companion: 'mero',
    companionNameAr: 'صدمة مِيرو',
    companionSkillAr: 'قفزة عليا + موجة ارتطام تحطّم الحواجز والأعداء',
    implemented: true,
    stagesCount: 8,
  },
  {
    id: 4,
    nameAr: 'برج الطيف والعدم',
    subtitleAr: 'قمة الشمس والبارتكل الأرجواني',
    accentHex: '#FFB800',
    companion: 'rewrite',
    companionNameAr: 'تطهير البارتكل',
    companionSkillAr: 'تبديل الأرواح الثلاث + تطهير البارتكل وإعادة بناء الأرض',
    implemented: true,
    stagesCount: 8,
  },
];

export function getWorldStages(worldId: number): StageDef[] {
  if (worldId === 1) return WORLD1_STAGES;
  if (worldId === 2) return WORLD2_STAGES;
  if (worldId === 3) return WORLD3_STAGES;
  if (worldId === 4) return WORLD4_STAGES;
  return [];
}

export function getStage(worldId: number, stageNumber: number): StageDef | null {
  const stages = getWorldStages(worldId);
  return stages.find((s) => s.stageNumber === stageNumber) ?? null;
}
