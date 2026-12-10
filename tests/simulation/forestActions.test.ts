import { describe, expect, it } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  clearLitter,
  createInitialMvpState,
  evaluatePlantedTreeGrowth,
  hydrateForestState,
  MVP_INITIAL_TREE_VITALITY,
  MVP_LITTER_CLEAR_REWARD,
  MVP_NON_PREFERRED_ZONE_SPEED,
  MVP_PREFERRED_ZONE_SPEED,
  MVP_WATERED_TREE_VITALITY,
  plantSeed,
  purchaseSeed,
  waterTree,
} from '../../src/simulation';

const content = loadWhisperingWoodsMvpContent();
const firstLitterPlot = content.litterPlotIds[0];
const serviceberrySpecies = content.treesById['serviceberry'];
const loamPlot = content.plotsById['ww_plot_04'];
const uplandPlot = content.plotsById['ww_plot_01'];

if (!firstLitterPlot || !serviceberrySpecies || !loamPlot || !uplandPlot) {
  throw new Error('Expected Whispering Woods MVP fixtures to exist');
}

describe('MVP forest actions, watering, soil match, and hydration', () => {
  it('clears a litter pile once, awards Treelings, and rejects duplicate or invalid clearing', () => {
    const initial = createInitialMvpState(content, 1_000);

    const cleared = clearLitter(
      initial,
      { plotId: firstLitterPlot, nowMs: 2_000 },
      content,
    );
    expect(cleared.ok).toBe(true);
    if (!cleared.ok) return;

    expect(cleared.rewardEarned).toBe(MVP_LITTER_CLEAR_REWARD);
    expect(cleared.state.treelings).toBe(initial.treelings + MVP_LITTER_CLEAR_REWARD);
    expect(cleared.state.clearedLitterPlotIds).toEqual([firstLitterPlot]);

    // Duplicate clearing rejected
    const duplicate = clearLitter(
      cleared.state,
      { plotId: firstLitterPlot, nowMs: 3_000 },
      content,
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.error).toBe('ALREADY_CLEARED');
      expect(duplicate.state.treelings).toBe(cleared.state.treelings);
    }

    // Non-litter plot rejected
    const nonLitter = clearLitter(
      initial,
      { plotId: 'ww_plot_01', nowMs: 3_000 },
      content,
    );
    expect(nonLitter.ok).toBe(false);
    if (!nonLitter.ok) {
      expect(nonLitter.error).toBe('NOT_A_LITTER_PLOT');
    }

    // Unknown plot rejected
    const unknown = clearLitter(initial, { plotId: 'plot_999', nowMs: 3_000 }, content);
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) {
      expect(unknown.error).toBe('INVALID_PLOT');
    }
  });

  it('purchases and plants seeds atomically while rejecting blocked, occupied, invalid, and seedless cases', () => {
    const initial = createInitialMvpState(content, 1_000);

    // Purchase 2 White Oak seeds (2 * 45 = 90T -> 150 - 90 = 60T)
    const bought = purchaseSeed(
      initial,
      { speciesId: 'white_oak', quantity: 2 },
      content,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;

    expect(bought.state.treelings).toBe(60);
    expect(bought.state.seedInventory['white_oak']).toBe(2);

    // Reject unaffordable purchase atomically (no balance or inventory mutation)
    const unaffordable = purchaseSeed(
      bought.state,
      { speciesId: 'white_oak', quantity: 2 },
      content,
    );
    expect(unaffordable.ok).toBe(false);
    if (!unaffordable.ok) {
      expect(unaffordable.error).toBe('INSUFFICIENT_FUNDS');
      expect(unaffordable.state.treelings).toBe(60);
      expect(unaffordable.state.seedInventory['white_oak']).toBe(2);
    }

    // Reject planting on blocked litter plot
    const blocked = plantSeed(
      bought.state,
      { plotId: firstLitterPlot, speciesId: 'white_oak', nowMs: 2_000 },
      content,
    );
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) {
      expect(blocked.error).toBe('PLOT_BLOCKED');
      expect(blocked.state.seedInventory['white_oak']).toBe(2);
    }

    // Plant valid seed on empty plot
    const planted = plantSeed(
      bought.state,
      { plotId: 'ww_plot_01', speciesId: 'white_oak', nowMs: 2_000 },
      content,
    );
    expect(planted.ok).toBe(true);
    if (!planted.ok) return;

    expect(planted.state.seedInventory['white_oak']).toBe(1);
    expect(planted.state.plantedTrees).toHaveLength(1);
    expect(planted.plantedTree.vitality).toBe(MVP_INITIAL_TREE_VITALITY);

    // Reject planting on already occupied plot
    const occupied = plantSeed(
      planted.state,
      { plotId: 'ww_plot_01', speciesId: 'white_oak', nowMs: 3_000 },
      content,
    );
    expect(occupied.ok).toBe(false);
    if (!occupied.ok) {
      expect(occupied.error).toBe('PLOT_OCCUPIED');
      expect(occupied.state.seedInventory['white_oak']).toBe(1);
    }

    // Reject invalid plot and invalid species
    const badPlot = plantSeed(
      planted.state,
      { plotId: 'missing_plot', speciesId: 'white_oak', nowMs: 3_000 },
      content,
    );
    expect(badPlot.ok).toBe(false);
    if (!badPlot.ok) expect(badPlot.error).toBe('INVALID_PLOT');

    const badSpecies = plantSeed(
      planted.state,
      { plotId: 'ww_plot_02', speciesId: 'eastern_white_pine', nowMs: 3_000 },
      content,
    );
    expect(badSpecies.ok).toBe(false);
    if (!badSpecies.ok) expect(badSpecies.error).toBe('INVALID_SPECIES');

    // Reject planting when 0 seeds remain (initial state has 0 white_oak)
    const seedless = plantSeed(
      initial,
      { plotId: 'ww_plot_01', speciesId: 'white_oak', nowMs: 3_000 },
      content,
    );
    expect(seedless.ok).toBe(false);
    if (!seedless.ok) expect(seedless.error).toBe('INSUFFICIENT_SEEDS');
  });

  it('applies 1.2x preferred soil speed and 0.8x non-preferred soil speed without tree death', () => {
    const initial = createInitialMvpState(content, 0);
    const bought = purchaseSeed(
      initial,
      { speciesId: 'serviceberry', quantity: 1 },
      content,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;

    // ww_plot_04 is fertile_loam (preferred for serviceberry: 12s / 1.2 = 10s)
    const prefPlant = plantSeed(
      bought.state,
      { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 1_000 },
      content,
    );
    expect(prefPlant.ok).toBe(true);
    if (!prefPlant.ok) return;

    // ww_plot_01 is upland (non-preferred for serviceberry: 12s / 0.8 = 15s)
    const nonPrefPlant = plantSeed(
      prefPlant.state,
      { plotId: 'ww_plot_01', speciesId: 'serviceberry', nowMs: 1_000 },
      content,
    );
    expect(nonPrefPlant.ok).toBe(true);
    if (!nonPrefPlant.ok) return;

    const prefGrowthAt10s = evaluatePlantedTreeGrowth(
      prefPlant.plantedTree,
      serviceberrySpecies,
      loamPlot,
      11_000,
    );
    const nonPrefGrowthAt10s = evaluatePlantedTreeGrowth(
      nonPrefPlant.plantedTree,
      serviceberrySpecies,
      uplandPlot,
      11_000,
    );

    expect(prefGrowthAt10s.zoneSpeedMultiplier).toBe(MVP_PREFERRED_ZONE_SPEED);
    expect(prefGrowthAt10s.isPreferredZone).toBe(true);
    expect(prefGrowthAt10s.isMature).toBe(true);

    expect(nonPrefGrowthAt10s.zoneSpeedMultiplier).toBe(MVP_NON_PREFERRED_ZONE_SPEED);
    expect(nonPrefGrowthAt10s.isPreferredZone).toBe(false);
    expect(nonPrefGrowthAt10s.isMature).toBe(false);
    expect(nonPrefGrowthAt10s.progress).toBeCloseTo((10_000 * 0.8) / 12_000, 5);

    // Non-preferred tree still matures cleanly at 15s (zero tree death)
    const nonPrefGrowthAt15s = evaluatePlantedTreeGrowth(
      nonPrefPlant.plantedTree,
      serviceberrySpecies,
      uplandPlot,
      16_000,
    );
    expect(nonPrefGrowthAt15s.isMature).toBe(true);
    expect(nonPrefGrowthAt15s.stage).toBe(3);
  });

  it('enforces max 2 waterings, reduces remaining growth time by 35% each time without negative time, and sets vitality to 100', () => {
    const initial = createInitialMvpState(content, 0);
    // Serviceberry on ww_plot_04 (fertile_loam, 1.2x speed -> 10,000ms wall-clock)
    const planted = plantSeed(
      initial,
      { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 1_000 },
      content,
    );
    expect(planted.ok).toBe(true);
    if (!planted.ok) return;

    // At t = 3,000 (2s elapsed): remaining wall-clock = 8,000ms
    const beforeWater1 = evaluatePlantedTreeGrowth(
      planted.plantedTree,
      serviceberrySpecies,
      loamPlot,
      3_000,
    );
    expect(beforeWater1.remainingMs).toBe(8_000);

    // Water #1 at t = 3,000 -> reduces remaining by 35% -> 8,000 * 0.65 = 5,200ms
    const water1 = waterTree(
      planted.state,
      { plotId: 'ww_plot_04', nowMs: 3_000 },
      content,
    );
    expect(water1.ok).toBe(true);
    if (!water1.ok) return;

    const treeAfter1 = water1.state.plantedTrees[0];
    if (!treeAfter1) throw new Error('Expected planted tree after watering 1');
    expect(treeAfter1.vitality).toBe(MVP_WATERED_TREE_VITALITY);
    expect(treeAfter1.wateredCount).toBe(1);

    const afterWater1 = evaluatePlantedTreeGrowth(
      treeAfter1,
      serviceberrySpecies,
      loamPlot,
      3_000,
    );
    expect(afterWater1.remainingMs).toBe(5_200);
    expect(afterWater1.remainingMs).toBeGreaterThanOrEqual(0);

    // Water #2 at t = 3,000 -> reduces 5,200ms by 35% -> 5,200 * 0.65 = 3,380ms
    const water2 = waterTree(
      water1.state,
      { plotId: 'ww_plot_04', nowMs: 3_000 },
      content,
    );
    expect(water2.ok).toBe(true);
    if (!water2.ok) return;

    const treeAfter2 = water2.state.plantedTrees[0];
    if (!treeAfter2) throw new Error('Expected planted tree after watering 2');
    expect(treeAfter2.wateredCount).toBe(2);

    const afterWater2 = evaluatePlantedTreeGrowth(
      treeAfter2,
      serviceberrySpecies,
      loamPlot,
      3_000,
    );
    expect(afterWater2.remainingMs).toBe(3_380);

    // Water #3 must be rejected (max 2)
    const water3 = waterTree(
      water2.state,
      { plotId: 'ww_plot_04', nowMs: 3_500 },
      content,
    );
    expect(water3.ok).toBe(false);
    if (!water3.ok) {
      expect(water3.error).toBe('MAX_WATERINGS_REACHED');
    }
  });

  it('pays maturity reward strictly once on hydration and never duplicates on repeated hydration', () => {
    const initial = createInitialMvpState(content, 0);
    const planted = plantSeed(
      initial,
      { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 1_000 },
      content,
    );
    expect(planted.ok).toBe(true);
    if (!planted.ok) return;

    // Before maturity (t = 5,000) -> 0 payout
    const midHydration = hydrateForestState(planted.state, { nowMs: 5_000 }, content);
    expect(midHydration.newlyMaturedPlotIds).toEqual([]);
    expect(midHydration.totalMaturityPayout).toBe(0);
    expect(midHydration.state.treelings).toBe(150);

    // After simulated tab refresh well past maturity (t = 60,000) -> pays 25T once, vitality untouched
    const matureHydration = hydrateForestState(
      midHydration.state,
      { nowMs: 60_000 },
      content,
    );
    expect(matureHydration.newlyMaturedPlotIds).toEqual(['ww_plot_04']);
    expect(matureHydration.totalMaturityPayout).toBe(25);
    expect(matureHydration.state.treelings).toBe(175);
    expect(matureHydration.state.plantedTrees[0]?.maturityRewardClaimed).toBe(true);
    expect(matureHydration.state.plantedTrees[0]?.vitality).toBe(
      MVP_INITIAL_TREE_VITALITY,
    );

    // Repeated hydration at later timestamps pays 0
    const repeatHydration = hydrateForestState(
      matureHydration.state,
      { nowMs: 120_000 },
      content,
    );
    expect(repeatHydration.newlyMaturedPlotIds).toEqual([]);
    expect(repeatHydration.totalMaturityPayout).toBe(0);
    expect(repeatHydration.state.treelings).toBe(175);
  });
});
