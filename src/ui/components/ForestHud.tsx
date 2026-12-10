import { useMemo, type RefObject } from 'react';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import type {
  AnimalEligibilityResult,
  ForestEcologySnapshot,
  MvpVictoryStatus,
} from '../../simulation';
import { useGameStore } from '../../store/gameStore';

export interface ForestHudProps {
  readonly content: MvpContentBundle;
  readonly ecology: ForestEcologySnapshot;
  readonly turtleEligibility: AnimalEligibilityResult | null;
  readonly victoryStatus: MvpVictoryStatus;
  readonly isCanvasMounted: boolean;
  readonly onToggleCanvas: () => void;
  readonly onOpenMarketplace: () => void;
  readonly onOpenTrivia: () => void;
  readonly onOpenRescue: () => void;
  readonly onOpenVictory: () => void;
  readonly onRequestDemoMode: () => void;
  readonly onExitDemoMode?: () => void;
  readonly marketplaceTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly triviaTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly rescueTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly victoryTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly demoTriggerRef?: RefObject<HTMLButtonElement | null>;
  readonly resetDemoBtnRef?: RefObject<HTMLButtonElement | null>;
}

const LAYER_LABELS: Record<string, string> = {
  understory: 'Understory',
  mid: 'Mid-story',
  canopy: 'Canopy',
  emergent: 'Emergent',
};

const TIER_LABELS: Record<ForestEcologySnapshot['restorationTier'], string> = {
  damaged: 'Damaged',
  sprouting: 'Sprouting',
  restored: 'Restored',
};

/**
 * React-owned Forest Metrics HUD, Judge Demo banner, Habitat Ready alert,
 * Forest Action Bar, and modal triggers (Phase 3C.2).
 */
export function ForestHud({
  content,
  ecology,
  turtleEligibility,
  victoryStatus,
  isCanvasMounted,
  onToggleCanvas,
  onOpenMarketplace,
  onOpenTrivia,
  onOpenRescue,
  onOpenVictory,
  onRequestDemoMode,
  onExitDemoMode,
  marketplaceTriggerRef,
  triviaTriggerRef,
  rescueTriggerRef,
  victoryTriggerRef,
  demoTriggerRef,
  resetDemoBtnRef,
}: ForestHudProps) {
  const treelings = useGameStore((state) => state.gameState.treelings);
  const seedInventory = useGameStore((state) => state.gameState.seedInventory);
  const plantedCount = useGameStore((state) => state.gameState.plantedTrees.length);
  const clearedCount = useGameStore(
    (state) => state.gameState.clearedLitterPlotIds.length,
  );
  const rescuedAnimalIds = useGameStore((state) => state.gameState.rescuedAnimalIds);
  const activeMode = useGameStore((state) => state.activeMode);
  const selectedTool = useGameStore((state) => state.selectedTool);
  const lastStatusMessage = useGameStore((state) => state.lastStatusMessage);
  const selectSeedTool = useGameStore((state) => state.selectSeedTool);
  const selectWaterTool = useGameStore((state) => state.selectWaterTool);
  const resetDemoMode = useGameStore((state) => state.resetDemoMode);
  const exitDemoMode = useGameStore((state) => state.exitDemoMode);
  const resetGameState = useGameStore((state) => state.resetGameState);

  const totalPlots = content.biome.plots.length;
  const totalLitter = content.litterPlotIds.length;
  const isTurtleRescued = rescuedAnimalIds.includes('eastern_box_turtle');
  const isTurtleReadyToRescue = Boolean(turtleEligibility?.eligible && !isTurtleRescued);

  const totalOwnedSeeds = useMemo(
    () =>
      content.trees.reduce<number>(
        (sum, tree) => sum + (seedInventory[tree.speciesId] ?? 0),
        0,
      ),
    [content.trees, seedInventory],
  );

  const selectedToolSummary = useMemo(() => {
    if (selectedTool.kind === 'water') {
      return 'Watering Can (click a planted tree to hydrate)';
    }
    const species = content.treesById[selectedTool.speciesId];
    const count = seedInventory[selectedTool.speciesId] ?? 0;
    if (!species) {
      return 'No tool selected';
    }
    return count > 0
      ? `${species.commonName} Seed (${count} available)`
      : `${species.commonName} Seed (0 available — visit Marketplace)`;
  }, [selectedTool, content.treesById, seedInventory]);

  return (
    <section className="forest-hud" aria-label="Whispering Woods status and tools">
      {activeMode === 'demo' && (
        <div
          className="demo-mode-banner"
          role="region"
          aria-label="Judge Demo Mode controls"
          data-testid="demo-mode-banner"
        >
          <div className="demo-banner-text">
            <strong>Judge Demo Mode • 2× Growth</strong>
            <span>Isolated sandbox — your normal save is safely untouched.</span>
          </div>
          <div className="demo-banner-actions">
            <button
              ref={resetDemoBtnRef}
              type="button"
              className="btn btn-secondary"
              onClick={() => resetDemoMode()}
              data-testid="reset-demo-btn"
            >
              Reset Demo
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => (onExitDemoMode ? onExitDemoMode() : exitDemoMode())}
              data-testid="exit-demo-btn"
            >
              Exit Demo Mode
            </button>
          </div>
        </div>
      )}

      {isTurtleReadyToRescue && (
        <div
          className="habitat-ready-banner"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          data-testid="habitat-ready-banner"
        >
          <div>
            <strong>Habitat Ready!</strong> An Eastern Box Turtle (IUCN Vulnerable) has
            been spotted near Whispering Woods.
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={onOpenRescue}
            data-testid="banner-rescue-btn"
          >
            Meet &amp; Rescue Turtle
          </button>
        </div>
      )}

      <div className="metrics-row">
        <div className="metric-pill">
          <span className="metric-label">Treelings</span>
          <strong className="metric-value tabular-nums" data-testid="treelings-value">
            {treelings}
          </strong>
        </div>

        <div className="metric-pill">
          <span className="metric-label">Ecosystem Health (Derived)</span>
          <strong className="metric-value tabular-nums" data-testid="health-value">
            {ecology.ecosystemHealth}% • {TIER_LABELS[ecology.restorationTier]}
          </strong>
          <span className="metric-subtext tabular-nums">
            Canopy {ecology.canopyCover.score}/40 • Diversity {ecology.biodiversity.score}
            /30 • Litter {ecology.litterCleanliness.score}/20 • Vitality{' '}
            {ecology.vitality.score}/10
          </span>
        </div>

        <div className="metric-pill">
          <span className="metric-label">Forest &amp; Wildlife</span>
          <strong className="metric-value tabular-nums" data-testid="plots-value">
            Planted {plantedCount}/{totalPlots} • Litter {clearedCount}/{totalLitter}
          </strong>
          <span className="metric-subtext" data-testid="turtle-hud-status">
            Eastern Box Turtle:{' '}
            {isTurtleRescued
              ? '✓ Rescued'
              : isTurtleReadyToRescue
                ? 'Ready to Rescue!'
                : 'Habitat in progress'}
          </span>
        </div>
      </div>

      <div className="action-bar" role="toolbar" aria-label="Forest tools and activities">
        <div className="tool-group">
          {content.trees.map((species) => {
            const count = seedInventory[species.speciesId] ?? 0;
            const isSelected =
              selectedTool.kind === 'seed' &&
              selectedTool.speciesId === species.speciesId;
            const isUnavailable = count < 1;

            return (
              <button
                key={species.speciesId}
                type="button"
                className={`btn tool-btn ${isSelected ? 'tool-btn-active' : ''} ${
                  isUnavailable ? 'tool-btn-empty' : ''
                }`}
                aria-pressed={isSelected}
                aria-label={`${species.commonName} seed, ${LAYER_LABELS[species.canopyLayer] ?? species.canopyLayer}, ${count} owned${isUnavailable ? ', unavailable' : ''}`}
                data-testid={`tool-seed-${species.speciesId}`}
                onClick={() => selectSeedTool(species.speciesId)}
              >
                <span className="tool-btn-title">
                  {species.commonName}{' '}
                  <span className="tool-count tabular-nums">×{count}</span>
                </span>
                <span className="tool-btn-meta">
                  {LAYER_LABELS[species.canopyLayer] ?? species.canopyLayer} •{' '}
                  {isUnavailable ? 'None available' : `${species.growthDurationSec}s`}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            className={`btn tool-btn tool-btn-water ${
              selectedTool.kind === 'water' ? 'tool-btn-active' : ''
            }`}
            aria-pressed={selectedTool.kind === 'water'}
            aria-label="Watering Can tool, hydrate planted trees up to 2 times"
            data-testid="tool-water"
            onClick={() => selectWaterTool()}
          >
            <span className="tool-btn-title">Watering Can</span>
            <span className="tool-btn-meta">-35% growth time • Max 2×</span>
          </button>
        </div>

        <div className="utility-group">
          <button
            ref={marketplaceTriggerRef}
            type="button"
            className="btn btn-primary"
            onClick={onOpenMarketplace}
            data-testid="open-marketplace-btn"
          >
            Marketplace
          </button>
          <button
            ref={triviaTriggerRef}
            type="button"
            className="btn btn-secondary"
            onClick={onOpenTrivia}
            data-testid="open-trivia-btn"
          >
            Nature Trivia
          </button>
          <button
            ref={rescueTriggerRef}
            type="button"
            className={`btn ${isTurtleReadyToRescue ? 'btn-primary' : 'btn-ghost'}`}
            onClick={onOpenRescue}
            data-testid="open-rescue-btn"
          >
            {isTurtleRescued
              ? 'Box Turtle ✓'
              : isTurtleReadyToRescue
                ? 'Rescue Turtle!'
                : 'Turtle Habitat'}
          </button>
          {victoryStatus.isVictory && (
            <button
              ref={victoryTriggerRef}
              type="button"
              className="btn btn-secondary"
              onClick={onOpenVictory}
              data-testid="open-victory-btn"
            >
              Restoration Summary
            </button>
          )}
          {activeMode === 'normal' && (
            <button
              ref={demoTriggerRef}
              type="button"
              className="btn btn-ghost"
              onClick={onRequestDemoMode}
              data-testid="enter-demo-btn"
            >
              Judge Demo Mode
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onToggleCanvas}>
            {isCanvasMounted ? 'Hide Forest Canvas' : 'Show Forest Canvas'}
          </button>
          {activeMode === 'normal' && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => resetGameState()}
            >
              Reset Forest
            </button>
          )}
        </div>
      </div>

      <div className="status-row">
        <span className="active-tool-chip" data-testid="active-tool-indicator">
          Active Tool: <strong>{selectedToolSummary}</strong>
        </span>
        {totalOwnedSeeds === 0 && (
          <span className="no-seeds-notice" role="note" data-testid="no-seeds-notice">
            No seeds available in your satchel. Open the Marketplace to buy seeds or
            switch to the Watering Can.
          </span>
        )}
      </div>

      <p
        className="status-banner"
        role="status"
        aria-live="polite"
        aria-atomic="true"
        data-testid="status-message"
      >
        {lastStatusMessage}
      </p>
    </section>
  );
}
