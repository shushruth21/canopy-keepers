import { describe, expect, it, vi } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import { evaluateAndSyncMaturity } from '../../src/game/systems/growthSync';
import {
  LocalStorageSaveRepository,
  type StorageLike,
} from '../../src/persistence/LocalStorageSaveRepository';
import { createGameStore } from '../../src/store/gameStore';

const content = loadWhisperingWoodsMvpContent();

function createMemoryRepo() {
  const map = new Map<string, string>();
  const setSpy = vi.fn((k: string, v: string) => map.set(k, v));
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: setSpy,
    removeItem: (k) => map.delete(k),
  };
  return {
    repository: new LocalStorageSaveRepository({ content, storage }),
    setSpy,
  };
}

describe('Zustand MVP gameStore: exact-plot interactions, tool isolation, and maturity sync', () => {
  it('keeps tool selection session-only without altering authoritative gameState or persistence', () => {
    const { repository, setSpy } = createMemoryRepo();
    const store = createGameStore({ content, repository, initialNowMs: 1_000 });
    const snapshotBefore = store.getState().gameState;

    expect(store.getState().selectSeedTool('paper_birch')).toBe(true);
    expect(store.getState().selectedTool).toEqual({
      kind: 'seed',
      speciesId: 'paper_birch',
    });

    store.getState().selectWaterTool();
    expect(store.getState().selectedTool).toEqual({ kind: 'water' });

    // Authoritative gameState is untouched and localStorage was never written.
    expect(store.getState().gameState).toBe(snapshotBefore);
    expect(setSpy).not.toHaveBeenCalled();
  });

  it('acts on the exact targeted plot for litter, planting, and watering (never auto-picking another plot)', () => {
    const { repository } = createMemoryRepo();
    const store = createGameStore({ content, repository, initialNowMs: 1_000 });

    // 1. Target the SECOND litter plot specifically (ww_plot_08) — ww_plot_03 must stay uncleared
    const secondLitterId = content.litterPlotIds[1];
    if (!secondLitterId) throw new Error('Expected 2 litter plots');
    expect(store.getState().interactWithPlot(secondLitterId, 2_000)).toBe(true);
    expect(store.getState().gameState.clearedLitterPlotIds).toEqual([secondLitterId]);
    expect(store.getState().gameState.treelings).toBe(165);

    // 2. Select Paper Birch and plant specifically on ww_plot_09 (fertile_loam -> preferred!)
    store.getState().selectSeedTool('paper_birch');
    expect(store.getState().interactWithPlot('ww_plot_09', 3_000)).toBe(true);
    expect(store.getState().gameState.plantedTrees).toHaveLength(1);
    expect(store.getState().gameState.plantedTrees[0]?.plotId).toBe('ww_plot_09');
    expect(store.getState().gameState.plantedTrees[0]?.speciesId).toBe('paper_birch');
    expect(store.getState().lastStatusMessage).toContain('Ideal soil match!');
    expect(store.getState().lastPlotFeedback?.kind).toBe('planted_ideal');

    // 3. Plant Serviceberry on non-preferred upland plot ww_plot_12 -> slower soil feedback
    store.getState().selectSeedTool('serviceberry');
    expect(store.getState().interactWithPlot('ww_plot_12', 3_500)).toBe(true);
    expect(store.getState().gameState.plantedTrees[1]?.plotId).toBe('ww_plot_12');
    expect(store.getState().lastStatusMessage).toContain('grows more slowly here');
    expect(store.getState().lastPlotFeedback?.kind).toBe('planted_slow');

    // 4. Attempting to plant over an occupied plot with seed tool is rejected cleanly
    store.getState().selectSeedTool('white_oak');
    expect(store.getState().interactWithPlot('ww_plot_09', 4_000)).toBe(false);
    expect(store.getState().gameState.plantedTrees).toHaveLength(2);

    // 5. Attempting to plant an unavailable seed (0 owned) on an empty plot is rejected without auto-buying
    const treelingsBefore = store.getState().gameState.treelings;
    expect(store.getState().interactWithPlot('ww_plot_01', 4_200)).toBe(false);
    expect(store.getState().gameState.treelings).toBe(treelingsBefore);
    expect(store.getState().gameState.plantedTrees).toHaveLength(2);
    expect(store.getState().lastStatusMessage).toContain('No seeds available');

    // 6. Switch to Watering Can and water ONLY ww_plot_09 (ww_plot_12 remains unwatered)
    store.getState().selectWaterTool();
    expect(store.getState().interactWithPlot('ww_plot_09', 4_500)).toBe(true);
    expect(store.getState().gameState.plantedTrees[0]?.wateredCount).toBe(1);
    expect(store.getState().gameState.plantedTrees[1]?.wateredCount).toBe(0);

    // 7. Watering an empty plot is safely rejected
    expect(store.getState().interactWithPlot('ww_plot_01', 4_600)).toBe(false);
  });

  it('notifies selective Phaser forest subscribers only on relevant changes, ignoring unrelated updates', () => {
    const { repository } = createMemoryRepo();
    const store = createGameStore({ content, repository, initialNowMs: 1_000 });

    const plantedListener = vi.fn();
    const litterListener = vi.fn();
    const unsubPlanted = store.subscribe(
      (state) => state.gameState.plantedTrees,
      plantedListener,
    );
    const unsubLitter = store.subscribe(
      (state) => state.gameState.clearedLitterPlotIds,
      litterListener,
    );

    // Unrelated updates: tool switches, Treelings edits, seed purchases must NOT trigger forest redraws
    store.getState().selectSeedTool('paper_birch');
    store.getState().selectWaterTool();
    store.getState().earnDemoTreelings(40, 2_000);
    store.getState().buySeed('white_oak', 1, 2_100);
    expect(plantedListener).not.toHaveBeenCalled();
    expect(litterListener).not.toHaveBeenCalled();

    // Planting fires plantedListener once
    store.getState().selectSeedTool('white_oak');
    store.getState().interactWithPlot('ww_plot_01', 2_500);
    expect(plantedListener).toHaveBeenCalledTimes(1);
    expect(litterListener).not.toHaveBeenCalled();

    unsubPlanted();
    unsubLitter();
    store.getState().selectSeedTool('serviceberry');
    store.getState().interactWithPlot('ww_plot_04', 3_000);
    expect(plantedListener).toHaveBeenCalledTimes(1);
  });

  it('triggers safe one-time maturity hydration via evaluateAndSyncMaturity without duplicate payouts across repeated ticks', () => {
    const { repository } = createMemoryRepo();
    const store = createGameStore({ content, repository, initialNowMs: 0 });

    // Plant Serviceberry on fertile_loam ww_plot_04 (12s / 1.2x = 10s to mature, payout 25T)
    store.getState().selectSeedTool('serviceberry');
    expect(store.getState().interactWithPlot('ww_plot_04', 1_000)).toBe(true);

    // Tick while still growing (t = 5_000) -> does NOT call hydration
    const hydrateSpy = vi.spyOn(store.getState(), 'hydrateNow');
    const growingTick = evaluateAndSyncMaturity(store, content, 5_000);
    expect(growingTick.hasGrowingTrees).toBe(true);
    expect(growingTick.triggeredHydration).toBe(false);
    expect(growingTick.payout).toBe(0);
    expect(hydrateSpy).not.toHaveBeenCalled();

    // Tick after maturity (t = 12_000) -> triggers hydration ONCE, pays +25T
    const matureTick = evaluateAndSyncMaturity(store, content, 12_000);
    expect(matureTick.triggeredHydration).toBe(true);
    expect(matureTick.payout).toBe(25);
    expect(store.getState().gameState.treelings).toBe(175);
    expect(store.getState().gameState.plantedTrees[0]?.maturityRewardClaimed).toBe(true);

    // Repeated scene ticks after maturity -> zero hydration calls, zero duplicate payouts
    const repeatTick1 = evaluateAndSyncMaturity(store, content, 15_000);
    const repeatTick2 = evaluateAndSyncMaturity(store, content, 30_000);
    expect(repeatTick1.triggeredHydration).toBe(false);
    expect(repeatTick2.triggeredHydration).toBe(false);
    expect(store.getState().gameState.treelings).toBe(175);
  });
});
