import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Feather,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Timer,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CHARACTER_COLORS } from '../engine/characters';
import {
  BOSS_RUSH_GAUNTLET,
  BossRushEntry,
  formatSpeedrunTime,
  getBossIntroMeta,
} from '../engine/cloaks';
import { createGamepadTrackerState, pollGamepad } from '../engine/gamepad';
import { GameSimulation } from '../engine/physics';
import { renderGameFrame } from '../engine/renderer';
import {
  CompanionAbility,
  DifficultyConfig,
  HudSnapshot,
  InputState,
  SaveProgress,
  StageDef,
  TouchSize,
} from '../types/game';
import { getAbilityMaxCooldown } from '../utils/storage';

interface BossRushViewProps {
  difficulty: DifficultyConfig;
  progress: SaveProgress;
  onExitToLevels: () => void;
  onBossRushFinish: (defeatedCount: number, totalTimeSec: number, defeatedEntities?: Record<string, number>) => void;
}

function createBossRushStage(entry: BossRushEntry, difficulty: DifficultyConfig): StageDef {
  const isKingNull = entry.bossKind === 'king_null';
  const hpOverride = entry.hpByDifficulty[difficulty.id];
  const worldId = entry.worldId;

  const platforms = isKingNull
    ? [
        { id: 'br_l_edge', x: 0, y: 490, w: 300, h: 150, kind: 'ground' as const },
        { id: 'shatter_1', x: 300, y: 490, w: 220, h: 150, kind: 'shatterable' as const },
        { id: 'shatter_2', x: 520, y: 490, w: 240, h: 150, kind: 'shatterable' as const },
        { id: 'shatter_3', x: 760, y: 490, w: 220, h: 150, kind: 'shatterable' as const },
        { id: 'br_r_edge', x: 980, y: 490, w: 300, h: 150, kind: 'ground' as const },
        { id: 'br_l_ledge', x: 140, y: 345, w: 170, h: 22, kind: 'ruin' as const },
        { id: 'br_r_ledge', x: 910, y: 345, w: 170, h: 22, kind: 'ruin' as const },
      ]
    : [
        { id: 'br_floor', x: 0, y: 490, w: 1280, h: 150, kind: 'ground' as const },
        { id: 'br_l_ledge', x: 130, y: 355, w: 165, h: 22, kind: 'ruin' as const },
        { id: 'br_r_ledge', x: 930, y: 355, w: 165, h: 22, kind: 'ruin' as const },
      ];

  const isMini =
    entry.bossKind === 'thorned_charger' ||
    entry.bossKind === 'crimson_shears' ||
    entry.bossKind === 'ink_stalker' ||
    entry.bossKind === 'null_sentinel';

  return {
    worldId,
    stageNumber: 8,
    titleAr: `ساحة الزعماء (${entry.index}/8): ${entry.nameAr}`,
    subtitleAr: entry.epithetAr,
    width: 1280,
    height: 620,
    spawn: { x: 130, y: 420 },
    portal: { x: 1150, y: 490 },
    companion: 'rewrite',
    allowCompanionSwitch: true,
    isBoss: true,
    platforms,
    crates: [],
    plates: [],
    seesaws: [],
    springs: [
      { id: 'br_sp_l', x: 65, y: 482, w: 48, power: 820 },
      { id: 'br_sp_r', x: 1125, y: 482, w: 48, power: 820 },
    ],
    spikes: [],
    pixels: [],
    enemies: [],
    checkpoints: [],
    boss: {
      id: `br_${entry.bossKind}`,
      bossKind: entry.bossKind,
      isMiniBoss: isMini,
      nameAr: entry.nameAr,
      x: 820,
      y: entry.bossKind === 'crimson_stamp' || entry.bossKind === 'crimson_shears' || isKingNull ? 260 : 400,
      arenaMinX: 120,
      arenaMaxX: 1100,
      floorY: 490,
      hpOverride,
    },
  };
}

function getCompanionMeta(companion: CompanionAbility) {
  switch (companion) {
    case 'rafif':
      return { labelAr: 'تحليق رَفيف', shortAr: 'رَفيف', hex: CHARACTER_COLORS.rafif.main, Icon: Feather };
    case 'mero':
      return { labelAr: 'صدمة مِيرو', shortAr: 'مِيرو', hex: CHARACTER_COLORS.mero.main, Icon: Zap };
    case 'rewrite':
      return { labelAr: 'تطهير البارتكل', shortAr: 'تطهير', hex: CHARACTER_COLORS.kingNull.purpleParticle, Icon: Sparkles };
    default:
      return { labelAr: 'درع مِيف', shortAr: 'مِيف', hex: CHARACTER_COLORS.miv.main, Icon: Shield };
  }
}

function getTouchDimensions(size?: TouchSize) {
  if (size === 'small') return { dpad: 'h-13 w-13', ability: 'h-13 w-13', jump: 'h-16 w-16 text-base' };
  if (size === 'large') return { dpad: 'h-20 w-20', ability: 'h-18 w-18', jump: 'h-24 w-24 text-xl' };
  return { dpad: 'h-16 w-16', ability: 'h-16 w-16', jump: 'h-20 w-20 text-lg' };
}

export const BossRushView: React.FC<BossRushViewProps> = ({
  difficulty,
  progress,
  onExitToLevels,
  onBossRushFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cooldownRingRef = useRef<SVGCircleElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    jumpHeld: false,
    jumpJustPressed: false,
    abilityJustPressed: false,
    switchCompanionPressed: false,
  });

  const onFinishRef = useRef(onBossRushFinish);
  onFinishRef.current = onBossRushFinish;

  const [roundIndex, setRoundIndex] = useState(0);
  const [runNonce, setRunNonce] = useState(0);
  const [carryHearts, setCarryHearts] = useState(difficulty.hearts);
  const [accumulatedTime, setAccumulatedTime] = useState(0);
  const [roundElapsed, setRoundElapsed] = useState(0);
  const [healBanner, setHealBanner] = useState<string | null>(null);
  const [rushResult, setRushResult] = useState<'none' | 'cleared' | 'defeat'>('none');
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [gamepadActive, setGamepadActive] = useState(false);
  const [trailingBossRatio, setTrailingBossRatio] = useState(1);

  const accumulatedEntitiesRef = useRef<Record<string, number>>({});
  const finishRecordedRef = useRef(false);
  const heartbeatCooldownRef = useRef(0);
  const roundEntry = BOSS_RUSH_GAUNTLET[roundIndex];

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    hearts: difficulty.hearts,
    maxHearts: difficulty.hearts,
    starsCollected: 0,
    totalStars: 0,
    shardsCollected: 0,
    abilityCooldown: 0,
    abilityMaxCooldown: getAbilityMaxCooldown(difficulty, 'rewrite'),
    abilityActiveTimer: 0,
    activeCompanion: 'rewrite',
    allowCompanionSwitch: true,
    awakened: true,
    awakeningBannerAr: null,
    bossHp: roundEntry.hpByDifficulty[difficulty.id],
    bossMaxHp: roundEntry.hpByDifficulty[difficulty.id],
    bossNameAr: roundEntry.nameAr,
    bossKind: roundEntry.bossKind,
    bossIntroBanner: {
      nameAr: getBossIntroMeta(roundEntry.bossKind).nameAr,
      epithetAr: getBossIntroMeta(roundEntry.bossKind).epithetAr,
      accentHex: getBossIntroMeta(roundEntry.bossKind).accentHex,
    },
    status: 'playing',
    elapsedTime: 0,
    damageTaken: 0,
    companionRescued: false,
    activeHintAr: null,
  }));

  const restartRush = useCallback(() => {
    inputRef.current = {
      left: false,
      right: false,
      jumpHeld: false,
      jumpJustPressed: false,
      abilityJustPressed: false,
      switchCompanionPressed: false,
    };
    accumulatedEntitiesRef.current = {};
    finishRecordedRef.current = false;
    setRoundIndex(0);
    setCarryHearts(difficulty.hearts);
    setAccumulatedTime(0);
    setRoundElapsed(0);
    setHealBanner(null);
    setRushResult('none');
    setRunNonce((n) => n + 1);
  }, [difficulty.hearts]);

  const startLoopRef = useRef<(() => void) | null>(null);

  const togglePause = useCallback(() => {
    if (rushResult !== 'none') return;
    const sim = simRef.current;
    if (!sim) return;
    if (sim.status === 'playing') {
      sim.status = 'paused';
      soundEngine.stopMusic();
      document.body.dataset.state = 'paused';
      setHud(sim.getHudSnapshot());
    } else if (sim.status === 'paused') {
      sim.status = 'playing';
      soundEngine.startMusic(roundEntry.bossKind === 'king_null' ? 'final_boss' : 'boss');
      document.body.dataset.state = 'playing';
      setHud(sim.getHudSnapshot());
      startLoopRef.current?.();
    }
  }, [roundEntry.bossKind, rushResult]);

  // Animate smooth white trailing damage bar on segmented boss bar
  useEffect(() => {
    const ratio = hud.bossMaxHp > 0 ? Math.max(0, hud.bossHp / hud.bossMaxHp) : 0;
    const id = window.setTimeout(() => setTrailingBossRatio(ratio), 260);
    return () => window.clearTimeout(id);
  }, [hud.bossHp, hud.bossMaxHp]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const stage = createBossRushStage(roundEntry, difficulty);
    const sim = new GameSimulation(stage, difficulty, {
      purpleScarfUnlocked: true,
      equippedCloak: progress.equippedCloak ?? 'purple_particle',
      performanceMode: progress.performanceMode ?? 'high',
      isBossRush: true,
      startAwakened: true,
      initialHearts: carryHearts,
    });
    simRef.current = sim;
    setTrailingBossRatio(1);
    document.body.dataset.state = 'playing';
    soundEngine.startMusic(roundEntry.bossKind === 'king_null' ? 'final_boss' : 'boss');
    setHud(sim.getHudSnapshot());

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = viewW * dpr;
      canvas.height = viewH * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderGameFrame(ctx, sim.getRenderState(), viewW, viewH);
    };
    resize();
    window.addEventListener('resize', resize);

    const gpTracker = createGamepadTrackerState();
    let lastTime = performance.now();
    let lastDraw = 0;
    let lastTimerUi = 0;
    let lastStatus = sim.status;
    let lastHearts = sim.hearts;
    let lastBossHp = sim.boss?.hp ?? 0;
    let lastAbilityCeil = 0;
    let lastCompanion = sim.activeCompanion;
    let lastBannerKey = sim.bossIntroBanner ? sim.bossIntroBanner.nameAr : '';
    let rafId = 0;
    let running = false;
    let transitionTimer: number | null = null;
    const ringCirc = 2 * Math.PI * 26;

    const loop = (now: number) => {
      rafId = 0;
      if (sim.status !== 'playing') {
        running = false;
        return;
      }

      if (now - lastDraw < 28) {
        rafId = requestAnimationFrame(loop);
        return;
      }
      lastDraw = now;

      const rawDt = Math.max(0.001, (now - lastTime) / 1000);
      lastTime = now;

      // Poll Native Gamepad API
      const gpRes = pollGamepad(gpTracker);
      if (gpRes.justConnected) {
        setGamepadConnected(true);
        window.setTimeout(() => setGamepadConnected(false), 3200);
      }
      const gpActive = gpRes.connected || gpRes.activeInput;
      setGamepadActive((prev) => (prev !== gpActive ? gpActive : prev));
      if (gpRes.pauseJustPressed) {
        togglePause();
        return;
      }

      const mergedInput: InputState = {
        left: inputRef.current.left || gpRes.left,
        right: inputRef.current.right || gpRes.right,
        jumpHeld: inputRef.current.jumpHeld || gpRes.jumpHeld,
        jumpJustPressed: inputRef.current.jumpJustPressed || gpRes.jumpJustPressed,
        abilityJustPressed: inputRef.current.abilityJustPressed || gpRes.abilityJustPressed,
        switchCompanionPressed:
          inputRef.current.switchCompanionPressed || gpRes.switchCompanionJustPressed,
      };
      inputRef.current.jumpJustPressed = false;
      inputRef.current.abilityJustPressed = false;
      inputRef.current.switchCompanionPressed = false;

      const currentStatus = sim.stepFrame(rawDt, mergedInput, viewW, viewH);
      renderGameFrame(ctx, sim.getRenderState(), viewW, viewH);

      // Last-Heart Tension subtle heartbeat
      if (sim.hearts === 1 && sim.status === 'playing') {
        heartbeatCooldownRef.current -= rawDt;
        if (heartbeatCooldownRef.current <= 0) {
          heartbeatCooldownRef.current = 1.05;
          soundEngine.playHeartbeat();
        }
      } else {
        heartbeatCooldownRef.current = 0;
      }

      if (cooldownRingRef.current && sim.abilityMaxCooldown > 0) {
        const ratio = Math.max(0, Math.min(1, 1 - sim.abilityCooldown / sim.abilityMaxCooldown));
        cooldownRingRef.current.style.strokeDashoffset = (ringCirc * (1 - ratio)).toFixed(2);
      }

      if (now - lastTimerUi > 55) {
        lastTimerUi = now;
        setRoundElapsed(sim.elapsedTime);
      }

      const curBossHp = sim.boss?.hp ?? 0;
      const curAbilityCeil = Math.ceil(sim.abilityCooldown);
      const curBannerKey = sim.bossIntroBanner ? sim.bossIntroBanner.nameAr : '';
      if (
        currentStatus !== lastStatus ||
        sim.hearts !== lastHearts ||
        curBossHp !== lastBossHp ||
        curAbilityCeil !== lastAbilityCeil ||
        sim.activeCompanion !== lastCompanion ||
        curBannerKey !== lastBannerKey
      ) {
        lastStatus = currentStatus;
        lastHearts = sim.hearts;
        lastBossHp = curBossHp;
        lastAbilityCeil = curAbilityCeil;
        lastCompanion = sim.activeCompanion;
        lastBannerKey = curBannerKey;
        setHud(sim.getHudSnapshot());

        if (currentStatus === 'victory') {
          for (const [k, v] of Object.entries(sim.defeatedEntities)) {
            accumulatedEntitiesRef.current[k] = (accumulatedEntitiesRef.current[k] ?? 0) + v;
          }
          const nextTotalTime = accumulatedTime + sim.elapsedTime;
          if (roundIndex + 1 >= BOSS_RUSH_GAUNTLET.length) {
            soundEngine.stopMusic();
            soundEngine.playGrandEndingFanfare();
            document.body.dataset.state = 'gameover';
            setAccumulatedTime(nextTotalTime);
            setRoundElapsed(0);
            setRushResult('cleared');
            if (!finishRecordedRef.current) {
              finishRecordedRef.current = true;
              onFinishRef.current(8, nextTotalTime, { ...accumulatedEntitiesRef.current });
            }
          } else {
            const nextRound = BOSS_RUSH_GAUNTLET[roundIndex + 1];
            const nextHearts = Math.min(difficulty.hearts, sim.hearts + 1);
            setHealBanner(`تم سحق ${roundEntry.nameAr}! استعادة +1 قلب · القادم: ${nextRound.nameAr}`);
            transitionTimer = window.setTimeout(() => {
              setHealBanner(null);
              setCarryHearts(nextHearts);
              setAccumulatedTime(nextTotalTime);
              setRoundElapsed(0);
              setRoundIndex((i) => i + 1);
            }, 1150);
          }
        } else if (currentStatus === 'defeat') {
          soundEngine.stopMusic();
          document.body.dataset.state = 'gameover';
          const nextTotalTime = accumulatedTime + sim.elapsedTime;
          setAccumulatedTime(nextTotalTime);
          setRoundElapsed(0);
          setRushResult('defeat');
          if (!finishRecordedRef.current) {
            finishRecordedRef.current = true;
            onFinishRef.current(roundIndex, nextTotalTime, { ...accumulatedEntitiesRef.current });
          }
        }
      }

      if (currentStatus === 'playing') {
        rafId = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };

    const startLoop = () => {
      if (running || sim.status !== 'playing') return;
      running = true;
      lastTime = performance.now();
      lastDraw = 0;
      rafId = requestAnimationFrame(loop);
    };

    startLoopRef.current = startLoop;
    startLoop();

    return () => {
      running = false;
      startLoopRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      if (transitionTimer) window.clearTimeout(transitionTimer);
      window.removeEventListener('resize', resize);
      soundEngine.stopMusic();
    };
  }, [roundIndex, runNonce, difficulty, progress.equippedCloak, progress.performanceMode, carryHearts, accumulatedTime, roundEntry, togglePause]);

  // Keyboard Controls
  useEffect(() => {
    const clearHeld = () => {
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.jumpHeld = false;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        togglePause();
        return;
      }
      if (code === 'ArrowLeft' || code === 'KeyA') {
        e.preventDefault();
        inputRef.current.left = true;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        e.preventDefault();
        inputRef.current.right = true;
      } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        e.preventDefault();
        if (!inputRef.current.jumpHeld) inputRef.current.jumpJustPressed = true;
        inputRef.current.jumpHeld = true;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE' || code === 'KeyK') {
        e.preventDefault();
        inputRef.current.abilityJustPressed = true;
      } else if (code === 'KeyQ' || code === 'Tab') {
        e.preventDefault();
        inputRef.current.switchCompanionPressed = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
      else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') inputRef.current.jumpHeld = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
    };
  }, [togglePause]);

  const dpadRef = useRef<HTMLDivElement | null>(null);
  const handleDpadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    inputRef.current.left = relX < rect.width / 2;
    inputRef.current.right = relX >= rect.width / 2;
  };
  const releaseDpad = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
  };

  const cdRatio =
    hud.abilityMaxCooldown > 0
      ? Math.max(0, Math.min(1, 1 - hud.abilityCooldown / hud.abilityMaxCooldown))
      : 1;
  const abilityReady = hud.abilityCooldown <= 0.05;
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - cdRatio);
  const compMeta = getCompanionMeta(hud.activeCompanion);
  const CompIcon = compMeta.Icon;
  const touchDims = getTouchDimensions(progress.touchSize);
  const baseTouchOpacity = (progress.touchOpacity ?? 85) / 100;
  const effectiveTouchOpacity = gamepadActive ? Math.max(0.2, baseTouchOpacity * 0.45) : baseTouchOpacity;
  const totalRunTimer = accumulatedTime + roundElapsed;
  const bossMeta = getBossIntroMeta(hud.bossKind ?? roundEntry.bossKind);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#09090B]"
      data-testid="boss-rush-view"
      data-round={roundIndex + 1}
    >
      <canvas ref={canvasRef} className="block h-full w-full" data-testid="game-canvas" />

      {/* Last-Heart Tension Breathing Crimson Edge Vignette */}
      {hud.hearts === 1 && hud.status === 'playing' && rushResult === 'none' && (
        <div
          className="pointer-events-none fixed inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 85px rgba(255, 30, 66, 0.55)',
          }}
        />
      )}

      {/* HUD OVERLAY */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4" dir="ltr">
        {/* TOP HUD */}
        <div className="flex flex-col items-stretch gap-2">
          <div className="flex items-start justify-between gap-4">
            {/* Hearts + Round Counter */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#09090B]/88 px-3.5 py-2 shadow-lg">
              <div className="flex items-center gap-1" aria-label={`الأرواح ${hud.hearts} من ${hud.maxHearts}`}>
                {Array.from({ length: hud.maxHearts }, (_, i) => (
                  <svg key={i} viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                    <path
                      d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                      fill={i < hud.hearts ? '#FF1E42' : 'none'}
                      stroke={i < hud.hearts ? '#FFFFFF' : '#52525B'}
                      strokeWidth="1.8"
                    />
                  </svg>
                ))}
              </div>
              <span className="h-4 w-px bg-white/15" />
              <div className="flex items-center gap-1.5 text-xs font-black text-[#FFB800]">
                <Crown className="h-4 w-4" />
                <span className="font-mono-num">{roundIndex + 1}/8</span>
              </div>
            </div>

            {/* Precision Speedrun Timer */}
            <div className="flex items-center gap-2 rounded-2xl border border-[#A855F7]/40 bg-[#09090B]/90 px-4 py-2 shadow-lg">
              <Timer className="h-4 w-4 text-[#A855F7]" />
              <span className="font-mono-num text-sm font-black text-white">
                {formatSpeedrunTime(totalRunTimer)}
              </span>
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-label="إيقاف مؤقت"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#09090B]/88 text-white shadow-lg hover:bg-zinc-800 active:scale-95"
            >
              <Pause className="h-5 w-5" />
            </button>
          </div>

          {/* Hollow Knight-Style Boss Intro Banner */}
          {hud.bossIntroBanner && hud.status === 'playing' && (
            <div
              className="mx-auto mt-1 flex flex-col items-center rounded-2xl border bg-[#09090B]/92 px-7 py-2.5 text-center shadow-2xl"
              style={{ borderColor: `${hud.bossIntroBanner.accentHex}88` }}
              dir="rtl"
            >
              <span className="text-base font-black tracking-wide text-white sm:text-lg">
                {hud.bossIntroBanner.nameAr}
              </span>
              <span
                className="mt-0.5 text-xs font-bold"
                style={{ color: hud.bossIntroBanner.accentHex }}
              >
                {hud.bossIntroBanner.epithetAr}
              </span>
            </div>
          )}

          {/* Round Transition Banner */}
          {healBanner && (
            <div
              className="mx-auto rounded-2xl border border-[#00B87C]/60 bg-[#09090B]/95 px-5 py-2 text-center text-xs font-black text-[#00B87C] shadow-xl sm:text-sm"
              dir="rtl"
            >
              {healBanner}
            </div>
          )}

          {gamepadConnected && (
            <div
              className="mx-auto rounded-xl border border-[#00B87C]/45 bg-[#09090B]/90 px-4 py-1 text-xs font-extrabold text-[#00B87C]"
              dir="rtl"
            >
              تم توصيل ذراع التحكم 🎮
            </div>
          )}
        </div>

        {/* BOTTOM-CENTER SEGMENTED BOSS HEALTH BAR + TOUCH ZONES */}
        <div className="flex flex-col gap-3">
          {hud.bossMaxHp > 0 && hud.bossHp > 0 && (
            <div
              className="mx-auto w-full max-w-md rounded-2xl border bg-[#09090B]/92 px-4 py-2.5 shadow-2xl"
              style={{ borderColor: `${bossMeta.accentHex}66` }}
              dir="rtl"
            >
              <div className="flex items-center justify-between text-xs font-black text-white">
                <span>{bossMeta.nameAr}</span>
                <span className="font-mono-num" style={{ color: bossMeta.accentHex }}>
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="relative mt-1.5 h-3 w-full overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="absolute inset-y-0 left-0 bg-white/80 transition-all duration-300"
                  style={{ width: `${trailingBossRatio * 100}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 transition-all duration-100"
                  style={{
                    width: `${(hud.bossHp / hud.bossMaxHp) * 100}%`,
                    backgroundColor: bossMeta.accentHex,
                  }}
                />
                {bossMeta.notches.map((n) => (
                  <span
                    key={n}
                    className="absolute inset-y-0 w-0.5 bg-[#09090B]/90"
                    style={{ left: `${n * 100}%` }}
                  />
                ))}
              </div>
            </div>
          )}

          <div
            className="flex items-end justify-between transition-opacity duration-200"
            style={{ opacity: effectiveTouchOpacity }}
          >
            <div
              ref={dpadRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handleDpadPointer(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pressure > 0) handleDpadPointer(e);
              }}
              onPointerUp={releaseDpad}
              onPointerCancel={releaseDpad}
              className="pointer-events-auto flex select-none items-center gap-3 rounded-3xl p-1"
            >
              <button
                type="button"
                tabIndex={-1}
                aria-label="تحرك لليسار"
                className={`flex ${touchDims.dpad} items-center justify-center rounded-2xl border border-white/20 bg-zinc-900/65 text-white active:bg-[#00B87C]/40`}
              >
                <ChevronLeft className="h-8 w-8" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="تحرك لليمين"
                className={`flex ${touchDims.dpad} items-center justify-center rounded-2xl border border-white/20 bg-zinc-900/65 text-white active:bg-[#00B87C]/40`}
              >
                <ChevronRight className="h-8 w-8" />
              </button>
            </div>

            <div className="pointer-events-auto flex items-center gap-3">
              <button
                type="button"
                tabIndex={-1}
                aria-label="تبديل الروح المرافقة"
                onClick={(e) => {
                  e.currentTarget.blur();
                  inputRef.current.switchCompanionPressed = true;
                }}
                style={{ borderColor: `${compMeta.hex}88` }}
                className="flex h-12 cursor-pointer items-center gap-1.5 rounded-2xl border bg-[#09090B]/90 px-3 text-xs font-black text-white shadow-lg hover:bg-zinc-800 active:scale-95"
              >
                <RefreshCw className="h-4 w-4" style={{ color: compMeta.hex }} />
                <span>{compMeta.shortAr}</span>
                <span className="font-mono-num rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  Q
                </span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label={`قدرة ${compMeta.labelAr}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  inputRef.current.abilityJustPressed = true;
                }}
                onClick={(e) => {
                  e.currentTarget.blur();
                  inputRef.current.abilityJustPressed = true;
                }}
                style={
                  abilityReady
                    ? {
                        borderColor: compMeta.hex,
                        backgroundColor: `${compMeta.hex}33`,
                        boxShadow: `0 0 18px ${compMeta.hex}66`,
                      }
                    : undefined
                }
                className={`relative flex ${touchDims.ability} cursor-pointer items-center justify-center rounded-full border transition-transform active:scale-95 ${
                  abilityReady ? 'text-white' : 'border-white/15 bg-zinc-900/75 text-zinc-400'
                }`}
              >
                <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle cx="32" cy="32" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
                  <circle
                    ref={cooldownRingRef}
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke={abilityReady ? compMeta.hex : '#A855F7'}
                    strokeWidth="4"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <CompIcon className="h-6 w-6" style={{ color: abilityReady ? compMeta.hex : '#A1A1AA' }} />
                {!abilityReady && (
                  <span className="font-mono-num absolute -bottom-1 rounded bg-[#09090B] px-1 text-[10px] font-black text-white">
                    {Math.ceil(hud.abilityCooldown)}
                  </span>
                )}
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="قفز"
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (!inputRef.current.jumpHeld) inputRef.current.jumpJustPressed = true;
                  inputRef.current.jumpHeld = true;
                }}
                onPointerUp={() => {
                  inputRef.current.jumpHeld = false;
                }}
                onPointerCancel={() => {
                  inputRef.current.jumpHeld = false;
                }}
                className={`flex ${touchDims.jump} cursor-pointer items-center justify-center rounded-full border-2 border-[#00B87C] bg-[#00B87C]/80 font-black text-[#09090B] shadow-lg active:scale-95`}
              >
                قفز
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PAUSE MODAL */}
      {hud.status === 'paused' && rushResult === 'none' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true">
          <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-white/15 bg-[#121216] p-6 text-center shadow-2xl">
            <h2 className="text-2xl font-black text-white">تحدّي ساحة الزعماء</h2>
            <p className="mt-1 text-xs text-zinc-400">
              الجولة {roundIndex + 1} من 8 · {roundEntry.nameAr}
            </p>
            <div className="mt-6 flex w-full flex-col gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#00B87C] py-3 text-base font-black text-[#09090B] hover:opacity-95"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>استئناف</span>
              </button>
              <button
                type="button"
                onClick={restartRush}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-zinc-800 py-3 text-base font-bold text-white hover:bg-zinc-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة الساحة</span>
              </button>
              <button
                type="button"
                onClick={onExitToLevels}
                className="cursor-pointer rounded-2xl border border-white/15 bg-zinc-900 py-3 text-sm font-bold text-zinc-200 hover:bg-zinc-800"
              >
                صفحة المراحل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOSS RUSH SUMMARY MODAL */}
      {rushResult !== 'none' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4" role="dialog" aria-modal="true">
          <div
            className={`flex w-full max-w-md flex-col items-center rounded-3xl border bg-[#121216] p-6 text-center shadow-2xl ${
              rushResult === 'cleared' ? 'border-[#FFB800]/50' : 'border-[#FF1E42]/45'
            }`}
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
                rushResult === 'cleared'
                  ? 'bg-[#FFB800]/15 text-[#FFB800]'
                  : 'bg-[#FF1E42]/15 text-[#FF1E42]'
              }`}
            >
              <Crown className="h-6 w-6" />
            </div>

            <h2 className="mt-3 text-2xl font-black text-white">
              {rushResult === 'cleared' ? 'أسطورة ساحة الزعماء!' : 'انتهت جولة التحدي'}
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              {rushResult === 'cleared'
                ? 'هزمت زعماء العوالم الأربعة الثمانية في تحدٍ متواصل!'
                : `وصلت إلى الجولة ${roundIndex + 1} من 8 (${roundEntry.nameAr})`}
            </p>

            <div className="mt-4 grid w-full grid-cols-2 gap-3 rounded-2xl bg-zinc-900 p-3.5">
              <div>
                <div className="text-[11px] text-zinc-400">الزمن الإجمالي</div>
                <div className="font-mono-num text-lg font-black text-white">
                  {formatSpeedrunTime(accumulatedTime)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">الزعماء المهزومون</div>
                <div className="font-mono-num text-lg font-black text-[#FFB800]">
                  {rushResult === 'cleared' ? '8/8' : `${roundIndex}/8`}
                </div>
              </div>
            </div>

            <div className="mt-5 flex w-full flex-col gap-2.5">
              <button
                type="button"
                onClick={restartRush}
                className="cursor-pointer rounded-2xl bg-[#FFB800] py-3 text-base font-black text-[#09090B] hover:opacity-95"
              >
                إعادة تحدّي الزعماء
              </button>
              <button
                type="button"
                onClick={onExitToLevels}
                className="cursor-pointer rounded-2xl border border-white/15 bg-zinc-900 py-2.5 text-sm font-bold text-zinc-200 hover:bg-zinc-800"
              >
                صفحة المراحل
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
