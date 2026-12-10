import { describe, expect, it } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  clearLitter,
  createInitialMvpState,
  createTreelingsBalance,
  evaluateAnimalEligibility,
  evaluateForestEcology,
  evaluateMvpVictory,
  evaluatePlantedTreeGrowth,
  hydrateForestState,
  MVP_DEMO_SPEED_MULTIPLIER,
  plantSeed,
  purchaseSeed,
  rescueAnimal,
  waterTree,
  type MvpGameState,
} from '../../src/simulation';

const content = loadWhisperingWoodsMvpContent();

function mustSucceed<T extends { ok: true } | { ok: false; message: string }>(
  result: T,
): Extract<T, { ok: true }> {
  if (!result.ok) {
    throw new Error(`Expected simulation action to succeed: ${result.message}`);
  }
  return result as Extract<T, { ok: true }>;
}

/**
 * Helper to build a deterministic forest state with configurable progress.
 */
function buildProgressState(options: {
  clearBothLitter: boolean;
  plantServiceberry: boolean;
  midAndCanopyCount: number;
  waterAll: boolean;
  matureAtMs?: number;
}): MvpGameState {
  let state: MvpGameState = {
    ...createInitialMvpState(content, 0),
    treelings: createTreelingsBalance(600),
  };

  if (options.clearBothLitter) {
    for (const litterId of content.litterPlotIds) {
      state = mustSucceed(
        clearLitter(state, { plotId: litterId, nowMs: 1_000 }, content),
      ).state;
    }
  }

  if (options.plantServiceberry) {
    state = mustSucceed(
      plantSeed(
        state,
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 2_000 },
        content,
      ),
    ).state;
    if (options.waterAll) {
      state = mustSucceed(
        waterTree(state, { plotId: 'ww_plot_04', nowMs: 2_100 }, content),
      ).state;
    }
  }

  const midCanopyPlacements: Array<{
    plotId: string;
    speciesId: 'paper_birch' | 'white_oak';
  }> = [
    { plotId: 'ww_plot_05', speciesId: 'paper_birch' },
    { plotId: 'ww_plot_01', speciesId: 'white_oak' },
    { plotId: 'ww_plot_02', speciesId: 'white_oak' },
    { plotId: 'ww_plot_09', speciesId: 'paper_birch' },
  ];

  const neededBirch = midCanopyPlacements
    .slice(0, options.midAndCanopyCount)
    .filter((p) => p.speciesId === 'paper_birch').length;
  const neededOak = midCanopyPlacements
    .slice(0, options.midAndCanopyCount)
    .filter((p) => p.speciesId === 'white_oak').length;

  const extraBirch = Math.max(0, neededBirch - (state.seedInventory.paper_birch ?? 0));
  if (extraBirch > 0) {
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'paper_birch', quantity: extraBirch }, content),
    ).state;
  }
  if (neededOak > 0) {
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'white_oak', quantity: neededOak }, content),
    ).state;
  }

  for (let i = 0; i < options.midAndCanopyCount; i += 1) {
    const placement = midCanopyPlacements[i];
    if (!placement) break;
    state = mustSucceed(
      plantSeed(
        state,
        {
          plotId: placement.plotId,
          speciesId: placement.speciesId,
          nowMs: 2_500 + i * 100,
        },
        content,
      ),
    ).state;
    if (options.waterAll) {
      state = mustSucceed(
        waterTree(state, { plotId: placement.plotId, nowMs: 2_550 + i * 100 }, content),
      ).state;
    }
  }

  if (options.matureAtMs !== undefined) {
    state = hydrateForestState(state, { nowMs: options.matureAtMs }, content).state;
  }

  return state;
}

describe('Phase 3C.2 Pure Simulation: Eastern Box Turtle Rescue, Milestones, Victory & 2× Demo Growth', () => {
  it('rejects rescueAnimal for each individual unmet prerequisite and unknown animal IDs', () => {
    const initial = createInitialMvpState(content, 0);
    expect(
      rescueAnimal(initial, { animalId: 'unknown_species', nowMs: 5_000 }, content),
    ).toMatchObject({ ok: false, error: 'INVALID_ANIMAL' });

    // 1. Missing mature Serviceberry (both litter cleared + 3 mature mid/canopy -> fails Serviceberry check)
    const noServiceberry = buildProgressState({
      clearBothLitter: true,
      plantServiceberry: false,
      midAndCanopyCount: 3,
      waterAll: true,
      matureAtMs: 60_000,
    });
    expect(
      rescueAnimal(
        noServiceberry,
        { animalId: 'eastern_box_turtle', nowMs: 60_000 },
        content,
      ),
    ).toMatchObject({ ok: false, error: 'PREREQUISITES_NOT_MET' });

    // 2. Fewer than 2 mature mid-story/canopy trees (both litter + Serviceberry + only 1 Paper Birch)
    const onlyOneMid = buildProgressState({
      clearBothLitter: true,
      plantServiceberry: true,
      midAndCanopyCount: 1,
      waterAll: true,
      matureAtMs: 60_000,
    });
    expect(
      rescueAnimal(
        onlyOneMid,
        { animalId: 'eastern_box_turtle', nowMs: 60_000 },
        content,
      ),
    ).toMatchObject({ ok: false, error: 'PREREQUISITES_NOT_MET' });

    // 3. Litter not cleared (Serviceberry + 2 mature mid/canopy, but litter still present)
    const unclearedLitter = buildProgressState({
      clearBothLitter: false,
      plantServiceberry: true,
      midAndCanopyCount: 2,
      waterAll: true,
      matureAtMs: 60_000,
    });
    expect(
      rescueAnimal(
        unclearedLitter,
        { animalId: 'eastern_box_turtle', nowMs: 60_000 },
        content,
      ),
    ).toMatchObject({ ok: false, error: 'PREREQUISITES_NOT_MET' });

    // 4. Trees still growing (not yet mature at t=5_000 -> ecosystem health < 45% and 0 mature trees)
    const immature = buildProgressState({
      clearBothLitter: true,
      plantServiceberry: true,
      midAndCanopyCount: 2,
      waterAll: true,
    });
    expect(
      rescueAnimal(immature, { animalId: 'eastern_box_turtle', nowMs: 5_000 }, content),
    ).toMatchObject({ ok: false, error: 'PREREQUISITES_NOT_MET' });
  });

  it('succeeds when all prerequisites are met, awards exactly +75 Treelings once, and rejects duplicate rescue', () => {
    const readyState = buildProgressState({
      clearBothLitter: true,
      plantServiceberry: true,
      midAndCanopyCount: 2,
      waterAll: true,
      matureAtMs: 60_000,
    });

    const turtle = content.animalsById['eastern_box_turtle'];
    if (!turtle) throw new Error('Expected Eastern Box Turtle in MVP content');
    const eligibility = evaluateAnimalEligibility(turtle, readyState, content, 60_000);
    expect(eligibility.eligible).toBe(true);

    const treelingsBefore = readyState.treelings;
    const rescued = rescueAnimal(
      readyState,
      { animalId: 'eastern_box_turtle', nowMs: 61_000 },
      content,
    );
    expect(rescued.ok).toBe(true);
    if (!rescued.ok) throw new Error(rescued.message);

    expect(rescued.rewardEarned).toBe(75);
    expect(rescued.state.rescuedAnimalIds).toEqual(['eastern_box_turtle']);
    expect(rescued.state.treelings).toBe(
      treelingsBefore + 75 + rescued.totalMilestonePayout,
    );

    // Duplicate rescue must fail without changing balance or rescued list
    const duplicate = rescueAnimal(
      rescued.state,
      { animalId: 'eastern_box_turtle', nowMs: 62_000 },
      content,
    );
    expect(duplicate).toMatchObject({ ok: false, error: 'ALREADY_RESCUED' });
  });

  it('awards each restoration milestone (25%, 50%, 80%) strictly once, including multi-milestone hydration crossings', () => {
    // Plant 10 diverse watered trees across all 10 non-litter plots while keeping litter uncleared:
    // At t=2_050 (all Stage 0): Canopy 6.0 + Evenness 3.0 + Litter 0 + Vitality 10.0 = 19.0% (< 25%, 0 milestones).
    // At t=60_000 (all Stage 3): Canopy 40.0 + Biodiversity 30.0 + Litter 0 + Vitality 10.0 = 80.0%!
    // One single hydration crosses 25% (+50T), 50% (+100T), AND 80% (+200T) simultaneously.
    let state: MvpGameState = {
      ...createInitialMvpState(content, 0),
      treelings: createTreelingsBalance(1_000),
    };

    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'serviceberry', quantity: 3 }, content),
    ).state;
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'paper_birch', quantity: 2 }, content),
    ).state;
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'white_oak', quantity: 3 }, content),
    ).state;

    const placements: Array<{ plotId: string; speciesId: string }> = [
      { plotId: 'ww_plot_01', speciesId: 'white_oak' },
      { plotId: 'ww_plot_02', speciesId: 'white_oak' },
      { plotId: 'ww_plot_04', speciesId: 'serviceberry' },
      { plotId: 'ww_plot_05', speciesId: 'paper_birch' },
      { plotId: 'ww_plot_06', speciesId: 'serviceberry' },
      { plotId: 'ww_plot_07', speciesId: 'paper_birch' },
      { plotId: 'ww_plot_09', speciesId: 'paper_birch' },
      { plotId: 'ww_plot_10', speciesId: 'serviceberry' },
      { plotId: 'ww_plot_11', speciesId: 'serviceberry' },
      { plotId: 'ww_plot_12', speciesId: 'white_oak' },
    ];

    for (let i = 0; i < placements.length; i += 1) {
      const p = placements[i];
      if (!p) continue;
      state = mustSucceed(
        plantSeed(
          state,
          { plotId: p.plotId, speciesId: p.speciesId, nowMs: 2_000 },
          content,
        ),
      ).state;
      // Water 9 of the 10 trees: at t=2_050 health is 24% (< 25%, 0 milestones claimed),
      // and at t=60_000 all 10 mature -> health jumps to 80%, crossing 25%, 50%, AND 80% in ONE hydration!
      if (i < 9) {
        state = mustSucceed(
          waterTree(state, { plotId: p.plotId, nowMs: 2_050 }, content),
        ).state;
      }
    }

    // At t=2_050, health is 24% (< 25%) -> strictly 0 milestones claimed yet
    expect(evaluateForestEcology(state, content, 2_050).ecosystemHealth).toBeLessThan(25);
    expect(state.claimedMilestoneIds).toEqual([]);

    const balanceBeforeHydration = state.treelings;

    // Jump straight to t=60_000 in ONE hydration: all 10 trees mature, health jumps from 24% -> 79%,
    // crossing BOTH 25% (+50T) and 50% (+100T) simultaneously (= +150T)!
    const hydrated = hydrateForestState(state, { nowMs: 60_000 }, content);
    expect(hydrated.newlyMaturedPlotIds).toHaveLength(10);
    expect(hydrated.newlyClaimedMilestones.map((m) => m.id)).toEqual([
      'health_25',
      'health_50',
    ]);
    expect(hydrated.totalMilestonePayout).toBe(150);
    expect(hydrated.state.claimedMilestoneIds).toEqual(['health_25', 'health_50']);
    expect(hydrated.state.treelings).toBe(
      balanceBeforeHydration + hydrated.totalMaturityPayout + 150,
    );

    // Clearing 1 litter pile pushes health from 79% -> 89%, claiming 80% (+200T) once
    const firstLitterId = content.litterPlotIds[0];
    if (!firstLitterId) throw new Error('Expected litter plot in fixture');
    const afterLitter = mustSucceed(
      clearLitter(hydrated.state, { plotId: firstLitterId, nowMs: 61_000 }, content),
    );
    expect(afterLitter.newlyClaimedMilestones.map((m) => m.id)).toEqual(['health_80']);
    expect(afterLitter.totalMilestonePayout).toBe(200);
    expect(afterLitter.state.claimedMilestoneIds).toEqual([
      'health_25',
      'health_50',
      'health_80',
    ]);
    expect(afterLitter.state.treelings).toBe(hydrated.state.treelings + 15 + 200);

    // Subsequent hydrations MUST award 0 maturity and 0 milestone payouts
    const repeat = hydrateForestState(afterLitter.state, { nowMs: 120_000 }, content);
    expect(repeat.newlyMaturedPlotIds).toEqual([]);
    expect(repeat.newlyClaimedMilestones).toEqual([]);
    expect(repeat.totalMaturityPayout).toBe(0);
    expect(repeat.totalMilestonePayout).toBe(0);
    expect(repeat.state.treelings).toBe(afterLitter.state.treelings);
  });

  it('requires BOTH >= 80% Ecosystem Health AND rescued Eastern Box Turtle for MVP victory', () => {
    // Case A: >= 80% health, turtle NOT yet rescued -> NOT victory
    let state: MvpGameState = {
      ...createInitialMvpState(content, 0),
      treelings: createTreelingsBalance(1_000),
    };
    for (const litterId of content.litterPlotIds) {
      state = mustSucceed(
        clearLitter(state, { plotId: litterId, nowMs: 1_000 }, content),
      ).state;
    }
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'serviceberry', quantity: 2 }, content),
    ).state;
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'paper_birch', quantity: 2 }, content),
    ).state;
    state = mustSucceed(
      purchaseSeed(state, { speciesId: 'white_oak', quantity: 2 }, content),
    ).state;

    const plots = [
      ['ww_plot_01', 'white_oak'],
      ['ww_plot_02', 'white_oak'],
      ['ww_plot_04', 'serviceberry'],
      ['ww_plot_05', 'paper_birch'],
      ['ww_plot_06', 'serviceberry'],
      ['ww_plot_07', 'paper_birch'],
      ['ww_plot_09', 'paper_birch'],
      ['ww_plot_10', 'serviceberry'],
    ] as const;

    for (const [plotId, speciesId] of plots) {
      state = mustSucceed(
        plantSeed(state, { plotId, speciesId, nowMs: 2_000 }, content),
      ).state;
      state = mustSucceed(waterTree(state, { plotId, nowMs: 2_050 }, content)).state;
    }
    state = hydrateForestState(state, { nowMs: 60_000 }, content).state;

    const beforeRescueVictory = evaluateMvpVictory(state, content, 60_000);
    expect(beforeRescueVictory.ecosystemHealth).toBeGreaterThanOrEqual(80);
    expect(beforeRescueVictory.boxTurtleRescued).toBe(false);
    expect(beforeRescueVictory.isVictory).toBe(false);

    // Rescue turtle -> NOW victory is true, and NO extra arbitrary victory payout is added beyond +75T
    const balanceBeforeRescue = state.treelings;
    const rescued = mustSucceed(
      rescueAnimal(state, { animalId: 'eastern_box_turtle', nowMs: 61_000 }, content),
    );
    expect(rescued.state.treelings).toBe(balanceBeforeRescue + 75);
    const afterRescueVictory = evaluateMvpVictory(rescued.state, content, 61_000);
    expect(afterRescueVictory.isVictory).toBe(true);

    // Case B: Rescued turtle, but health < 80% -> NOT victory
    const midState = buildProgressState({
      clearBothLitter: true,
      plantServiceberry: true,
      midAndCanopyCount: 2,
      waterAll: true,
      matureAtMs: 60_000,
    });
    const midRescued = mustSucceed(
      rescueAnimal(midState, { animalId: 'eastern_box_turtle', nowMs: 61_000 }, content),
    ).state;
    const midVictory = evaluateMvpVictory(midRescued, content, 61_000);
    expect(midVictory.boxTurtleRescued).toBe(true);
    expect(midVictory.ecosystemHealth).toBeLessThan(80);
    expect(midVictory.isVictory).toBe(false);
  });

  it('applies exact 2× growth speed in Judge Demo Mode across growth evaluation and hydration', () => {
    const initial = createInitialMvpState(content, 0);
    // Serviceberry base = 12_000ms; fertile_loam (ww_plot_04) = 1.2× -> normal duration = 10_000ms;
    // at 2× Judge Demo Mode -> exact effective duration = 5_000ms!
    const planted = mustSucceed(
      plantSeed(
        initial,
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 1_000 },
        content,
      ),
    ).state;

    const tree = planted.plantedTrees[0];
    const plot = content.plotsById['ww_plot_04'];
    const species = content.treesById['serviceberry'];
    if (!tree || !plot || !species) throw new Error('Expected test fixture records');

    const normalAt6s = evaluatePlantedTreeGrowth(tree, species, plot, 6_000, 1);
    const demoAt6s = evaluatePlantedTreeGrowth(
      tree,
      species,
      plot,
      6_000,
      MVP_DEMO_SPEED_MULTIPLIER,
    );

    expect(normalAt6s.remainingMs).toBe(5_000);
    expect(normalAt6s.progress).toBeCloseTo(0.5, 5);
    expect(normalAt6s.isMature).toBe(false);

    expect(demoAt6s.remainingMs).toBe(0);
    expect(demoAt6s.progress).toBe(1);
    expect(demoAt6s.isMature).toBe(true);

    // Hydration at t=6_000 with demoSpeedMultiplier=2 matures the tree and pays +25T
    const hydratedNormal = hydrateForestState(
      planted,
      { nowMs: 6_000, demoSpeedMultiplier: 1 },
      content,
    );
    expect(hydratedNormal.newlyMaturedPlotIds).toEqual([]);

    const hydratedDemo = hydrateForestState(
      planted,
      { nowMs: 6_000, demoSpeedMultiplier: MVP_DEMO_SPEED_MULTIPLIER },
      content,
    );
    expect(hydratedDemo.newlyMaturedPlotIds).toEqual(['ww_plot_04']);
    expect(hydratedDemo.totalMaturityPayout).toBe(25);
  });
});
