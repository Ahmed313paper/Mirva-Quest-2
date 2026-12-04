import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Feather,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Shield,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { CHARACTER_COLORS } from '../engine/characters';
import { evaluateStageMedals, getBossIntroMeta } from '../engine/cloaks';
import { createGamepadTrackerState, pollGamepad } from '../engine/gamepad';
import { GameSimulation } from '../engine/physics';
import { renderGameFrame } from '../engine/renderer';
import { LORE_FRAGMENTS } from '../levels/loreData';
import {
  CloakId,
  CompanionAbility,
  DifficultyConfig,
  HudSnapshot,
  InputState,
  PerformanceMode,
  StageDef,
  TouchSize,
} from '../types/game';
import { getAbilityMaxCooldown } from '../utils/storage';

interface StageRunMetrics {
  elapsedTime: number;
  damageTaken: number;
  defeatedEntities: Record<string, number>;
}

interface GameViewProps {
  stage: StageDef;
  difficulty: DifficultyConfig;
  purpleScarfUnlocked?: boolean;
  equippedCloak?: CloakId;
  touchSize?: TouchSize;
  touchOpacity?: number;
  performanceMode?: PerformanceMode;
  onLoreDiscovered?: (loreId: string) => void;
  onExitToLevels: () => void;
  onStageVictory: (stars: number, companionRescued: boolean, metrics: StageRunMetrics) => void;
  onNextStage: () => void;
  onFinalEnding: () => void;
  hasNextStage: boolean;
}

function getMusicMode(stage: StageDef) {
  if (stage.isBoss) {
    return stage.worldId === 4 ? 'final_boss' : 'boss';
  }
  if (stage.worldId === 2) return 'world2';
  if (stage.worldId === 3) return 'world3';
  if (stage.worldId === 4) return 'world4';
  return 'world1';
}

function getCompanionMeta(companion: CompanionAbility) {
  switch (companion) {
    case 'rafif':
      return {
        labelAr: 'تحليق رَفيف',
        shortAr: 'رَفيف',
        hex: CHARACTER_COLORS.rafif.main,
        Icon: Feather,
      };
    case 'mero':
      return {
        labelAr: 'صدمة مِيرو',
        shortAr: 'مِيرو',
        hex: CHARACTER_COLORS.mero.main,
        Icon: Zap,
      };
    case 'rewrite':
      return {
        labelAr: 'تطهير البارتكل',
        shortAr: 'تطهير',
        hex: CHARACTER_COLORS.kingNull.purpleParticle,
        Icon: Sparkles,
      };
    default:
      return {
        labelAr: 'درع مِيف',
        shortAr: 'مِيف',
        hex: CHARACTER_COLORS.miv.main,
        Icon: Shield,
      };
  }
}

function getTouchDimensions(size?: TouchSize) {
  if (size === 'small') return { dpad: 'h-13 w-13', ability: 'h-13 w-13', jump: 'h-16 w-16 text-base' };
  if (size === 'large') return { dpad: 'h-20 w-20', ability: 'h-18 w-18', jump: 'h-24 w-24 text-xl' };
  return { dpad: 'h-16 w-16', ability: 'h-16 w-16', jump: 'h-20 w-20 text-lg' };
}

export const GameView: React.FC<GameViewProps> = ({
  stage,
  difficulty,
  purpleScarfUnlocked = false,
  equippedCloak = 'emerald',
  touchSize = 'medium',
  touchOpacity = 85,
  performanceMode = 'high',
  onLoreDiscovered,
  onExitToLevels,
  onStageVictory,
  onNextStage,
  onFinalEnding,
  hasNextStage,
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
  const victoryRecordedRef = useRef(false);

  const onStageVictoryRef = useRef(onStageVictory);
  onStageVictoryRef.current = onStageVictory;
  const onLoreDiscoveredRef = useRef(onLoreDiscovered);
  onLoreDiscoveredRef.current = onLoreDiscovered;

  const [runNonce, setRunNonce] = useState(0);
  const [loreToastTitle, setLoreToastTitle] = useState<string | null>(null);
  const [gamepadToast, setGamepadToast] = useState(false);
  const [gamepadActive, setGamepadActive] = useState(false);
  const [trailingBossRatio, setTrailingBossRatio] = useState(1);
  const loreToastTimerRef = useRef<number | null>(null);
  const heartbeatCooldownRef = useRef(0);
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    hearts: difficulty.hearts,
    maxHearts: difficulty.hearts,
    starsCollected: 0,
    totalStars: stage.pixels.filter((p) => p.kind === 'star').length,
    shardsCollected: 0,
    abilityCooldown: 0,
    abilityMaxCooldown: getAbilityMaxCooldown(difficulty, stage.companion),
    abilityActiveTimer: 0,
    activeCompanion: stage.companion,
    allowCompanionSwitch: Boolean(stage.allowCompanionSwitch),
    awakened: false,
    awakeningBannerAr: null,
    bossHp: stage.isBoss ? difficulty.bossHp : 0,
    bossMaxHp: stage.isBoss ? difficulty.bossHp : 0,
    bossNameAr: stage.boss?.nameAr ?? '',
    status: 'playing',
    elapsedTime: 0,
    damageTaken: 0,
    companionRescued: false,
    activeHintAr: null,
  }));

  const restartStage = useCallback(() => {
    inputRef.current = {
      left: false,
      right: false,
      jumpHeld: false,
      jumpJustPressed: false,
      abilityJustPressed: false,
      switchCompanionPressed: false,
    };
    victoryRecordedRef.current = false;
    setRunNonce((n) => n + 1);
  }, []);

  const startLoopRef = useRef<(() => void) | null>(null);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (!sim) return;
    if (sim.status === 'playing') {
      sim.status = 'paused';
      soundEngine.stopMusic();
      document.body.dataset.state = 'paused';
      setHud(sim.getHudSnapshot());
    } else if (sim.status === 'paused') {
      sim.status = 'playing';
      soundEngine.startMusic(getMusicMode(stage));
      document.body.dataset.state = 'playing';
      setHud(sim.getHudSnapshot());
      startLoopRef.current?.();
    }
  }, [stage]);

  // Animate white trailing boss damage drain
  useEffect(() => {
    const ratio = hud.bossMaxHp > 0 ? Math.max(0, hud.bossHp / hud.bossMaxHp) : 0;
    const id = window.setTimeout(() => setTrailingBossRatio(ratio), 260);
    return () => window.clearTimeout(id);
  }, [hud.bossHp, hud.bossMaxHp]);

  // Main Simulation + Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sim = new GameSimulation(stage, difficulty, {
      purpleScarfUnlocked,
      equippedCloak,
      performanceMode,
    });
    simRef.current = sim;
    victoryRecordedRef.current = false;
    setTrailingBossRatio(1);
    document.body.dataset.state = 'playing';
    soundEngine.startMusic(getMusicMode(stage));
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
    let lastStatus = sim.status;
    let lastHearts = sim.hearts;
    let lastStars = sim.starsCollected;
    let lastBossHp = sim.boss?.hp ?? 0;
    let lastAbilityCeil = 0;
    let lastCompanion = sim.activeCompanion;
    let lastAwakened = sim.player.awakened;
    let lastBanner = sim.awakeningBannerAr;
    let lastBossIntroKey = sim.bossIntroBanner ? sim.bossIntroBanner.nameAr : '';
    let lastHint: string | null = null;
    let lastDiscoveredLore: string | null = null;
    let rafId = 0;
    let running = false;
    const ringCirc = 2 * Math.PI * 26;
    let lastRingOffset = '';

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

      // Native Gamepad Polling
      const gpRes = pollGamepad(gpTracker);
      if (gpRes.justConnected) {
        setGamepadToast(true);
        window.setTimeout(() => setGamepadToast(false), 3200);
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

      // Last-Heart Tension subtle heartbeat pulse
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
        const nextOffset = (ringCirc * (1 - ratio)).toFixed(2);
        if (nextOffset !== lastRingOffset) {
          lastRingOffset = nextOffset;
          cooldownRingRef.current.style.strokeDashoffset = nextOffset;
        }
      }

      if (sim.newlyDiscoveredLoreId && sim.newlyDiscoveredLoreId !== lastDiscoveredLore) {
        lastDiscoveredLore = sim.newlyDiscoveredLoreId;
        onLoreDiscoveredRef.current?.(sim.newlyDiscoveredLoreId);
        const frag = LORE_FRAGMENTS[sim.newlyDiscoveredLoreId];
        if (frag) {
          setLoreToastTitle(frag.titleAr);
          if (loreToastTimerRef.current) window.clearTimeout(loreToastTimerRef.current);
          loreToastTimerRef.current = window.setTimeout(() => setLoreToastTitle(null), 3200);
        }
      }

      const curBossHp = sim.boss?.hp ?? 0;
      const curAbilityCeil = Math.ceil(sim.abilityCooldown);
      const curBossIntroKey = sim.bossIntroBanner ? sim.bossIntroBanner.nameAr : '';
      const snapHint = sim.getActiveHint();
      const stateChanged =
        currentStatus !== lastStatus ||
        sim.hearts !== lastHearts ||
        sim.starsCollected !== lastStars ||
        curBossHp !== lastBossHp ||
        curAbilityCeil !== lastAbilityCeil ||
        sim.activeCompanion !== lastCompanion ||
        sim.player.awakened !== lastAwakened ||
        sim.awakeningBannerAr !== lastBanner ||
        curBossIntroKey !== lastBossIntroKey ||
        snapHint !== lastHint;

      if (stateChanged) {
        lastStatus = currentStatus;
        lastHearts = sim.hearts;
        lastStars = sim.starsCollected;
        lastBossHp = curBossHp;
        lastAbilityCeil = curAbilityCeil;
        lastCompanion = sim.activeCompanion;
        lastAwakened = sim.player.awakened;
        lastBanner = sim.awakeningBannerAr;
        lastBossIntroKey = curBossIntroKey;
        lastHint = snapHint;

        if (currentStatus === 'victory') {
          document.body.dataset.state = 'gameover';
          soundEngine.stopMusic();
          if (!victoryRecordedRef.current) {
            victoryRecordedRef.current = true;
            onStageVictoryRef.current(sim.starsCollected, sim.companionRescued, {
              elapsedTime: sim.elapsedTime,
              damageTaken: sim.damageTaken,
              defeatedEntities: { ...sim.defeatedEntities },
            });
          }
        } else if (currentStatus === 'defeat') {
          document.body.dataset.state = 'gameover';
          soundEngine.stopMusic();
        }
        setHud(sim.getHudSnapshot());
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
      if (loreToastTimerRef.current) window.clearTimeout(loreToastTimerRef.current);
      window.removeEventListener('resize', resize);
      soundEngine.stopMusic();
    };
  }, [stage, difficulty, purpleScarfUnlocked, equippedCloak, performanceMode, runNonce, togglePause]);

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
        if (!inputRef.current.jumpHeld) {
          inputRef.current.jumpJustPressed = true;
        }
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
      const code = e.code;
      if (code === 'ArrowLeft' || code === 'KeyA') {
        inputRef.current.left = false;
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        inputRef.current.right = false;
      } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
        inputRef.current.jumpHeld = false;
      }
    };

    const onVisChange = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisChange);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [togglePause]);

  // Slide-between-thumbs handler for Bottom-Left D-Pad
  const dpadRef = useRef<HTMLDivElement | null>(null);
  const handleDpadPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = dpadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const half = rect.width / 2;
    inputRef.current.left = relX < half;
    inputRef.current.right = relX >= half;
  };
  const releaseDpad = () => {
    inputRef.current.left = false;
    inputRef.current.right = false;
  };

  // Ability radial progress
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

  const rescueCopy = (() => {
    if (stage.worldId === 2) {
      return {
        heading: 'تحرّرت رَفيف وفتحت الأبراج!',
        badge: 'تم فتح العالم الثالث: بحر الحبر!',
      };
    }
    if (stage.worldId === 3) {
      return {
        heading: 'تحرّر مِيرو وسكن الحبر!',
        badge: 'تم فتح العالم الرابع: برج الطيف والعدم!',
      };
    }
    if (stage.worldId === 4) {
      return {
        heading: 'انتصر دوت وطهّر النواة!',
        badge: 'استُعيد البارتكل الأرجواني إلى وادي ميرفا!',
      };
    }
    return {
      heading: 'تحرّر مِيف وعاد الوادي!',
      badge: 'تم فتح العالم الثاني: قلعة الصفحات!',
    };
  })();

  const touchDims = getTouchDimensions(touchSize);
  const effectiveTouchOpacity = gamepadActive
    ? Math.max(0.2, (touchOpacity / 100) * 0.45)
    : touchOpacity / 100;
  const bossMeta = getBossIntroMeta(hud.bossKind);
  const victoryMedals = evaluateStageMedals(
    stage.worldId,
    stage.stageNumber,
    hud.elapsedTime,
    hud.damageTaken
  );

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#09090B]"
      data-testid="game-view"
      data-companion={hud.activeCompanion}
      data-awakened={hud.awakened ? '1' : '0'}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        data-testid="game-canvas"
      />

      {/* Last-Heart Tension Breathing Crimson Vignette */}
      {hud.hearts === 1 && hud.status === 'playing' && (
        <div
          className="pointer-events-none fixed inset-0 z-10 animate-pulse"
          style={{
            boxShadow: 'inset 0 0 85px rgba(255, 30, 66, 0.55)',
          }}
        />
      )}

      {/* HUD Overlay (pointer-events-none globally, auto on controls) */}
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-4" dir="ltr">
        {/* TOP HUD WRAPPER */}
        <div className="flex flex-col items-stretch gap-2">
          {/* TOP HUD ROW */}
          <div className="flex items-start justify-between gap-4">
            {/* Top-Left: Hearts + MIVRA Pixel Stars */}
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#09090B]/85 px-3.5 py-2 shadow-lg">
              <div className="flex items-center gap-1" aria-label={`الأرواح ${hud.hearts} من ${hud.maxHearts}`}>
                {Array.from({ length: hud.maxHearts }, (_, i) => {
                  const full = i < hud.hearts;
                  return (
                    <svg
                      key={i}
                      viewBox="0 0 24 24"
                      className="h-5 w-5"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                        fill={full ? '#FF1E42' : 'none'}
                        stroke={full ? '#FFFFFF' : '#52525B'}
                        strokeWidth="1.8"
                      />
                    </svg>
                  );
                })}
              </div>

              <span className="h-4 w-px bg-white/15" />

              <div className="flex items-center gap-1.5" aria-label={`النجوم ${hud.starsCollected} من ${hud.totalStars}`}>
                <Star className="h-4 w-4 fill-[#FFB800] text-[#FFB800]" />
                <span className="font-mono-num text-sm font-black text-white">
                  {hud.starsCollected}/{hud.totalStars}
                </span>
              </div>
            </div>

            {/* Center: Clean Stage Title */}
            <div className="hidden rounded-xl bg-[#09090B]/70 px-3.5 py-1.5 text-xs font-bold text-zinc-300 sm:block" dir="rtl">
              {stage.worldId}-{stage.stageNumber}. {stage.titleAr}
            </div>

            {/* Top-Right: Pause Button */}
            <button
              type="button"
              tabIndex={-1}
              aria-label="إيقاف مؤقت"
              onClick={(e) => {
                e.currentTarget.blur();
                togglePause();
              }}
              className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-[#09090B]/85 text-white shadow-lg hover:bg-zinc-800 active:scale-95"
            >
              <Pause className="h-5 w-5" />
            </button>
          </div>

          {/* Hollow Knight-Style Boss Intro Banner (1.6s) */}
          {hud.bossIntroBanner && hud.status === 'playing' && (
            <div
              className="mx-auto mt-1 flex flex-col items-center rounded-2xl border bg-[#09090B]/92 px-7 py-2.5 text-center shadow-2xl"
              style={{ borderColor: `${hud.bossIntroBanner.accentHex}88` }}
              data-testid="boss-intro-banner"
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

          {/* King Null Mid-Fight Awakening Banner */}
          {hud.awakeningBannerAr && hud.status === 'playing' && (
            <div
              className={`mx-auto rounded-2xl border-2 px-5 py-2 text-center text-sm font-black shadow-xl ${
                hud.awakened
                  ? 'border-[#A855F7] bg-[#09090B]/95 text-[#C084FC]'
                  : 'border-[#FF1E42] bg-[#09090B]/95 text-[#FF1E42]'
              }`}
              dir="rtl"
            >
              {hud.awakeningBannerAr}
            </div>
          )}

          {/* Floating stage hint */}
          {hud.activeHintAr && !hud.awakeningBannerAr && !hud.bossIntroBanner && hud.status === 'playing' && (
            <div
              className="mx-auto rounded-xl border border-white/15 bg-[#09090B]/90 px-4 py-1.5 text-center text-xs font-bold text-white shadow-md"
              style={{ borderColor: `${compMeta.hex}66` }}
              dir="rtl"
            >
              {hud.activeHintAr}
            </div>
          )}

          {/* Non-blocking Lore Stone Discovery Badge */}
          {loreToastTitle && hud.status === 'playing' && (
            <div
              className="mx-auto flex items-center gap-2 rounded-xl border border-[#FFB800]/50 bg-[#09090B]/90 px-3.5 py-1 text-xs font-extrabold text-[#FFB800] shadow-md"
              dir="rtl"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>تم توثيق همسة: {loreToastTitle}</span>
            </div>
          )}

          {/* Gamepad Toast */}
          {gamepadToast && (
            <div
              className="mx-auto rounded-xl border border-[#00B87C]/50 bg-[#09090B]/90 px-3.5 py-1 text-xs font-extrabold text-[#00B87C] shadow-md"
              dir="rtl"
            >
              تم توصيل ذراع التحكم 🎮
            </div>
          )}
        </div>

        {/* BOTTOM-CENTER SEGMENTED BOSS BAR + TOUCH ZONES */}
        <div className="flex flex-col gap-3">
          {hud.bossMaxHp > 0 && hud.bossHp > 0 && (
            <div
              className="mx-auto w-full max-w-md rounded-2xl border bg-[#09090B]/92 px-4 py-2.5 shadow-2xl"
              style={{ borderColor: `${bossMeta.accentHex}66` }}
              data-testid="boss-health-bar"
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
            {/* Bottom-Left: Slide-between-thumbs Left / Right buttons */}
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

            {/* Bottom-Right: Quick Spirit Switcher + Companion Ability + Jump Button */}
            <div className="pointer-events-auto flex items-center gap-3">
              {hud.allowCompanionSwitch && (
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
              )}

              {/* Companion Spirit Radial Cooldown Button */}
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
                    ? hud.activeCompanion === 'rewrite'
                      ? {
                          borderColor: '#A855F7',
                          backgroundImage: 'linear-gradient(135deg, rgba(147, 51, 234, 0.45), rgba(192, 132, 252, 0.35))',
                          boxShadow: '0 0 22px rgba(168, 85, 247, 0.68)',
                        }
                      : {
                          borderColor: compMeta.hex,
                          backgroundColor: `${compMeta.hex}33`,
                          boxShadow: `0 0 18px ${compMeta.hex}66`,
                        }
                    : undefined
                }
                className={`relative flex ${touchDims.ability} cursor-pointer items-center justify-center rounded-full border transition-transform active:scale-95 ${
                  abilityReady
                    ? hud.activeCompanion === 'rewrite'
                      ? 'border-[#A855F7] text-white'
                      : 'text-white'
                    : 'border-white/15 bg-zinc-900/75 text-zinc-400'
                }`}
              >
                <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="4"
                  />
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
                <CompIcon
                  className="h-6 w-6"
                  style={{
                    color: abilityReady
                      ? hud.activeCompanion === 'rewrite'
                        ? '#C084FC'
                        : compMeta.hex
                      : '#A1A1AA',
                  }}
                />
                {!abilityReady && (
                  <span className="font-mono-num absolute -bottom-1 rounded bg-[#09090B] px-1 text-[10px] font-black text-white">
                    {Math.ceil(hud.abilityCooldown)}
                  </span>
                )}
              </button>

              {/* Jump Button */}
              <button
                type="button"
                tabIndex={-1}
                aria-label="قفز"
                onPointerDown={(e) => {
                  e.preventDefault();
                  if (!inputRef.current.jumpHeld) {
                    inputRef.current.jumpJustPressed = true;
                  }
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
      {hud.status === 'paused' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="إيقاف مؤقت"
        >
          <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-white/15 bg-[#121216] p-6 text-center shadow-2xl">
            <h2 className="text-2xl font-black text-white">تم إيقاف اللعب</h2>
            <p className="mt-1 text-xs text-zinc-400">
              العالم {stage.worldId} · المرحلة {stage.stageNumber}: {stage.titleAr}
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
                onClick={restartStage}
                className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-zinc-800 py-3 text-base font-bold text-white hover:bg-zinc-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>إعادة المرحلة</span>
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

      {/* VICTORY MODAL */}
      {hud.status === 'victory' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="اكتمال المرحلة"
        >
          <div className="flex w-full max-w-md flex-col items-center rounded-3xl border border-[#00B87C]/40 bg-[#121216] p-6 text-center shadow-2xl">
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={`h-8 w-8 ${
                    s <= hud.starsCollected ? 'fill-[#FFB800] text-[#FFB800]' : 'text-zinc-700'
                  }`}
                />
              ))}
            </div>

            <h2 className="mt-3 text-2xl font-black text-white">
              {hud.companionRescued ? rescueCopy.heading : 'أحسنت! اكتملت المرحلة'}
            </h2>

            {hud.companionRescued && (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#00B87C]/40 bg-[#00B87C]/15 px-3 py-1.5 text-xs font-bold text-[#00B87C]">
                <Sparkles className="h-4 w-4" />
                <span>{rescueCopy.badge}</span>
              </div>
            )}

            <div className="mt-4 grid w-full grid-cols-2 gap-3 rounded-2xl bg-zinc-900 p-3">
              <div>
                <div className="text-[11px] text-zinc-400">الزمن</div>
                <div className="font-mono-num text-lg font-black text-white">
                  {Math.round(hud.elapsedTime)}ث
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">النجوم</div>
                <div className="font-mono-num text-lg font-black text-[#FFB800]">
                  {hud.starsCollected}/{hud.totalStars}
                </div>
              </div>
            </div>

            {(victoryMedals.noDamage || victoryMedals.speedrun) && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {victoryMedals.noDamage && (
                  <span className="flex items-center gap-1.5 rounded-xl border border-[#00B87C]/40 bg-[#00B87C]/15 px-3 py-1 text-xs font-extrabold text-[#00B87C]">
                    <Shield className="h-3.5 w-3.5" />
                    <span>وسام بلا ضرر</span>
                  </span>
                )}
                {victoryMedals.speedrun && (
                  <span className="flex items-center gap-1.5 rounded-xl border border-[#2563EB]/45 bg-[#2563EB]/15 px-3 py-1 text-xs font-extrabold text-[#60A5FA]">
                    <Zap className="h-3.5 w-3.5" />
                    <span>وسام السرعة (&lt; {victoryMedals.parTime}ث)</span>
                  </span>
                )}
              </div>
            )}

            <div className="mt-5 flex w-full flex-col gap-2.5">
              {stage.worldId === 4 && stage.stageNumber === 8 ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onFinalEnding}
                  className="cursor-pointer rounded-2xl bg-[#FFB800] py-3 text-base font-black text-[#09090B] hover:opacity-95"
                >
                  عرض مشهد النهاية
                </button>
              ) : (
                hasNextStage && (
                  <button
                    type="button"
                    data-start="true"
                    onClick={onNextStage}
                    className="cursor-pointer rounded-2xl bg-[#00B87C] py-3 text-base font-black text-[#09090B] hover:opacity-95"
                  >
                    المرحلة التالية
                  </button>
                )
              )}
              <button
                type="button"
                onClick={restartStage}
                className="cursor-pointer rounded-2xl bg-zinc-800 py-2.5 text-sm font-bold text-white hover:bg-zinc-700"
              >
                إعادة المرحلة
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

      {/* DEFEAT MODAL */}
      {hud.status === 'defeat' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="خسارة المرحلة"
        >
          <div className="flex w-full max-w-sm flex-col items-center rounded-3xl border border-[#FF1E42]/40 bg-[#121216] p-6 text-center shadow-2xl">
            <h2 className="text-2xl font-black text-[#FF1E42]">نفدت الأرواح!</h2>
            <p className="mt-1 text-xs text-zinc-400">
              استخدم قدرة {compMeta.labelAr} واقفز فوق الأعداء لتجنب الضرر
            </p>

            <div className="mt-4 grid w-full grid-cols-2 gap-3 rounded-2xl bg-zinc-900 p-3">
              <div>
                <div className="text-[11px] text-zinc-400">النجوم المجموعة</div>
                <div className="font-mono-num text-lg font-black text-white">
                  {hud.starsCollected}/{hud.totalStars}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-zinc-400">الزمن</div>
                <div className="font-mono-num text-lg font-black text-white">
                  {Math.round(hud.elapsedTime)}ث
                </div>
              </div>
            </div>

            <div className="mt-5 flex w-full flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={restartStage}
                className="cursor-pointer rounded-2xl bg-[#00B87C] py-3 text-base font-black text-[#09090B] hover:opacity-95"
              >
                إعادة المحاولة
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
