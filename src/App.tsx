import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { LoadingScreen } from './components/LoadingScreen';
import { MainMenu } from './components/MainMenu';
import { OrientationLock } from './components/OrientationLock';
import { ParticleWipe } from './components/ParticleWipe';

const BossRushView = lazy(() =>
  import('./components/BossRushView').then((m) => ({ default: m.BossRushView }))
);
const CodexModal = lazy(() =>
  import('./components/CodexModal').then((m) => ({ default: m.CodexModal }))
);
const EndingCutscene = lazy(() =>
  import('./components/EndingCutscene').then((m) => ({ default: m.EndingCutscene }))
);
const GameView = lazy(() =>
  import('./components/GameView').then((m) => ({ default: m.GameView }))
);
const IntroStory = lazy(() =>
  import('./components/IntroStory').then((m) => ({ default: m.IntroStory }))
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal }))
);
const WorldSelect = lazy(() =>
  import('./components/WorldSelect').then((m) => ({ default: m.WorldSelect }))
);
import { getStage } from './levels/registry';
import { AppScreen, CompanionAbility, SaveProgress } from './types/game';
import {
  applyBossRushResult,
  applyStageVictory,
  createDefaultProgress,
  DIFFICULTIES,
  loadProgress,
  mergeBestiaryKills,
  recordDiscoveredLore,
  saveProgress,
} from './utils/storage';

export default function App() {
  const urlParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const autostart = urlParams?.get('autostart') === '1';
  const endingParam = urlParams?.get('ending') === '1';
  const bossRushParam = urlParams?.get('bossrush') === '1';
  const worldsParam = urlParams?.get('worlds') === '1';
  const initialWorldParam = Number(urlParams?.get('world') ?? '1');
  const initialWorld =
    autostart && initialWorldParam >= 1 && initialWorldParam <= 4 ? initialWorldParam : 1;
  const initialStageParam = Number(urlParams?.get('stage') ?? '1');
  const initialStage =
    autostart && initialStageParam >= 1 && initialStageParam <= 8 ? initialStageParam : 1;

  const initialScreen: AppScreen = autostart
    ? endingParam
      ? 'ending'
      : bossRushParam
        ? 'bossrush'
        : worldsParam
          ? 'worlds'
          : 'playing'
    : 'loading';

  const [screen, setScreen] = useState<AppScreen>(initialScreen);
  const [progress, setProgress] = useState<SaveProgress>(() => loadProgress());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [activeWorld, setActiveWorld] = useState(initialWorld);
  const [activeStage, setActiveStage] = useState(initialStage);

  const [wipeActive, setWipeActive] = useState(false);
  const pendingNavRef = useRef<(() => void) | null>(null);
  const storyReturnTargetRef = useRef<'menu' | 'playing'>('playing');

  // Keep sound engine in sync with saved preferences
  useEffect(() => {
    soundEngine.configure(
      progress.sfxEnabled,
      progress.musicEnabled,
      progress.hapticsEnabled
    );
  }, [progress.sfxEnabled, progress.musicEnabled, progress.hapticsEnabled]);

  // Mirror screen state to document.body.dataset.state & sync ambient menu music
  useEffect(() => {
    if (
      screen === 'menu' ||
      screen === 'loading' ||
      screen === 'worlds' ||
      screen === 'story' ||
      screen === 'ending'
    ) {
      document.body.dataset.state = 'title';
    }
    if (screen === 'menu' || screen === 'worlds') {
      soundEngine.playMenuMusic();
    } else if (screen === 'story' || screen === 'ending') {
      soundEngine.stopMusic(true);
    }
  }, [screen]);

  // Request immersive fullscreen & landscape lock on first user tap/click
  useEffect(() => {
    let attempted = false;
    const onFirstGesture = () => {
      soundEngine.unlock();
      if (attempted) return;
      attempted = true;
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        }
        const orient = screenOrientationLock();
        if (orient) orient.catch(() => {});
      } catch {
        // Ignore browser fullscreen/orientation restrictions
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    return () => window.removeEventListener('pointerdown', onFirstGesture);
  }, []);

  const navigateWithWipe = useCallback(
    (action: () => void) => {
      if (wipeActive) return;
      pendingNavRef.current = action;
      setWipeActive(true);
    },
    [wipeActive]
  );

  const handleWipeCovered = useCallback(() => {
    if (pendingNavRef.current) {
      pendingNavRef.current();
      pendingNavRef.current = null;
    }
  }, []);

  const handleWipeComplete = useCallback(() => {
    setWipeActive(false);
  }, []);

  const updateProgress = useCallback((next: SaveProgress) => {
    setProgress(next);
    saveProgress(next);
  }, []);

  const handleSelectStage = useCallback(
    (worldId: number, stageNum: number) => {
      setActiveWorld(worldId);
      setActiveStage(stageNum);
      if (worldId === 1 && stageNum === 1 && !progress.storySeen) {
        storyReturnTargetRef.current = 'playing';
        navigateWithWipe(() => setScreen('story'));
      } else {
        navigateWithWipe(() => setScreen('playing'));
      }
    },
    [progress.storySeen, navigateWithWipe]
  );

  const handleStoryFinish = useCallback(() => {
    const updated = { ...progress, storySeen: true };
    updateProgress(updated);
    navigateWithWipe(() => setScreen(storyReturnTargetRef.current));
  }, [progress, updateProgress, navigateWithWipe]);

  const handleStageVictory = useCallback(
    (
      stars: number,
      companionRescued: boolean,
      metrics: { elapsedTime: number; damageTaken: number; defeatedEntities: Record<string, number> }
    ) => {
      let rescued: CompanionAbility | undefined;
      if (companionRescued) {
        if (activeWorld === 1) rescued = 'miv';
        else if (activeWorld === 2) rescued = 'rafif';
        else if (activeWorld === 3) rescued = 'mero';
        else if (activeWorld === 4) rescued = 'rewrite';
      }
      setProgress((prev) => {
        const next = applyStageVictory(
          prev,
          activeWorld,
          activeStage,
          stars,
          prev.difficulty === 'hard',
          rescued,
          metrics
        );
        saveProgress(next);
        return next;
      });
    },
    [activeWorld, activeStage]
  );

  const currentStageDef = getStage(activeWorld, activeStage) ?? getStage(1, 1)!;
  const hasNextStage = Boolean(getStage(activeWorld, activeStage + 1));
  const diffConfig = DIFFICULTIES[progress.difficulty];

  return (
    <main className="relative h-full w-full overflow-hidden bg-[#09090B]">
      {screen === 'loading' && (
        <LoadingScreen onFinished={() => navigateWithWipe(() => setScreen('menu'))} />
      )}

      {screen === 'menu' && (
        <MainMenu
          settingsOpen={settingsOpen}
          bossRushUnlocked={Boolean(progress.bossRushUnlocked)}
          equippedCloak={progress.equippedCloak}
          onPlay={() => navigateWithWipe(() => setScreen('worlds'))}
          onBossRush={() => navigateWithWipe(() => setScreen('bossrush'))}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <Suspense fallback={null}>
        {screen === 'worlds' && (
          <WorldSelect
            progress={progress}
            onBack={() => navigateWithWipe(() => setScreen('menu'))}
            onSelectStage={handleSelectStage}
            onOpenCodex={() => setCodexOpen(true)}
            onStartBossRush={() => navigateWithWipe(() => setScreen('bossrush'))}
          />
        )}

        {screen === 'story' && <IntroStory onFinish={handleStoryFinish} />}

        {screen === 'ending' && (
          <EndingCutscene
            progress={progress}
            onGoToWorlds={() => navigateWithWipe(() => setScreen('worlds'))}
            onGoToMenu={() => navigateWithWipe(() => setScreen('menu'))}
          />
        )}

        {screen === 'playing' && (
          <GameView
            key={`${activeWorld}-${activeStage}`}
            stage={currentStageDef}
            difficulty={diffConfig}
            purpleScarfUnlocked={Boolean(progress.purpleScarfUnlocked)}
            equippedCloak={progress.equippedCloak}
            touchSize={progress.touchSize}
            touchOpacity={progress.touchOpacity}
            performanceMode={progress.performanceMode}
            onLoreDiscovered={(loreId) =>
              setProgress((prev) => {
                const next = recordDiscoveredLore(prev, loreId);
                saveProgress(next);
                return next;
              })
            }
            onExitToLevels={() => navigateWithWipe(() => setScreen('worlds'))}
            onStageVictory={handleStageVictory}
            hasNextStage={hasNextStage}
            onNextStage={() =>
              navigateWithWipe(() => setActiveStage((s) => s + 1))
            }
            onFinalEnding={() => navigateWithWipe(() => setScreen('ending'))}
          />
        )}

        {screen === 'bossrush' && (
          <BossRushView
            difficulty={diffConfig}
            progress={progress}
            onExitToLevels={() => navigateWithWipe(() => setScreen('worlds'))}
            onBossRushFinish={(defeatedCount, totalTimeSec, defeatedEntities) => {
              setProgress((prev) => {
                const next = applyBossRushResult(
                  prev,
                  defeatedCount >= 8,
                  defeatedCount,
                  totalTimeSec
                );
                const merged = defeatedEntities
                  ? mergeBestiaryKills(next, defeatedEntities)
                  : next;
                saveProgress(merged);
                return merged;
              });
            }}
          />
        )}

        <CodexModal
          open={codexOpen}
          progress={progress}
          onClose={() => setCodexOpen(false)}
          onSelectCloak={(cloakId) => updateProgress({ ...progress, equippedCloak: cloakId })}
        />

        <SettingsModal
          open={settingsOpen}
          progress={progress}
          onClose={() => setSettingsOpen(false)}
          onUpdateProgress={updateProgress}
          onWatchStory={() => {
            setSettingsOpen(false);
            storyReturnTargetRef.current = 'menu';
            navigateWithWipe(() => setScreen('story'));
          }}
          onResetProgress={() => {
            const fresh = createDefaultProgress();
            updateProgress(fresh);
          }}
        />
      </Suspense>

      <ParticleWipe
        active={wipeActive}
        onCovered={handleWipeCovered}
        onComplete={handleWipeComplete}
      />

      <OrientationLock />
    </main>
  );
}

function screenOrientationLock(): Promise<void> | null {
  const orient = window.screen?.orientation as unknown as {
    lock?: (mode: string) => Promise<void>;
  };
  if (orient && typeof orient.lock === 'function') {
    return orient.lock('landscape');
  }
  return null;
}
