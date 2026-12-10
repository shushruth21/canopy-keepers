import { useMemo } from 'react';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import {
  isPreferredSoilZone,
  MVP_MAX_WATERINGS_PER_TREE,
  type ForestEcologySnapshot,
} from '../../simulation';
import { useGameStore } from '../../store/gameStore';
import type { GrowthStage, SoilZone } from '../../types/domain';

export interface AccessiblePlotPanelProps {
  readonly content: MvpContentBundle;
  readonly ecology: ForestEcologySnapshot;
}

const ZONE_LABELS: Record<SoilZone, string> = {
  upland: 'Upland',
  fertile_loam: 'Fertile Loam',
  riparian: 'Riparian',
};

const STAGE_LABELS: Record<GrowthStage, string> = {
  0: 'Stage 0: Seed Mound',
  1: 'Stage 1: Sprout',
  2: 'Stage 2: Sapling',
  3: 'Stage 3: Mature',
};

/**
 * Keyboard & screen-reader accessible alternative to the Phaser forest canvas.
 * Synchronized with the exact same selectedTool, focusedPlotId, and interactWithPlot()
 * actions used by canvas pointer clicks, ordered strictly by static plot.tabOrder.
 */
export function AccessiblePlotPanel({ content, ecology }: AccessiblePlotPanelProps) {
  const plantedTrees = useGameStore((state) => state.gameState.plantedTrees);
  const clearedLitterPlotIds = useGameStore(
    (state) => state.gameState.clearedLitterPlotIds,
  );
  const seedInventory = useGameStore((state) => state.gameState.seedInventory);
  const selectedTool = useGameStore((state) => state.selectedTool);
  const focusedPlotId = useGameStore((state) => state.focusedPlotId);
  const setFocusedPlotId = useGameStore((state) => state.setFocusedPlotId);
  const interactWithPlot = useGameStore((state) => state.interactWithPlot);

  const orderedPlots = useMemo(
    () => [...content.biome.plots].sort((a, b) => a.tabOrder - b.tabOrder),
    [content.biome.plots],
  );

  const plantedByPlotId = useMemo(
    () => new Map(plantedTrees.map((tree) => [tree.plotId, tree])),
    [plantedTrees],
  );

  const clearedSet = useMemo(() => new Set(clearedLitterPlotIds), [clearedLitterPlotIds]);

  return (
    <section
      className="accessible-plots-panel"
      aria-labelledby="accessible-plots-heading"
    >
      <div className="accessible-plots-header">
        <h2 id="accessible-plots-heading" className="panel-heading">
          Keyboard-Accessible Forest Plots (1–12)
        </h2>
        <p className="panel-subtitle">
          Tab through plots in order and press Enter or Space to clear litter, plant your
          selected seed, or water a tree.
        </p>
      </div>

      <div className="plot-grid" role="list">
        {orderedPlots.map((plot) => {
          const isBlocked =
            plot.initialThreat === 'litter' && !clearedSet.has(plot.plotId);
          const tree = plantedByPlotId.get(plot.plotId);
          const growth = ecology.treeGrowthByPlotId[plot.plotId];
          const species = tree ? content.treesById[tree.speciesId] : undefined;
          const zoneLabel = ZONE_LABELS[plot.soilZone];
          const isFocused = focusedPlotId === plot.plotId;

          let stateSummary = 'Empty plot';
          let actionHint = '';

          if (isBlocked) {
            stateSummary = 'Blocked by litter';
            actionHint = 'Action: Clear litter (+15 Treelings)';
          } else if (tree && species) {
            const stageText = growth ? STAGE_LABELS[growth.stage] : STAGE_LABELS[0];
            const pctText = growth ? `${Math.round(growth.progress * 100)}%` : '0%';
            stateSummary = `${species.commonName} • ${stageText} (${pctText}) • Watered ${tree.wateredCount}/${MVP_MAX_WATERINGS_PER_TREE}`;

            if (selectedTool.kind === 'water') {
              actionHint =
                tree.wateredCount >= MVP_MAX_WATERINGS_PER_TREE
                  ? 'Max waterings reached (2/2)'
                  : growth?.isMature && tree.vitality >= 100
                    ? 'Already mature and hydrated'
                    : 'Action: Water tree (-35% remaining time)';
            } else {
              actionHint = 'Occupied — switch to Watering Can to hydrate';
            }
          } else {
            // Empty plot
            if (selectedTool.kind === 'water') {
              actionHint = 'Select an owned seed to plant here';
            } else {
              const chosenSpecies = content.treesById[selectedTool.speciesId];
              const owned = seedInventory[selectedTool.speciesId] ?? 0;
              if (!chosenSpecies || owned < 1) {
                actionHint = `No ${chosenSpecies?.commonName ?? 'selected'} seeds available`;
              } else {
                const ideal = isPreferredSoilZone(chosenSpecies, plot);
                actionHint = ideal
                  ? `Action: Plant ${chosenSpecies.commonName} (Ideal soil match!)`
                  : `Action: Plant ${chosenSpecies.commonName} (Grows slower here)`;
              }
            }
          }

          const ariaLabel = `Plot ${plot.tabOrder}: ${plot.label}, ${zoneLabel} soil, ${stateSummary}. ${actionHint}`;

          return (
            <div key={plot.plotId} role="listitem">
              <button
                type="button"
                className={`plot-card-btn ${isFocused ? 'plot-card-focused' : ''} ${
                  isBlocked ? 'plot-card-litter' : tree ? 'plot-card-planted' : ''
                }`}
                aria-label={ariaLabel}
                data-testid={`plot-btn-${plot.plotId}`}
                onFocus={() => setFocusedPlotId(plot.plotId)}
                onClick={() => interactWithPlot(plot.plotId)}
              >
                <div className="plot-card-top">
                  <span className="plot-card-name">
                    #{plot.tabOrder} {plot.label}
                  </span>
                  <span className={`zone-badge zone-${plot.soilZone}`}>{zoneLabel}</span>
                </div>
                <span className="plot-card-state">{stateSummary}</span>
                <span className="plot-card-action">{actionHint}</span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
