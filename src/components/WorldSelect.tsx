import React, { useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, Crown, Lock, Shield, Star, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { WORLDS_META } from '../levels/registry';
import { SaveProgress } from '../types/game';
import { computeTotalStars, hasHardFinalCrown, isStageUnlocked, stageKey } from '../utils/storage';

interface WorldSelectProps {
  progress: SaveProgress;
  onBack: () => void;
  onSelectStage: (worldId: number, stageNumber: number) => void;
  onOpenCodex: () => void;
  onStartBossRush: () => void;
}

export const WorldSelect: React.FC<WorldSelectProps> = ({
  progress,
  onBack,
  onSelectStage,
  onOpenCodex,
  onStartBossRush,
}) => {
  const [selectedWorldId, setSelectedWorldId] = useState<number>(() =>
    Math.min(4, Math.max(1, progress.unlockedWorld))
  );
  const activeWorld = WORLDS_META.find((w) => w.id === selectedWorldId) ?? WORLDS_META[0];
  const worldLocked = activeWorld.id > progress.unlockedWorld;
  const totalStars = computeTotalStars(progress);
  const hardFinalCrown = hasHardFinalCrown(progress);

  useEffect(() => {
    soundEngine.playMenuMusic();
  }, []);

  return (
    <div
      className="flex h-full w-full flex-col justify-between bg-[#09090B] px-6 py-4"
      data-testid="world-select"
    >
      {/* Top Bar: Exit Arrow + Screen Title + Codex / Boss Rush / Stars */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="العودة إلى القائمة الرئيسية"
            className="flex cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-zinc-900 px-3.5 py-2 text-sm font-bold text-white hover:bg-zinc-800"
          >
            <ArrowRight className="h-4 w-4 text-[#00B87C]" />
            <span>رجوع</span>
          </button>

          <button
            type="button"
            onClick={onOpenCodex}
            className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#00B87C]/35 bg-[#00B87C]/10 px-3.5 py-2 text-xs font-black text-[#00B87C] hover:bg-[#00B87C]/20 sm:text-sm"
          >
            <BookOpen className="h-4 w-4" />
            <span>موسوعة ميرفا</span>
          </button>

          {progress.bossRushUnlocked && (
            <button
              type="button"
              onClick={onStartBossRush}
              className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FFB800]/55 bg-gradient-to-l from-[#A855F7]/25 to-[#FFB800]/20 px-3.5 py-2 text-xs font-black text-[#FFB800] shadow-md hover:opacity-95 sm:text-sm"
            >
              <Crown className="h-4 w-4" />
              <span>ساحة الزعماء</span>
            </button>
          )}
        </div>

        <h1 className="hidden text-lg font-black text-white lg:block">اختيار العالم والمرحلة</h1>

        <div className="flex items-center gap-3">
          {hardFinalCrown && (
            <span
              className="flex items-center gap-1 rounded-xl border border-[#FFB800]/40 bg-[#FFB800]/15 px-2.5 py-1 text-xs font-black text-[#FFB800]"
              title="تاج الإتقان الذهبي"
            >
              <Crown className="h-3.5 w-3.5" />
              <span>التاج الذهبي</span>
            </span>
          )}
          <div
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-zinc-900 px-3 py-1.5 text-xs font-black text-white"
            aria-label={`مجموع النجوم ${totalStars} من 96`}
          >
            <Star className="h-4 w-4 fill-[#FFB800] text-[#FFB800]" />
            <span className="font-mono-num" dir="ltr">{totalStars} / 96</span>
          </div>
          <div className="hidden text-xs font-bold text-zinc-400 sm:block">
            الصعوبة: <span className="text-white">{progress.difficulty === 'easy' ? 'سهل' : progress.difficulty === 'hard' ? 'صعب' : 'متوسط'}</span>
          </div>
        </div>
      </div>

      {/* Horizontal 4-Worlds Selector */}
      <div className="mt-3 grid grid-cols-4 gap-3">
        {WORLDS_META.map((world) => {
          const isLocked = world.id > progress.unlockedWorld;
          const isSelected = world.id === activeWorld.id;
          return (
            <button
              key={world.id}
              type="button"
              onClick={() => setSelectedWorldId(world.id)}
              style={{
                borderColor: isSelected ? world.accentHex : 'rgba(255,255,255,0.1)',
              }}
              className={`flex cursor-pointer flex-col items-start rounded-2xl border-2 px-3.5 py-2.5 text-right transition-colors ${
                isSelected ? 'bg-zinc-900' : 'bg-zinc-950 hover:bg-zinc-900/70'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-black" style={{ color: world.accentHex }}>
                  العالم {world.id}
                </span>
                {isLocked && <Lock className="h-3.5 w-3.5 text-zinc-500" />}
              </div>
              <span className="mt-0.5 text-sm font-black text-white">{world.nameAr}</span>
              <span className="text-[11px] text-zinc-400">{world.subtitleAr}</span>
            </button>
          );
        })}
      </div>

      {/* Active World Stages Grid (2x4) */}
      <div className="mt-3 flex flex-1 flex-col justify-between rounded-3xl border border-white/10 bg-[#121216] p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-black text-white">{activeWorld.nameAr}</h2>
            <p className="text-xs text-zinc-400">
              الروح المرافقة: <span style={{ color: activeWorld.accentHex }}>{activeWorld.companionNameAr}</span> — {activeWorld.companionSkillAr}
            </p>
          </div>
          {!activeWorld.implemented && (
            <span className="rounded-lg bg-zinc-800 px-3 py-1 text-xs font-bold text-zinc-300">
              يُفتح بعد إكمال العالم السابق
            </span>
          )}
        </div>

        <div className="my-auto grid grid-cols-4 gap-4 py-2">
          {Array.from({ length: activeWorld.stagesCount }, (_, idx) => {
            const stageNum = idx + 1;
            const key = stageKey(activeWorld.id, stageNum);
            const unlocked = activeWorld.implemented && !worldLocked && isStageUnlocked(progress, activeWorld.id, stageNum);
            const cleared = Boolean(progress.clearedStages[key]);
            const stars = progress.stageStars[key] ?? 0;
            const hardBadge = Boolean(progress.hardCleared[key]);
            const noDmgMedal = Boolean(progress.noDamageMedals?.[key]);
            const speedMedal = Boolean(progress.speedMedals?.[key]);
            const isBoss = stageNum === 8;

            return (
              <button
                key={stageNum}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && onSelectStage(activeWorld.id, stageNum)}
                className={`relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border py-5 ${
                  unlocked
                    ? cleared
                      ? 'cursor-pointer border-[#00B87C]/50 bg-[#00B87C]/10 transition-colors hover:bg-[#00B87C]/20'
                      : 'cursor-pointer border-white/20 bg-zinc-900 transition-colors hover:border-white/40 hover:bg-zinc-800'
                    : 'cursor-not-allowed border-white/5 bg-zinc-950/80 text-zinc-500'
                }`}
              >
                {/* Mastery Badges (Top-Left: Hard / No-Damage / Speedrun) */}
                {(hardBadge || noDmgMedal || speedMedal) && (
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    {noDmgMedal && (
                      <span title="وسام بلا ضرر" aria-label="وسام بلا ضرر" className="text-[#00B87C]">
                        <Shield className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {speedMedal && (
                      <span title="وسام السرعة" aria-label="وسام السرعة" className="text-[#60A5FA]">
                        <Zap className="h-3.5 w-3.5" />
                      </span>
                    )}
                    {hardBadge && (
                      <span title="إتقان المستوى الصعب" aria-label="إتقان المستوى الصعب" className="text-[#FFB800]">
                        <Award className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {!unlocked ? (
                    <Lock className="h-4 w-4 text-zinc-600" />
                  ) : isBoss ? (
                    <Crown className="h-5 w-5 text-[#FF1E42]" />
                  ) : null}
                  <span className={`font-mono-num text-2xl font-black ${unlocked ? 'text-white' : 'text-zinc-500'}`}>
                    {stageNum}
                  </span>
                </div>

                <span className={`mt-1 text-xs font-bold ${unlocked ? 'text-zinc-300' : 'text-zinc-600'}`}>
                  {isBoss ? 'الزعيم' : `مرحلة ${stageNum}`}
                </span>

                {/* 3 MIVRA Pixel Stars */}
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-3.5 w-3.5 ${
                        s <= stars ? 'fill-[#FFB800] text-[#FFB800]' : unlocked ? 'text-zinc-700' : 'text-zinc-800'
                      }`}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
