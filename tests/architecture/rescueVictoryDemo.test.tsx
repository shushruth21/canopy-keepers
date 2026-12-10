import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import { InMemoryDemoRepository } from '../../src/persistence/InMemoryDemoRepository';
import {
  DEFAULT_LOCAL_SAVE_KEY,
  LocalStorageSaveRepository,
  type StorageLike,
} from '../../src/persistence/LocalStorageSaveRepository';
import { createSaveEnvelope } from '../../src/persistence/loadOrHydrateSave';
import {
  createInitialMvpState,
  evaluateAnimalEligibility,
  evaluateForestEcology,
} from '../../src/simulation';
import { createGameStore, useGameStore } from '../../src/store/gameStore';
import { DemoModeConfirmModal } from '../../src/ui/components/DemoModeConfirmModal';
import { TurtleRescueModal } from '../../src/ui/components/TurtleRescueModal';
import { VictorySummaryModal } from '../../src/ui/components/VictorySummaryModal';

// Mock PhaserGame inside App integration test so we can verify modal input-lock state cleanly in jsdom
vi.mock('../../src/game/PhaserGame', () => ({
  PhaserGame: () => <div data-testid="mock-phaser-canvas" />,
}));
vi.mock('../../src/game/GuardianPreviewCanvas', () => ({
  GuardianPreviewCanvas: () => <div data-testid="mock-guardian-canvas" />,
}));

import { App } from '../../src/app/App';

const content = loadWhisperingWoodsMvpContent();

function createTrackedStorage() {
  const map = new Map<string, string>();
  const setSpy = vi.fn((k: string, v: string) => map.set(k, v));
  const removeSpy = vi.fn((k: string) => map.delete(k));
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: setSpy,
    removeItem: removeSpy,
  };
  return { map, storage, setSpy, removeSpy };
}

/**
 * Brings a store cleanly to a Box-Turtle-ready (and optionally >= 80% victorious) state using
 * real store actions only.
 */
function advanceStoreToRescueReady(
  store: ReturnType<typeof createGameStore>,
  options: { reach80Percent?: boolean } = {},
) {
  store.getState().earnDemoTreelings(700, 500);
  for (const litterId of content.litterPlotIds) {
    expect(store.getState().interactWithPlot(litterId, 1_000)).toBe(true);
  }

  expect(store.getState().buySeed('white_oak', 2, 1_100)).toBe(true);
  if (options.reach80Percent) {
    expect(store.getState().buySeed('serviceberry', 2, 1_200)).toBe(true);
    expect(store.getState().buySeed('paper_birch', 2, 1_300)).toBe(true);
  }

  const placements: Array<{
    plotId: string;
    speciesId: 'serviceberry' | 'paper_birch' | 'white_oak';
  }> = options.reach80Percent
    ? [
        { plotId: 'ww_plot_01', speciesId: 'white_oak' },
        { plotId: 'ww_plot_02', speciesId: 'white_oak' },
        { plotId: 'ww_plot_04', speciesId: 'serviceberry' },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch' },
        { plotId: 'ww_plot_06', speciesId: 'serviceberry' },
        { plotId: 'ww_plot_07', speciesId: 'paper_birch' },
        { plotId: 'ww_plot_09', speciesId: 'paper_birch' },
        { plotId: 'ww_plot_10', speciesId: 'serviceberry' },
      ]
    : [
        { plotId: 'ww_plot_04', speciesId: 'serviceberry' },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch' },
        { plotId: 'ww_plot_01', speciesId: 'white_oak' },
      ];

  for (const p of placements) {
    store.getState().selectSeedTool(p.speciesId);
    expect(store.getState().interactWithPlot(p.plotId, 2_000)).toBe(true);
    store.getState().selectWaterTool();
    expect(store.getState().interactWithPlot(p.plotId, 2_100)).toBe(true);
  }

  store.getState().hydrateNow(60_000);
}

describe('Phase 3C.2 Store, Persistence, Demo Isolation & Accessible Modal Flows', () => {
  beforeEach(() => {
    useGameStore.getState().resetGameState(1_000);
  });

  afterEach(() => {
    cleanup();
  });

  it('persists Eastern Box Turtle rescue & claimed milestones and prevents duplicate payouts or victory re-announcement on reload', () => {
    const { storage, map } = createTrackedStorage();
    const repository = new LocalStorageSaveRepository({ content, storage });
    const store = createGameStore({ content, repository, initialNowMs: 0 });

    advanceStoreToRescueReady(store, { reach80Percent: true });

    const balanceBeforeRescue = store.getState().gameState.treelings;
    expect(store.getState().rescueWildlife('eastern_box_turtle', 61_000)).toBe(true);
    expect(store.getState().gameState.rescuedAnimalIds).toEqual(['eastern_box_turtle']);
    expect(store.getState().gameState.treelings).toBe(balanceBeforeRescue + 75);

    // Duplicate rescue attempt via store is rejected cleanly
    expect(store.getState().rescueWildlife('eastern_box_turtle', 62_000)).toBe(false);
    expect(store.getState().gameState.treelings).toBe(balanceBeforeRescue + 75);

    // Persisted JSON must NOT include derived eligibility or health fields
    const rawSaved = map.get(DEFAULT_LOCAL_SAVE_KEY);
    if (!rawSaved) throw new Error('Expected saved JSON in storage');
    expect(rawSaved).not.toContain('ecosystemHealth');
    expect(rawSaved).not.toContain('isEligible');
    expect(rawSaved).toContain('eastern_box_turtle');
    expect(rawSaved).toContain('health_80');

    // Simulate a fresh page reload into a new store instance
    const reloadedStore = createGameStore({ content, repository, initialNowMs: 90_000 });
    reloadedStore.getState().loadSavedGame(90_000);

    expect(reloadedStore.getState().gameState.rescuedAnimalIds).toEqual([
      'eastern_box_turtle',
    ]);
    expect(reloadedStore.getState().gameState.claimedMilestoneIds).toEqual([
      'health_25',
      'health_50',
      'health_80',
    ]);
    expect(reloadedStore.getState().gameState.treelings).toBe(balanceBeforeRescue + 75);
    // Already-victorious save pre-marks Victory as announced so reload does NOT re-pop the modal
    expect(reloadedStore.getState().hasAnnouncedVictoryInSession).toBe(true);
  });

  it('rejects saves containing duplicate claimedMilestoneIds safely', () => {
    const { storage } = createTrackedStorage();
    const repository = new LocalStorageSaveRepository({ content, storage });
    const valid = createSaveEnvelope(
      createInitialMvpState(content, 1_000),
      1_000,
      'normal',
    );

    storage.setItem(
      DEFAULT_LOCAL_SAVE_KEY,
      JSON.stringify({
        ...valid,
        payload: {
          ...valid.payload,
          claimedMilestoneIds: ['health_25', 'health_25'],
        },
      }),
    );

    expect(repository.load()).toMatchObject({ ok: false, error: 'CORRUPTED_DATA' });
  });

  it('keeps Judge Demo Mode strictly isolated via InMemoryDemoRepository with 2× growth and untouched normal save', () => {
    const { storage, map, setSpy, removeSpy } = createTrackedStorage();
    const normalRepository = new LocalStorageSaveRepository({ content, storage });
    const demoRepository = new InMemoryDemoRepository(content);
    const store = createGameStore({
      content,
      repository: normalRepository,
      demoRepository,
      initialNowMs: 1_000,
    });

    // Make real progress in Normal Mode and capture exact serialized save
    expect(store.getState().interactWithPlot('ww_plot_03', 1_500)).toBe(true);
    store.getState().selectSeedTool('serviceberry');
    expect(store.getState().interactWithPlot('ww_plot_04', 2_000)).toBe(true);
    const savedNormalBeforeDemo = map.get(DEFAULT_LOCAL_SAVE_KEY);
    if (!savedNormalBeforeDemo)
      throw new Error('Expected normal save before entering Demo');

    setSpy.mockClear();
    removeSpy.mockClear();

    // Enter Judge Demo Mode -> starts with exact locked fresh MVP state at 2× growth
    store.getState().enterDemoMode(10_000);
    expect(store.getState().activeMode).toBe('demo');
    expect(store.getState().growthSpeedMultiplier).toBe(2);
    expect(store.getState().gameState.treelings).toBe(150);
    expect(store.getState().gameState.seedInventory).toEqual({
      serviceberry: 1,
      paper_birch: 1,
      white_oak: 0,
    });
    expect(store.getState().gameState.plantedTrees).toHaveLength(0);
    expect(store.getState().gameState.clearedLitterPlotIds).toHaveLength(0);

    // Perform actions inside Demo Mode (clear litter, plant Serviceberry, hydrate after 5s -> matures at 2× speed!)
    expect(store.getState().interactWithPlot('ww_plot_08', 11_000)).toBe(true);
    store.getState().selectSeedTool('serviceberry');
    expect(store.getState().interactWithPlot('ww_plot_04', 12_000)).toBe(true);
    // 5 seconds later (t = 17_000), Serviceberry on fertile_loam (12s / 1.2 / 2 = 5s) is mature!
    // Also health reaches 33% -> crosses 25% milestone (+50T), total = +25T + +50T = 75T!
    const demoPayout = store.getState().hydrateNow(17_000);
    expect(demoPayout).toBe(75);
    expect(store.getState().gameState.plantedTrees[0]?.maturityRewardClaimed).toBe(true);

    // Reset Demo Mode -> resets ONLY demo state back to fresh 150T MVP start
    store.getState().resetDemoMode(20_000);
    expect(store.getState().activeMode).toBe('demo');
    expect(store.getState().growthSpeedMultiplier).toBe(2);
    expect(store.getState().gameState.treelings).toBe(150);
    expect(store.getState().gameState.plantedTrees).toHaveLength(0);
    expect(store.getState().gameState.clearedLitterPlotIds).toHaveLength(0);

    // Normal storage MUST STILL have zero writes or clears before exiting Demo Mode!
    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
    expect(map.get(DEFAULT_LOCAL_SAVE_KEY)).toBe(savedNormalBeforeDemo);

    // Exit Demo Mode -> restores normal saved game cleanly
    store.getState().exitDemoMode(25_000);
    expect(store.getState().activeMode).toBe('normal');
    expect(store.getState().growthSpeedMultiplier).toBe(1);
    expect(store.getState().gameState.clearedLitterPlotIds).toEqual(['ww_plot_03']);
    expect(store.getState().gameState.plantedTrees).toHaveLength(1);
    expect(store.getState().gameState.plantedTrees[0]?.plotId).toBe('ww_plot_04');
  });

  it('never writes to localStorage during Demo Mode entry, marketplace, actions, or reset', () => {
    const { storage, setSpy, removeSpy } = createTrackedStorage();
    const normalRepository = new LocalStorageSaveRepository({ content, storage });
    const demoRepository = new InMemoryDemoRepository(content);
    const store = createGameStore({
      content,
      repository: normalRepository,
      demoRepository,
      initialNowMs: 1_000,
    });

    setSpy.mockClear();
    removeSpy.mockClear();

    store.getState().enterDemoMode(2_000);
    store.getState().interactWithPlot('ww_plot_03', 2_500);
    store.getState().selectSeedTool('serviceberry');
    store.getState().interactWithPlot('ww_plot_04', 3_000);
    store.getState().buySeedBundle('woodland_diversity_bundle', 3_200);
    store.getState().hydrateNow(10_000);
    store.getState().resetDemoMode(11_000);

    expect(setSpy).not.toHaveBeenCalled();
    expect(removeSpy).not.toHaveBeenCalled();
  });

  it('enforces accessible checklist confirmation, real +75T release, and Escape close in TurtleRescueModal', () => {
    advanceStoreToRescueReady(useGameStore);
    const onClose = vi.fn();

    const state = useGameStore.getState().gameState;
    const balanceBefore = state.treelings;
    const turtle = content.animalsById['eastern_box_turtle'];
    if (!turtle) throw new Error('Expected Eastern Box Turtle in MVP content');
    const eligibility = evaluateAnimalEligibility(turtle, state, content, 60_000);

    render(
      <TurtleRescueModal
        isOpen={true}
        animal={turtle}
        content={content}
        eligibility={eligibility}
        onClose={onClose}
      />,
    );

    // Displays scientific name, IUCN VU badge, ecological role, and cited fact
    expect(screen.getAllByText(/Terrapene carolina/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByTestId('iucn-status-badge').textContent).toContain(
      'IUCN Red List: Vulnerable (VU)',
    );

    // Release button is disabled until the checklist confirmation checkbox is checked
    const releaseBtn = screen.getByTestId('release-turtle-btn') as HTMLButtonElement;
    expect(releaseBtn.disabled).toBe(true);

    fireEvent.click(screen.getByTestId('confirm-habitat-checkbox'));
    expect(releaseBtn.disabled).toBe(false);

    fireEvent.click(releaseBtn);
    expect(useGameStore.getState().gameState.rescuedAnimalIds).toEqual([
      'eastern_box_turtle',
    ]);
    expect(useGameStore.getState().gameState.treelings).toBe(balanceBefore + 75);

    // Escape closes the dialog cleanly
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders VictorySummaryModal with full breakdown and DemoModeConfirmModal with Escape cancel', () => {
    advanceStoreToRescueReady(useGameStore, { reach80Percent: true });
    useGameStore.getState().rescueWildlife('eastern_box_turtle', 61_000);

    const state = useGameStore.getState().gameState;
    const ecology = evaluateForestEcology(state, content, 61_000);
    const onClose = vi.fn();

    render(
      <VictorySummaryModal
        isOpen={true}
        content={content}
        ecology={ecology}
        onClose={onClose}
      />,
    );

    expect(screen.getByText('Whispering Woods Restored!')).toBeTruthy();
    expect(screen.getByText(/Eastern Box Turtle/i)).toBeTruthy();
    fireEvent.click(screen.getByTestId('victory-continue-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);

    cleanup();

    const onConfirmDemo = vi.fn();
    const onCancelDemo = vi.fn();
    render(
      <DemoModeConfirmModal
        isOpen={true}
        onConfirm={onConfirmDemo}
        onCancel={onCancelDemo}
      />,
    );
    expect(screen.getAllByText(/2×/i).length).toBeGreaterThanOrEqual(1);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCancelDemo).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('confirm-enter-demo-btn'));
    expect(onConfirmDemo).toHaveBeenCalledTimes(1);
  });

  it('locks Phaser pointer input (isModalOpen) for Rescue, Demo Confirm, and Victory modals and announces Victory once per session', async () => {
    render(<App />);
    expect(useGameStore.getState().isModalOpen).toBe(false);

    // 1. Open Turtle Habitat modal -> isModalOpen must become true
    fireEvent.click(screen.getByTestId('open-rescue-btn'));
    expect(screen.getByTestId('rescue-modal')).toBeTruthy();
    expect(useGameStore.getState().isModalOpen).toBe(true);

    // Close via Escape -> isModalOpen returns to false
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('rescue-modal')).toBeNull();
    expect(useGameStore.getState().isModalOpen).toBe(false);

    // 2. Open Judge Demo Mode confirm modal -> isModalOpen must become true
    fireEvent.click(screen.getByTestId('enter-demo-btn'));
    expect(screen.getByTestId('demo-confirm-modal')).toBeTruthy();
    expect(useGameStore.getState().isModalOpen).toBe(true);

    // Confirm entering Demo Mode -> closes modal, shows Judge Demo Mode banner, unlocks canvas
    fireEvent.click(screen.getByTestId('confirm-enter-demo-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('demo-mode-banner')).toBeTruthy();
    });
    expect(useGameStore.getState().isModalOpen).toBe(false);
    expect(useGameStore.getState().activeMode).toBe('demo');
    expect(useGameStore.getState().growthSpeedMultiplier).toBe(2);

    // Exit Demo Mode cleanly restores Normal Mode
    fireEvent.click(screen.getByTestId('exit-demo-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('demo-mode-banner')).toBeNull();
    });
    expect(useGameStore.getState().activeMode).toBe('normal');

    // 3. Achieve Victory (>= 80% + rescue) -> Victory modal auto-opens ONCE and locks Phaser input
    advanceStoreToRescueReady(useGameStore, { reach80Percent: true });
    useGameStore.getState().rescueWildlife('eastern_box_turtle', 61_000);

    await waitFor(() => {
      expect(screen.getByTestId('victory-modal')).toBeTruthy();
    });
    expect(useGameStore.getState().isModalOpen).toBe(true);
    expect(useGameStore.getState().hasAnnouncedVictoryInSession).toBe(true);

    // Closing Victory unlocks canvas and does NOT re-trigger on further actions in same session
    fireEvent.click(screen.getByTestId('victory-continue-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('victory-modal')).toBeNull();
    });
    expect(useGameStore.getState().isModalOpen).toBe(false);
    useGameStore.getState().selectWaterTool();
    expect(screen.queryByTestId('victory-modal')).toBeNull();
  });
});
