import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  evaluateAnimalEligibility,
  evaluateForestEcology,
  evaluateMvpVictory,
} from '../../src/simulation';
import { useGameStore } from '../../src/store/gameStore';
import { AccessiblePlotPanel } from '../../src/ui/components/AccessiblePlotPanel';
import { ForestHud } from '../../src/ui/components/ForestHud';

const content = loadWhisperingWoodsMvpContent();

function TestForestUiHarness() {
  const gameState = useGameStore((state) => state.gameState);
  const growthSpeedMultiplier = useGameStore((state) => state.growthSpeedMultiplier);
  const ecology = evaluateForestEcology(
    gameState,
    content,
    gameState.lastHydratedAtMs,
    growthSpeedMultiplier,
  );
  const turtle = content.animalsById['eastern_box_turtle'];
  if (!turtle) throw new Error('Expected Eastern Box Turtle in MVP content');
  const turtleEligibility = evaluateAnimalEligibility(
    turtle,
    gameState,
    content,
    gameState.lastHydratedAtMs,
    growthSpeedMultiplier,
  );
  const victoryStatus = evaluateMvpVictory(
    gameState,
    content,
    gameState.lastHydratedAtMs,
    growthSpeedMultiplier,
  );

  return (
    <>
      <ForestHud
        content={content}
        ecology={ecology}
        turtleEligibility={turtleEligibility}
        victoryStatus={victoryStatus}
        isCanvasMounted={true}
        onToggleCanvas={vi.fn()}
        onOpenMarketplace={vi.fn()}
        onOpenTrivia={vi.fn()}
        onOpenRescue={vi.fn()}
        onOpenVictory={vi.fn()}
        onRequestDemoMode={vi.fn()}
      />
      <AccessiblePlotPanel content={content} ecology={ecology} />
    </>
  );
}

describe('ForestHud & AccessiblePlotPanel keyboard/screen-reader integration', () => {
  beforeEach(() => {
    useGameStore.getState().resetGameState(1_000);
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all 12 plots in static tabOrder and exposes clear accessible labels without developer cheat buttons', () => {
    render(<TestForestUiHarness />);

    // Developer "Earn Treelings" button must NOT be present in player UI
    expect(screen.queryByRole('button', { name: /Earn \+40/i })).toBeNull();

    // All 12 plot buttons appear in exact tabOrder 1..12
    const plotButtons = screen
      .getAllByRole('button')
      .filter((btn) => btn.getAttribute('data-testid')?.startsWith('plot-btn-'));

    expect(plotButtons).toHaveLength(12);
    plotButtons.forEach((button, index) => {
      expect(button.getAttribute('aria-label')).toContain(`Plot ${index + 1}:`);
    });
  });

  it('executes exact clear, plant, soil-match feedback, watering, and empty-satchel messaging via accessible plot controls', () => {
    render(<TestForestUiHarness />);

    // 1. Focus & activate litter plot #3 (ww_plot_03) -> clears that exact plot
    const litterPlotBtn = screen.getByTestId('plot-btn-ww_plot_03');
    fireEvent.focus(litterPlotBtn);
    expect(useGameStore.getState().focusedPlotId).toBe('ww_plot_03');

    fireEvent.click(litterPlotBtn);
    expect(useGameStore.getState().gameState.clearedLitterPlotIds).toEqual([
      'ww_plot_03',
    ]);
    expect(screen.getByTestId('treelings-value').textContent).toBe('165');

    // 2. Select Serviceberry (1 owned) and plant on fertile_loam ww_plot_04 -> Ideal soil match!
    fireEvent.click(screen.getByTestId('tool-seed-serviceberry'));
    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_04'));
    expect(useGameStore.getState().gameState.plantedTrees).toHaveLength(1);
    expect(useGameStore.getState().gameState.plantedTrees[0]?.plotId).toBe('ww_plot_04');
    expect(screen.getByTestId('status-message').textContent).toContain(
      'Ideal soil match!',
    );

    // 3. Select Paper Birch (1 owned) and plant on upland ww_plot_01 -> slower soil message
    fireEvent.click(screen.getByTestId('tool-seed-paper_birch'));
    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_01'));
    expect(useGameStore.getState().gameState.plantedTrees).toHaveLength(2);
    expect(screen.getByTestId('status-message').textContent).toContain(
      'grows more slowly here',
    );

    // 4. Both starter seeds are now used -> clear "No seeds available" notice appears without auto-buying
    expect(screen.getByTestId('no-seeds-notice').textContent).toContain(
      'No seeds available',
    );
    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_02'));
    expect(useGameStore.getState().gameState.plantedTrees).toHaveLength(2);
    expect(useGameStore.getState().gameState.treelings).toBe(165);

    // 5. Switch to Watering Can and water exact plot ww_plot_04 twice; 3rd click rejected safely
    fireEvent.click(screen.getByTestId('tool-water'));
    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_04'));
    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_04'));
    expect(useGameStore.getState().gameState.plantedTrees[0]?.wateredCount).toBe(2);

    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_04'));
    expect(useGameStore.getState().gameState.plantedTrees[0]?.wateredCount).toBe(2);
    expect(screen.getByTestId('status-message').textContent).toContain('maximum of 2');
  });
});
