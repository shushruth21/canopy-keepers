import { useMemo, useRef } from 'react';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import type { ForestEcologySnapshot } from '../../simulation';
import { useGameStore } from '../../store/gameStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export interface VictorySummaryModalProps {
  readonly isOpen: boolean;
  readonly content: MvpContentBundle;
  readonly ecology: ForestEcologySnapshot;
  readonly onClose: () => void;
}

/**
 * Accessible MVP Victory Summary modal (Phase 3C.2).
 * Shown once per session when Ecosystem Health >= 80% AND Eastern Box Turtle is rescued.
 * Does NOT add arbitrary bonus Treelings beyond the 80% milestone (+200T) and rescue (+75T).
 */
export function VictorySummaryModal({
  isOpen,
  content,
  ecology,
  onClose,
}: VictorySummaryModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const continueButtonRef = useRef<HTMLButtonElement | null>(null);

  const gameState = useGameStore((state) => state.gameState);
  const activeMode = useGameStore((state) => state.activeMode);
  const resetGameState = useGameStore((state) => state.resetGameState);

  useDialogAccessibility(isOpen, dialogRef, continueButtonRef, onClose);

  const speciesCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const species of content.trees) {
      counts[species.speciesId] = 0;
    }
    for (const tree of gameState.plantedTrees) {
      counts[tree.speciesId] = (counts[tree.speciesId] ?? 0) + 1;
    }
    return counts;
  }, [content.trees, gameState.plantedTrees]);

  if (!isOpen) {
    return null;
  }

  const handleRestart = () => {
    resetGameState();
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      data-testid="victory-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="victory-modal-title"
        aria-describedby="victory-takeaway-note"
        data-testid="victory-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Ecosystem Restoration Milestone Achieved
              {activeMode === 'demo' ? ' • Judge Demo Mode' : ''}
            </span>
            <h2 id="victory-modal-title" className="modal-title">
              Whispering Woods Restored!
            </h2>
          </div>
        </div>

        <div className="victory-stats-grid">
          <div className="victory-stat-card">
            <span className="metric-label">Final Ecosystem Health</span>
            <strong className="metric-value tabular-nums" data-testid="victory-health">
              {ecology.ecosystemHealth}% (Restored)
            </strong>
            <span className="metric-subtext tabular-nums">
              Canopy {ecology.canopyCover.score}/40 • Diversity{' '}
              {ecology.biodiversity.score}/30 • Litter {ecology.litterCleanliness.score}
              /20 • Vitality {ecology.vitality.score}/10
            </span>
          </div>

          <div className="victory-stat-card">
            <span className="metric-label">Total Treelings</span>
            <strong className="metric-value tabular-nums" data-testid="victory-treelings">
              {gameState.treelings} Treelings
            </strong>
            <span className="metric-subtext">
              Litter Cleared: {ecology.litterCleanliness.clearedCount}/
              {ecology.litterCleanliness.totalCount}
            </span>
          </div>
        </div>

        <div className="victory-section">
          <h3 className="checklist-heading">Native Trees Planted by Species</h3>
          <ul className="victory-species-list">
            {content.trees.map((species) => (
              <li key={species.speciesId} className="tabular-nums">
                <strong>{species.commonName}</strong> ({species.canopyLayer}):{' '}
                {speciesCounts[species.speciesId] ?? 0} planted
              </li>
            ))}
          </ul>
        </div>

        <div className="victory-section victory-turtle-confirm">
          <strong>✓ Wildlife Rescued:</strong> Eastern Box Turtle (
          <em>Terrapene carolina</em>, IUCN Vulnerable) has safely returned to its
          restored woodland home.
        </div>

        <div id="victory-takeaway-note" className="victory-takeaway">
          <strong>Key Ecological Takeaway:</strong> Planting just one tree species caps a
          forest below 80% health. By cleaning litter and combining understory
          Serviceberry, mid-story Paper Birch, and canopy White Oak, you rebuilt the
          layered biodiversity that real woodland wildlife need to survive.
        </div>

        <div className="victory-actions">
          <button
            ref={continueButtonRef}
            type="button"
            className="btn btn-primary"
            onClick={onClose}
            data-testid="victory-continue-btn"
          >
            Continue Exploring
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={handleRestart}
            data-testid="victory-restart-btn"
          >
            {activeMode === 'demo' ? 'Reset Demo' : 'Restart Forest'}
          </button>
        </div>
      </div>
    </div>
  );
}
