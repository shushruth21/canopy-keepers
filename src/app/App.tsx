import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadMvpMarketplaceCatalog } from '../content/data/mvpMarketplace';
import { loadNatureTriviaBank } from '../content/data/natureTriviaBank';
import { loadWhisperingWoodsMvpContent } from '../content/data/whisperingWoodsMvp';
import { PhaserGame } from '../game/PhaserGame';
import { evaluateAndSyncMaturity } from '../game/systems/growthSync';
import {
  evaluateAnimalEligibility,
  evaluateForestEcology,
  evaluateMvpVictory,
} from '../simulation';
import { useGameStore } from '../store/gameStore';
import { AccessiblePlotPanel } from '../ui/components/AccessiblePlotPanel';
import { DemoModeConfirmModal } from '../ui/components/DemoModeConfirmModal';
import { ForestHud } from '../ui/components/ForestHud';
import { MarketplaceModal } from '../ui/components/MarketplaceModal';
import { NatureTriviaModal } from '../ui/components/NatureTriviaModal';
import { TurtleRescueModal } from '../ui/components/TurtleRescueModal';
import { VictorySummaryModal } from '../ui/components/VictorySummaryModal';
import { ForestGuardianPreviewShell } from '../ui/preview/ForestGuardianPreviewShell';

const UI_GROWTH_REFRESH_MS = 500;

type ActiveModal =
  'none' | 'marketplace' | 'trivia' | 'rescue' | 'victory' | 'demo_confirm';

function isGuardianPreviewUrl(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('preview') === 'guardian';
}

/**
 * Phase 3C.2 Application Shell — Complete playable Whispering Woods MVP loop:
 * interactive forest, Marketplace, Nature Trivia, Eastern Box Turtle Rescue,
 * Victory Summary, one-time restoration milestones, and isolated 2× Judge Demo Mode.
 */
export function App() {
  const [viewMode, setViewMode] = useState<'classic_mvp' | 'guardian_preview'>(() =>
    isGuardianPreviewUrl() ? 'guardian_preview' : 'classic_mvp',
  );
  const [isCanvasMounted, setIsCanvasMounted] = useState(true);
  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [uiClockMs, setUiClockMs] = useState(() => Date.now());

  const marketplaceTriggerRef = useRef<HTMLButtonElement | null>(null);
  const triviaTriggerRef = useRef<HTMLButtonElement | null>(null);
  const rescueTriggerRef = useRef<HTMLButtonElement | null>(null);
  const victoryTriggerRef = useRef<HTMLButtonElement | null>(null);
  const demoTriggerRef = useRef<HTMLButtonElement | null>(null);
  const resetDemoBtnRef = useRef<HTMLButtonElement | null>(null);

  const content = useMemo(() => loadWhisperingWoodsMvpContent(), []);
  const marketplace = useMemo(() => loadMvpMarketplaceCatalog(content), [content]);
  const triviaBank = useMemo(() => loadNatureTriviaBank(), []);
  const boxTurtle = content.animalsById['eastern_box_turtle'] ?? null;

  const gameState = useGameStore((state) => state.gameState);
  const growthSpeedMultiplier = useGameStore((state) => state.growthSpeedMultiplier);
  const hasAnnouncedVictoryInSession = useGameStore(
    (state) => state.hasAnnouncedVictoryInSession,
  );
  const enterDemoMode = useGameStore((state) => state.enterDemoMode);
  const exitDemoMode = useGameStore((state) => state.exitDemoMode);

  useEffect(() => {
    useGameStore.getState().loadSavedGame(Date.now());
    setUiClockMs(Date.now());
  }, []);

  useEffect(() => {
    const isModalOpen = activeModal !== 'none';
    useGameStore.getState().setModalOpen(isModalOpen);
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isModalOpen ? 'hidden' : '';
    }
    return () => {
      useGameStore.getState().setModalOpen(false);
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [activeModal]);

  const evalTimeMs = Math.max(uiClockMs, gameState.lastHydratedAtMs);

  const ecology = useMemo(
    () => evaluateForestEcology(gameState, content, evalTimeMs, growthSpeedMultiplier),
    [gameState, content, evalTimeMs, growthSpeedMultiplier],
  );

  const turtleEligibility = useMemo(
    () =>
      boxTurtle
        ? evaluateAnimalEligibility(
            boxTurtle,
            gameState,
            content,
            evalTimeMs,
            growthSpeedMultiplier,
          )
        : null,
    [boxTurtle, gameState, content, evalTimeMs, growthSpeedMultiplier],
  );

  const victoryStatus = useMemo(
    () => evaluateMvpVictory(gameState, content, evalTimeMs, growthSpeedMultiplier),
    [gameState, content, evalTimeMs, growthSpeedMultiplier],
  );

  // Trigger Victory Summary automatically once per play session when victory is first reached.
  useEffect(() => {
    if (victoryStatus.isVictory && !hasAnnouncedVictoryInSession) {
      useGameStore.getState().markVictoryAnnounced();
      setActiveModal('victory');
    }
  }, [victoryStatus.isVictory, hasAnnouncedVictoryInSession]);

  const hasGrowingTrees = useMemo(
    () =>
      Object.values(ecology.treeGrowthByPlotId).some((growth) => !growth.isMature) ||
      gameState.plantedTrees.some((tree) => !tree.maturityRewardClaimed),
    [ecology.treeGrowthByPlotId, gameState.plantedTrees],
  );

  useEffect(() => {
    if (!hasGrowingTrees) {
      return;
    }

    const tick = () => {
      const now = Date.now();
      evaluateAndSyncMaturity(useGameStore, content, now);
      setUiClockMs(now);
    };

    const timerId = window.setInterval(tick, UI_GROWTH_REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [hasGrowingTrees, content]);

  const closeModalAndFocus = useCallback(
    (ref?: React.RefObject<HTMLButtonElement | null>) => {
      setActiveModal('none');
      if (ref) {
        window.requestAnimationFrame(() => {
          ref.current?.focus();
        });
      }
    },
    [],
  );

  const handleConfirmEnterDemo = useCallback(() => {
    enterDemoMode(Date.now());
    setUiClockMs(Date.now());
    setActiveModal('none');
    window.requestAnimationFrame(() => {
      resetDemoBtnRef.current?.focus();
    });
  }, [enterDemoMode]);

  const handleExitDemo = useCallback(() => {
    exitDemoMode(Date.now());
    setUiClockMs(Date.now());
    window.requestAnimationFrame(() => {
      demoTriggerRef.current?.focus();
    });
  }, [exitDemoMode]);

  const handleCloseVictory = useCallback(() => {
    setActiveModal('none');
    window.requestAnimationFrame(() => {
      (victoryTriggerRef.current ?? rescueTriggerRef.current)?.focus();
    });
  }, []);

  const isAnyModalOpen = activeModal !== 'none';

  const handleOpenGuardianPreview = useCallback(() => {
    setActiveModal('none');
    setViewMode('guardian_preview');
  }, []);

  const handleExitGuardianPreview = useCallback(() => {
    setViewMode('classic_mvp');
  }, []);

  if (viewMode === 'guardian_preview') {
    return <ForestGuardianPreviewShell onExitToClassicMvp={handleExitGuardianPreview} />;
  }

  return (
    <div className="app-shell">
      <div className="app-content-shell" aria-hidden={isAnyModalOpen}>
        <a href="#accessible-plots-heading" className="skip-link">
          Skip to keyboard-accessible forest plots
        </a>

        <header className="app-header">
          <div>
            <span className="phase-badge">
              Educational Forest Restoration Game • Whispering Woods
            </span>
            <h1 className="app-title">Canopy Keepers</h1>
          </div>
          <div className="header-right-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleOpenGuardianPreview}
              data-testid="enter-guardian-preview-btn"
            >
              ✨ Forest Guardian Preview
            </button>
            <div className="content-check-pill" title={content.biome.sourceRef}>
              <strong>{content.biome.name}</strong> • {content.biome.ecosystemType}
            </div>
          </div>
        </header>

        <main className="app-main">
          <ForestHud
            content={content}
            ecology={ecology}
            turtleEligibility={turtleEligibility}
            victoryStatus={victoryStatus}
            isCanvasMounted={isCanvasMounted}
            onToggleCanvas={() => setIsCanvasMounted((prev) => !prev)}
            onOpenMarketplace={() => setActiveModal('marketplace')}
            onOpenTrivia={() => setActiveModal('trivia')}
            onOpenRescue={() => setActiveModal('rescue')}
            onOpenVictory={() => setActiveModal('victory')}
            onRequestDemoMode={() => setActiveModal('demo_confirm')}
            onExitDemoMode={handleExitDemo}
            marketplaceTriggerRef={marketplaceTriggerRef}
            triviaTriggerRef={triviaTriggerRef}
            rescueTriggerRef={rescueTriggerRef}
            victoryTriggerRef={victoryTriggerRef}
            demoTriggerRef={demoTriggerRef}
            resetDemoBtnRef={resetDemoBtnRef}
          />

          <p id="forest-canvas-instructions" className="canvas-instructions">
            Click any plot on the Whispering Woods diorama to clear litter, plant your
            selected seed, or water a growing tree—or use the keyboard-accessible plot
            list below.
          </p>

          <div className="canvas-frame">
            {isCanvasMounted ? (
              <PhaserGame />
            ) : (
              <div className="canvas-unmounted-placeholder" role="status">
                Forest canvas hidden. Use the keyboard-accessible plot list below or press{' '}
                <strong>Show Forest Canvas</strong> to remount the diorama.
              </div>
            )}
          </div>

          <AccessiblePlotPanel content={content} ecology={ecology} />
        </main>
      </div>

      <MarketplaceModal
        isOpen={activeModal === 'marketplace'}
        content={content}
        marketplace={marketplace}
        onClose={() => closeModalAndFocus(marketplaceTriggerRef)}
      />

      <NatureTriviaModal
        isOpen={activeModal === 'trivia'}
        questionBank={triviaBank}
        onClose={() => closeModalAndFocus(triviaTriggerRef)}
      />

      {boxTurtle && turtleEligibility && (
        <TurtleRescueModal
          isOpen={activeModal === 'rescue'}
          animal={boxTurtle}
          content={content}
          eligibility={turtleEligibility}
          onClose={() => closeModalAndFocus(rescueTriggerRef)}
        />
      )}

      <VictorySummaryModal
        isOpen={activeModal === 'victory'}
        content={content}
        ecology={ecology}
        onClose={handleCloseVictory}
      />

      <DemoModeConfirmModal
        isOpen={activeModal === 'demo_confirm'}
        onConfirm={handleConfirmEnterDemo}
        onCancel={() => closeModalAndFocus(demoTriggerRef)}
      />
    </div>
  );
}
