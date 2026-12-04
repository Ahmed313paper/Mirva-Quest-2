import React, { useEffect, useRef, useState } from 'react';
import { Award, BookOpen, Check, Crown, Lock, Shield, Sparkles, Star, X, Zap } from 'lucide-react';
import {
  drawArmoredGuard,
  drawBossCrimsonStamp,
  drawBossCubeWarden,
  drawBossInkMonolith,
  drawBossKingNull,
  drawDot,
  drawGlitchCube,
  drawMiniBossCrimsonShears,
  drawMiniBossInkStalker,
  drawMiniBossNullSentinel,
  drawMiniBossThornedCharger,
  drawSpikeBlock,
} from '../engine/characters';
import {
  BESTIARY_ENTRIES,
  BestiaryEntryDef,
  BestiaryEntryId,
  CLOAKS,
  formatSpeedrunTime,
  getCloakDef,
  isCloakUnlocked,
} from '../engine/cloaks';
import { LORE_FRAGMENTS } from '../levels/loreData';
import { CloakId, SaveProgress } from '../types/game';
import { computeMedalCounts, computeTotalStars } from '../utils/storage';

interface CodexModalProps {
  open: boolean;
  progress: SaveProgress;
  onClose: () => void;
  onSelectCloak: (cloakId: CloakId) => void;
}

type CodexTab = 'bestiary' | 'lore' | 'medals';

function isBestiaryRevealed(progress: SaveProgress, entry: BestiaryEntryDef): boolean {
  if ((progress.defeatedBestiary?.[entry.id] ?? 0) > 0) return true;
  if (entry.category === 'enemy') {
    if (entry.id === 'glitch_cube' || entry.id === 'armored_guard') return true;
    return progress.unlockedWorld >= 2 || Boolean(progress.clearedStages['1-8']);
  }
  const stageKey =
    entry.id === 'thorned_charger'
      ? '1-4'
      : entry.id === 'cube_warden'
        ? '1-8'
        : entry.id === 'crimson_shears'
          ? '2-4'
          : entry.id === 'crimson_stamp'
            ? '2-8'
            : entry.id === 'ink_stalker'
              ? '3-4'
              : entry.id === 'ink_monolith'
                ? '3-8'
                : entry.id === 'null_sentinel'
                  ? '4-4'
                  : '4-8';
  return Boolean(progress.clearedStages[stageKey]);
}

function drawCreaturePreview(
  ctx: CanvasRenderingContext2D,
  id: BestiaryEntryId,
  time: number,
  revealed: boolean
) {
  ctx.clearRect(0, 0, 96, 84);
  ctx.save();
  if (!revealed) {
    ctx.filter = 'brightness(0) contrast(200%)';
    ctx.globalAlpha = 0.72;
  }

  switch (id) {
    case 'glitch_cube':
      drawGlitchCube(ctx, 30, 26, 36, 36, 1, 0, time);
      break;
    case 'armored_guard':
      drawArmoredGuard(ctx, 26, 22, 44, 44, -1, 2, 0);
      break;
    case 'spike_block':
      drawSpikeBlock(ctx, 30, 26, 36, 36);
      break;
    case 'thorned_charger':
      drawMiniBossThornedCharger(ctx, 22, 16, 52, 52, 'idle', -1, 0, time);
      break;
    case 'cube_warden':
      drawBossCubeWarden(ctx, 18, 12, 60, 60, 'idle', 0, time);
      break;
    case 'crimson_shears':
      drawMiniBossCrimsonShears(ctx, 22, 12, 52, 58, 'idle', 0, time);
      break;
    case 'crimson_stamp':
      drawBossCrimsonStamp(ctx, 18, 14, 60, 56, 'idle', 0, time, false, 0, 80);
      break;
    case 'ink_stalker':
      drawMiniBossInkStalker(ctx, 18, 20, 60, 44, 'idle', -1, false, 0, time);
      break;
    case 'ink_monolith':
      drawBossInkMonolith(ctx, 22, 8, 52, 68, 'idle', true, 0, time);
      break;
    case 'null_sentinel':
      drawMiniBossNullSentinel(ctx, 22, 14, 52, 56, 'idle', -1, 0, time);
      break;
    case 'king_null':
      drawBossKingNull(ctx, 18, 12, 60, 60, 'idle', 0, true, time, 0, { x: 48, y: 68 });
      break;
  }
  ctx.restore();
}

const BestiaryCanvas: React.FC<{ entryId: BestiaryEntryId; revealed: boolean }> = ({
  entryId,
  revealed,
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      drawCreaturePreview(ctx, entryId, t, revealed);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [entryId, revealed]);

  return <canvas ref={ref} width={96} height={84} className="h-[84px] w-[96px] shrink-0" />;
};

const CloakPreviewCanvas: React.FC<{ cloakId: CloakId }> = ({ cloakId }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, 180, 132);
      // Soft platform line
      ctx.fillStyle = '#27272A';
      ctx.fillRect(20, 108, 140, 6);
      ctx.fillStyle = getCloakDef(cloakId).prismatic
        ? `hsl(${Math.round((t * 140) % 360)}, 90%, 58%)`
        : getCloakDef(cloakId).accentHex;
      ctx.fillRect(20, 106, 140, 2);

      drawDot(ctx, {
        x: 74,
        y: 58,
        w: 32,
        h: 48,
        facing: 1,
        vx: 190,
        vy: 0,
        grounded: true,
        walkCycle: t * 9,
        time: t,
        cloakId,
        awakened: cloakId === 'purple_particle',
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cloakId]);

  return <canvas ref={ref} width={180} height={132} className="h-[132px] w-[180px]" />;
};

const WORLD_LORE_TITLES = [
  { id: 1, titleAr: 'العالم الأول: وادي ميرفا' },
  { id: 2, titleAr: 'العالم الثاني: قلعة الصفحات' },
  { id: 3, titleAr: 'العالم الثالث: بحر الحبر' },
  { id: 4, titleAr: 'العالم الرابع: برج الطيف والعدم' },
];

export const CodexModal: React.FC<CodexModalProps> = ({
  open,
  progress,
  onClose,
  onSelectCloak,
}) => {
  const [tab, setTab] = useState<CodexTab>('bestiary');
  if (!open) return null;

  const discoveredSet = new Set(progress.discoveredLore ?? []);
  const allLore = Object.values(LORE_FRAGMENTS);
  const totalStars = computeTotalStars(progress);
  const medalCounts = computeMedalCounts(progress);
  const activeCloak = progress.equippedCloak ?? 'emerald';
  const activeCloakDef = getCloakDef(activeCloak);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="موسوعة ميرفا"
      dir="rtl"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#111216] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-[#00B87C]" />
            <div>
              <h2 className="text-lg font-black text-white">موسوعة ميرفا</h2>
              <p className="text-[11px] text-zinc-400">
                سجل الأعداء، ألواح الهمس، والأوسمة والوشاحات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الموسوعة"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3 Arabic Tabs */}
        <div className="grid grid-cols-3 gap-2 border-b border-white/10 bg-[#0B0C10] px-5 py-3">
          <button
            type="button"
            onClick={() => setTab('bestiary')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
              tab === 'bestiary'
                ? 'bg-[#00B87C] text-[#09090B]'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <Crown className="h-4 w-4" />
            <span>سجل الأعداء والزعماء</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('lore')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
              tab === 'lore'
                ? 'bg-[#FFB800] text-[#09090B]'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            <span>ألواح الهمس ({discoveredSet.size}/16)</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('medals')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition sm:text-sm ${
              tab === 'medals'
                ? 'bg-[#A855F7] text-white'
                : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <Award className="h-4 w-4" />
            <span>الأوسمة والوشاحات</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'bestiary' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {BESTIARY_ENTRIES.map((entry) => {
                const revealed = isBestiaryRevealed(progress, entry);
                const defeatCount = progress.defeatedBestiary?.[entry.id] ?? 0;
                return (
                  <div
                    key={entry.id}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#16181E] p-3"
                  >
                    <div
                      className="flex h-[84px] w-[96px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#09090B]"
                      style={{
                        borderColor: revealed ? `${entry.accentHex}55` : undefined,
                      }}
                    >
                      <BestiaryCanvas entryId={entry.id} revealed={revealed} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-sm font-black text-white">
                          {revealed ? entry.nameAr : '؟؟؟'}
                        </h3>
                        {revealed ? (
                          <span className="font-mono-num shrink-0 rounded-lg bg-white/5 px-2 py-0.5 text-[11px] font-bold text-zinc-300">
                            هزائم: {defeatCount}
                          </span>
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
                        )}
                      </div>
                      <p
                        className="mt-0.5 text-[11px] font-bold"
                        style={{ color: revealed ? entry.accentHex : '#71717A' }}
                      >
                        {revealed ? entry.epithetAr : `يظهر في العالم ${entry.worldId}`}
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        {revealed
                          ? entry.tipAr
                          : 'اهزم هذا الخصم في الحملة أو ساحة الزعماء لكشف بطاقته ونصيحة مواجهته.'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'lore' && (
            <div className="flex flex-col gap-5">
              {WORLD_LORE_TITLES.map((w) => {
                const fragments = allLore.filter((f) => f.worldId === w.id);
                return (
                  <div key={w.id} className="rounded-2xl border border-white/10 bg-[#16181E] p-4">
                    <h3 className="mb-3 text-sm font-black text-white">{w.titleAr}</h3>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {fragments.map((frag) => {
                        const unlocked = discoveredSet.has(frag.id);
                        return (
                          <div
                            key={frag.id}
                            className={`rounded-xl border p-3 ${
                              unlocked
                                ? 'border-[#FFB800]/35 bg-[#09090B]/70'
                                : 'border-white/5 bg-[#09090B]/40 opacity-75'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-black text-[#FFB800]">
                                {unlocked ? frag.titleAr : 'لوح همس غير مكتشف'}
                              </span>
                              <span className="font-mono-num text-[10px] font-bold text-zinc-500">
                                {frag.stageLabelAr}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">
                              {unlocked
                                ? frag.textAr
                                : `ابحث عن الحجر المتوهج في المرحلة ${frag.stageLabelAr} لتوثيق الهمسة.`}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'medals' && (
            <div className="flex flex-col gap-5">
              {/* Mastery Summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-[#16181E] p-3.5 text-center">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFB800]/15 text-[#FFB800]">
                    <Star className="h-4 w-4 fill-current" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-lg font-black text-white">
                    {totalStars}/96
                  </div>
                  <div className="text-[11px] font-bold text-zinc-400">مجموع النجوم</div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#16181E] p-3.5 text-center">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-[#00B87C]/15 text-[#00B87C]">
                    <Shield className="h-4 w-4" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-lg font-black text-white">
                    {medalCounts.noDamage}/32
                  </div>
                  <div className="text-[11px] font-bold text-zinc-400">وسام بلا ضرر</div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#16181E] p-3.5 text-center">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-[#2563EB]/15 text-[#60A5FA]">
                    <Zap className="h-4 w-4" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-lg font-black text-white">
                    {medalCounts.speedrun}/32
                  </div>
                  <div className="text-[11px] font-bold text-zinc-400">وسام السرعة</div>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#16181E] p-3.5 text-center">
                  <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-[#A855F7]/15 text-[#A855F7]">
                    <Crown className="h-4 w-4" />
                  </div>
                  <div className="font-mono-num mt-1.5 text-lg font-black text-white">
                    {progress.bossRushBestTime != null
                      ? formatSpeedrunTime(progress.bossRushBestTime)
                      : `${progress.bossRushHighest ?? 0}/8`}
                  </div>
                  <div className="text-[11px] font-bold text-zinc-400">
                    {progress.bossRushBestTime != null ? 'أفضل زمن زعماء' : 'تقدم ساحة الزعماء'}
                  </div>
                </div>
              </div>

              {/* Cloak & Trail Selector + Live Animated Dot Preview */}
              <div className="grid gap-4 rounded-2xl border border-white/10 bg-[#16181E] p-4 sm:grid-cols-[190px_1fr]">
                <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#09090B] p-3 text-center">
                  <CloakPreviewCanvas cloakId={activeCloak} />
                  <div className="mt-1 text-xs font-black text-white">{activeCloakDef.nameAr}</div>
                  <div className="mt-0.5 text-[10px] text-zinc-400">{activeCloakDef.descAr}</div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CLOAKS.map((cloak) => {
                    const unlocked = isCloakUnlocked(progress, cloak.id);
                    const equipped = activeCloak === cloak.id;
                    return (
                      <button
                        key={cloak.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && onSelectCloak(cloak.id)}
                        className={`flex flex-col items-start rounded-xl border p-3 text-right transition ${
                          equipped
                            ? 'border-[#00B87C] bg-[#00B87C]/12'
                            : unlocked
                              ? 'cursor-pointer border-white/10 bg-[#09090B]/60 hover:border-white/25'
                              : 'cursor-not-allowed border-white/5 bg-[#09090B]/35 opacity-65'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/40"
                              style={{ backgroundColor: cloak.accentHex }}
                            />
                            <span className="text-xs font-black text-white">{cloak.nameAr}</span>
                          </div>
                          {equipped ? (
                            <Check className="h-4 w-4 text-[#00B87C]" />
                          ) : !unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-zinc-500" />
                          ) : null}
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-400">
                          {unlocked ? cloak.descAr : `الفتح: ${cloak.unlockHintAr}`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
