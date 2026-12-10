import { describe, expect, it } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  calculateCanopyCoverMetric,
  clearLitter,
  createInitialMvpState,
  createTreelingsBalance,
  evaluateAnimalEligibility,
  evaluateForestEcology,
  evaluateMvpVictory,
  MAX_CANOPY_COVER_SCORE,
  plantSeed,
  purchaseSeed,
  waterTree,
  type MvpGameState,
} from '../../src/simulation';

const content = loadWhisperingWoodsMvpContent();
const boxTurtle = content.animalsById['eastern_box_turtle'];
if (!boxTurtle) {
  throw new Error('Expected eastern_box_turtle in MVP content bundle');
}

function buildMatureState(
  treesToPlant: ReadonlyArray<{ plotId: string; speciesId: string; watered?: boolean }>,
  clearAllLitter = true,
): { state: MvpGameState; matureNowMs: number } {
  let state: MvpGameState = {
    ...createInitialMvpState(content, 0),
    treelings: createTreelingsBalance(5_000),
  };

  if (clearAllLitter) {
    for (const litterId of content.litterPlotIds) {
      const res = clearLitter(state, { plotId: litterId, nowMs: 100 }, content);
      if (res.ok) state = res.state;
    }
  }

  for (const spec of treesToPlant) {
    const owned = state.seedInventory[spec.speciesId] ?? 0;
    if (owned < 1) {
      const bought = purchaseSeed(
        state,
        { speciesId: spec.speciesId, quantity: 1 },
        content,
      );
      if (!bought.ok) throw new Error(bought.message);
      state = bought.state;
    }

    const planted = plantSeed(
      state,
      { plotId: spec.plotId, speciesId: spec.speciesId, nowMs: 1_000 },
      content,
    );
    if (!planted.ok) throw new Error(planted.message);
    state = planted.state;

    if (spec.watered) {
      const watered = waterTree(state, { plotId: spec.plotId, nowMs: 1_500 }, content);
      if (!watered.ok) throw new Error(watered.message);
      state = watered.state;
    }
  }

  // t = 100_000 guarantees all 12s–24s trees are fully mature (Stage 3) even on 0.8x zones.
  return { state, matureNowMs: 100_000 };
}

describe('Ecological canopy cover, biodiversity, ecosystem health, and wildlife eligibility', () => {
  it('handles empty planted tree arrays and empty forest safely', () => {
    expect(calculateCanopyCoverMetric([], 10)).toEqual({
      score: 0,
      coveragePercent: 0,
      activePlotCount: 0,
    });
    expect(calculateCanopyCoverMetric([3, 3], 0).score).toBe(0);

    const empty = createInitialMvpState(content, 1_000);
    const snapshot = evaluateForestEcology(empty, content, 1_000);
    expect(snapshot.ecosystemHealth).toBe(0);
    expect(snapshot.restorationTier).toBe('damaged');
    expect(snapshot.canopyCover.score).toBe(0);
    expect(snapshot.biodiversity.score).toBe(0);
    expect(snapshot.litterCleanliness.score).toBe(0);
    expect(snapshot.vitality.score).toBe(0);
    expect(snapshot.matureHabitatTags).toEqual({});
  });

  it('computes weighted stage contributions deterministically and caps canopy cover at 40', () => {
    const partial = calculateCanopyCoverMetric([0, 1, 2, 3], 10);
    expect(partial.score).toBe(8.2);
    expect(partial.coveragePercent).toBe(21);
    expect(partial.activePlotCount).toBe(4);

    const saturated = calculateCanopyCoverMetric([3, 3, 3, 3, 3], 4);
    expect(saturated.score).toBe(MAX_CANOPY_COVER_SCORE);
    expect(saturated.coveragePercent).toBe(100);
  });

  it('prevents monoculture from reaching 80% ecosystem health even with all 12 plots planted, watered, and clean', () => {
    const allTwelvePlots = content.biome.plots.map((plot) => ({
      plotId: plot.plotId,
      speciesId: 'serviceberry',
      watered: true,
    }));

    const { state, matureNowMs } = buildMatureState(allTwelvePlots, true);
    const snapshot = evaluateForestEcology(state, content, matureNowMs);

    // 40 (canopy) + 9 (6 richness + 3 layer + 0 evenness) + 20 (litter) + 10 (vitality) = 79%
    expect(snapshot.canopyCover.score).toBe(40);
    expect(snapshot.biodiversity.richnessScore).toBe(6);
    expect(snapshot.biodiversity.layerBalanceScore).toBe(3);
    expect(snapshot.biodiversity.evennessScore).toBe(0);
    expect(snapshot.biodiversity.score).toBe(9);
    expect(snapshot.litterCleanliness.score).toBe(20);
    expect(snapshot.vitality.score).toBe(10);
    expect(snapshot.ecosystemHealth).toBe(79);
    expect(snapshot.ecosystemHealth).toBeLessThan(80);
    expect(snapshot.restorationTier).toBe('sprouting');
  });

  it('awards evenness only when >= 4 trees are planted and reaches 100% with diverse species across all 3 canopy layers', () => {
    // 3 diverse mature trees -> richness 18 + layers 9 + evenness 0 (fewer than 4 trees) = 27 biodiversity
    const threeTrees = buildMatureState(
      [
        { plotId: 'ww_plot_01', speciesId: 'white_oak', watered: true },
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
      ],
      true,
    );
    const snap3 = evaluateForestEcology(
      threeTrees.state,
      content,
      threeTrees.matureNowMs,
    );
    expect(snap3.biodiversity.evennessScore).toBe(0);
    expect(snap3.biodiversity.score).toBe(27);

    // 10 diverse mature trees across all 3 layers (4 + 3 + 3) + clean + watered = exact 100%
    const tenDiverseTrees = buildMatureState(
      [
        { plotId: 'ww_plot_01', speciesId: 'white_oak', watered: true },
        { plotId: 'ww_plot_02', speciesId: 'white_oak', watered: true },
        { plotId: 'ww_plot_03', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_06', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_07', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_08', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_09', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_11', speciesId: 'white_oak', watered: true },
      ],
      true,
    );
    const snap10 = evaluateForestEcology(
      tenDiverseTrees.state,
      content,
      tenDiverseTrees.matureNowMs,
    );

    expect(snap10.canopyCover.score).toBe(40);
    expect(snap10.biodiversity.richnessScore).toBe(18);
    expect(snap10.biodiversity.layerBalanceScore).toBe(9);
    expect(snap10.biodiversity.evennessScore).toBe(3);
    expect(snap10.biodiversity.score).toBe(30);
    expect(snap10.litterCleanliness.score).toBe(20);
    expect(snap10.vitality.score).toBe(10);
    expect(snap10.ecosystemHealth).toBe(100);
    expect(snap10.restorationTier).toBe('restored');
    expect(snap10.matureHabitatTags['berry_food']).toBe(4);
    expect(snap10.matureHabitatTags['tall_canopy']).toBe(3);

    // Victory requires both >= 80% health and rescued Box Turtle
    const notYetVictory = evaluateMvpVictory(
      tenDiverseTrees.state,
      content,
      tenDiverseTrees.matureNowMs,
    );
    expect(notYetVictory.healthRequirementMet).toBe(true);
    expect(notYetVictory.boxTurtleRescued).toBe(false);
    expect(notYetVictory.isVictory).toBe(false);

    const victory = evaluateMvpVictory(
      { ...tenDiverseTrees.state, rescuedAnimalIds: ['eastern_box_turtle'] },
      content,
      tenDiverseTrees.matureNowMs,
    );
    expect(victory.isVictory).toBe(true);
  });

  it('evaluates Eastern Box Turtle eligibility and fails specifically for each missing prerequisite', () => {
    // 1. All prerequisites met: 1 mature Serviceberry + 2 mature mid/canopy + both litter cleared + health >= 45%
    const ready = buildMatureState(
      [
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_01', speciesId: 'white_oak', watered: true },
      ],
      true,
    );
    const eligibleResult = evaluateAnimalEligibility(
      boxTurtle,
      ready.state,
      content,
      ready.matureNowMs,
    );
    expect(eligibleResult.eligible).toBe(true);
    expect(eligibleResult.ecosystemHealthCheck.met).toBe(true);
    expect(eligibleResult.litterClearedCheck.met).toBe(true);
    expect(eligibleResult.speciesChecks.every((c) => c.met)).toBe(true);
    expect(eligibleResult.layerChecks.every((c) => c.met)).toBe(true);

    // 2. Missing mature Serviceberry (only birch & oak)
    const missingServiceberry = buildMatureState(
      [
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_06', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_01', speciesId: 'white_oak', watered: true },
      ],
      true,
    );
    const noBerryRes = evaluateAnimalEligibility(
      boxTurtle,
      missingServiceberry.state,
      content,
      missingServiceberry.matureNowMs,
    );
    expect(noBerryRes.eligible).toBe(false);
    expect(noBerryRes.speciesChecks[0]?.met).toBe(false);

    // 3. Fewer than 2 mature mid/canopy trees (only 1 birch + 2 serviceberries)
    const missingMidCanopy = buildMatureState(
      [
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_09', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
      ],
      true,
    );
    const noMidCanopyRes = evaluateAnimalEligibility(
      boxTurtle,
      missingMidCanopy.state,
      content,
      missingMidCanopy.matureNowMs,
    );
    expect(noMidCanopyRes.eligible).toBe(false);
    expect(noMidCanopyRes.layerChecks[0]?.met).toBe(false);

    // 4. Uncleared litter pile (0 cleared)
    const unclearedLitter = buildMatureState(
      [
        { plotId: 'ww_plot_04', speciesId: 'serviceberry', watered: true },
        { plotId: 'ww_plot_05', speciesId: 'paper_birch', watered: true },
        { plotId: 'ww_plot_01', speciesId: 'white_oak', watered: true },
      ],
      false,
    );
    const litterFailRes = evaluateAnimalEligibility(
      boxTurtle,
      unclearedLitter.state,
      content,
      unclearedLitter.matureNowMs,
    );
    expect(litterFailRes.eligible).toBe(false);
    expect(litterFailRes.litterClearedCheck.met).toBe(false);

    // 5. Health below 45% (check at t = 1_500 before trees mature: 0 mature, health < 45%)
    const lowHealthRes = evaluateAnimalEligibility(
      boxTurtle,
      unclearedLitter.state,
      content,
      1_500,
    );
    expect(lowHealthRes.eligible).toBe(false);
    expect(lowHealthRes.ecosystemHealthCheck.met).toBe(false);
    expect(lowHealthRes.ecosystemHealthCheck.current).toBeLessThan(45);
  });
});
