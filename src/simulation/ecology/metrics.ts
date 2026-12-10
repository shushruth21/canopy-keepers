import type { AnimalSpeciesRecord } from '../../content/schemas/animalSpeciesSchema';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import {
  GROWTH_STAGE_WEIGHTS,
  type CanopyLayer,
  type GrowthStage,
  type VisualRestorationTier,
} from '../../types/domain';
import {
  evaluatePlantedTreeGrowth,
  type EvaluatedTreeGrowth,
} from '../growth/treeGrowth';
import {
  MVP_VICTORY_HEALTH_THRESHOLD,
  type MvpGameState,
  type PlantedTreeState,
} from '../state/types';

/**
 * Pure derived ecological formulas (GDD Section D.5 & ADR-10).
 * Never persisted as authoritative data; always derived deterministically from
 * persistent state + static content + explicit timestamp.
 */

export const MAX_CANOPY_COVER_SCORE = 40;
export const MAX_BIODIVERSITY_SCORE = 30;
export const MAX_RICHNESS_SCORE = 18;
export const MAX_LAYER_BALANCE_SCORE = 9;
export const MAX_EVENNESS_SCORE = 3;
export const MAX_LITTER_CLEANLINESS_SCORE = 20;
export const MAX_VITALITY_SCORE = 10;
export const MAX_ECOSYSTEM_HEALTH = 100;

export const EVENNESS_MIN_TREES = 4;
export const EVENNESS_MAX_DOMINANCE_RATIO = 0.6;

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export interface CanopyCoverResult {
  /** Weighted canopy cover score in [0, 40], rounded to 1 decimal place. */
  readonly score: number;
  /** Normalized coverage percentage in [0, 100], rounded to nearest integer. */
  readonly coveragePercent: number;
  /** Number of plots contributing to canopy cover. */
  readonly activePlotCount: number;
}

export interface BiodiversityResult {
  readonly score: number;
  readonly richnessScore: number;
  readonly layerBalanceScore: number;
  readonly evennessScore: number;
  readonly distinctSpeciesStage2Plus: number;
  readonly representedLayersStage2Plus: readonly CanopyLayer[];
}

export interface LitterCleanlinessResult {
  readonly score: number;
  readonly clearedCount: number;
  readonly totalCount: number;
}

export interface VitalityResult {
  readonly score: number;
  readonly meanVitality: number;
}

export interface ForestEcologySnapshot {
  readonly ecosystemHealth: number;
  readonly restorationTier: VisualRestorationTier;
  readonly canopyCover: CanopyCoverResult;
  readonly biodiversity: BiodiversityResult;
  readonly litterCleanliness: LitterCleanlinessResult;
  readonly vitality: VitalityResult;
  readonly matureHabitatTags: Readonly<Record<string, number>>;
  readonly treeGrowthByPlotId: Readonly<Record<string, EvaluatedTreeGrowth>>;
}

export interface SpeciesRequirementStatus {
  readonly speciesId: string;
  readonly current: number;
  readonly required: number;
  readonly met: boolean;
}

export interface LayerRequirementStatus {
  readonly layers: readonly CanopyLayer[];
  readonly current: number;
  readonly required: number;
  readonly met: boolean;
}

export interface HabitatTagRequirementStatus {
  readonly tag: string;
  readonly presentCount: number;
  readonly met: boolean;
}

export interface AnimalEligibilityResult {
  readonly animalId: string;
  readonly eligible: boolean;
  readonly ecosystemHealthCheck: {
    readonly current: number;
    readonly required: number;
    readonly met: boolean;
  };
  readonly litterClearedCheck: {
    readonly cleared: number;
    readonly total: number;
    readonly required: boolean;
    readonly met: boolean;
  };
  readonly speciesChecks: readonly SpeciesRequirementStatus[];
  readonly layerChecks: readonly LayerRequirementStatus[];
  readonly habitatTagChecks: readonly HabitatTagRequirementStatus[];
}

export interface MvpVictoryStatus {
  readonly isVictory: boolean;
  readonly ecosystemHealth: number;
  readonly healthRequirementMet: boolean;
  readonly boxTurtleRescued: boolean;
}

/**
 * Computes the Canopy Cover component (0–40 pts) from an array of planted tree stages.
 * Safely handles empty arrays and invalid target counts without throwing NaN.
 */
export function calculateCanopyCoverMetric(
  plantedStages: readonly GrowthStage[],
  targetPlots: number,
): CanopyCoverResult {
  if (plantedStages.length === 0 || !Number.isFinite(targetPlots) || targetPlots <= 0) {
    return {
      score: 0,
      coveragePercent: 0,
      activePlotCount: plantedStages.length,
    };
  }

  const totalWeight = plantedStages.reduce<number>(
    (sum, stage) => sum + GROWTH_STAGE_WEIGHTS[stage],
    0,
  );
  const ratio = Math.min(1, Math.max(0, totalWeight / targetPlots));
  const score = roundToOneDecimal(ratio * MAX_CANOPY_COVER_SCORE);
  const coveragePercent = Math.round(ratio * 100);

  return {
    score,
    coveragePercent,
    activePlotCount: plantedStages.length,
  };
}

/**
 * Computes the Biodiversity Index (0–30 pts):
 * - Richness (0–18): distinct native species at Stage 2+ / total biome species
 * - Canopy-layer balance (0–9): 3 pts per represented layer among understory, mid, canopy (Stage 2+)
 * - Evenness bonus (0–3): awarded only when >= 4 trees are planted and no single species exceeds 60%
 */
export function calculateBiodiversityMetric(
  plantedTrees: readonly PlantedTreeState[],
  content: MvpContentBundle,
  growthByPlotId: Readonly<Record<string, EvaluatedTreeGrowth>>,
): BiodiversityResult {
  const totalBiomeSpecies = content.trees.length;
  if (plantedTrees.length === 0 || totalBiomeSpecies === 0) {
    return {
      score: 0,
      richnessScore: 0,
      layerBalanceScore: 0,
      evennessScore: 0,
      distinctSpeciesStage2Plus: 0,
      representedLayersStage2Plus: [],
    };
  }

  const distinctSpeciesStage2Plus = new Set<string>();
  const representedLayersSet = new Set<CanopyLayer>();
  const speciesCounts = new Map<string, number>();

  for (const tree of plantedTrees) {
    const species = content.treesById[tree.speciesId];
    if (!species) {
      continue;
    }

    speciesCounts.set(tree.speciesId, (speciesCounts.get(tree.speciesId) ?? 0) + 1);

    const growth = growthByPlotId[tree.plotId];
    if (growth && growth.stage >= 2) {
      distinctSpeciesStage2Plus.add(tree.speciesId);
      if (
        species.canopyLayer === 'understory' ||
        species.canopyLayer === 'mid' ||
        species.canopyLayer === 'canopy'
      ) {
        representedLayersSet.add(species.canopyLayer);
      }
    }
  }

  const richnessRatio = Math.min(1, distinctSpeciesStage2Plus.size / totalBiomeSpecies);
  const richnessScore = roundToOneDecimal(richnessRatio * MAX_RICHNESS_SCORE);

  const layerBalanceScore = Math.min(
    MAX_LAYER_BALANCE_SCORE,
    representedLayersSet.size * 3,
  );

  let evennessScore = 0;
  if (plantedTrees.length >= EVENNESS_MIN_TREES) {
    let maxSpeciesCount = 0;
    for (const count of speciesCounts.values()) {
      if (count > maxSpeciesCount) {
        maxSpeciesCount = count;
      }
    }
    const dominanceRatio = maxSpeciesCount / plantedTrees.length;
    if (dominanceRatio <= EVENNESS_MAX_DOMINANCE_RATIO) {
      evennessScore = MAX_EVENNESS_SCORE;
    }
  }

  const score = Math.min(
    MAX_BIODIVERSITY_SCORE,
    roundToOneDecimal(richnessScore + layerBalanceScore + evennessScore),
  );

  return {
    score,
    richnessScore,
    layerBalanceScore,
    evennessScore,
    distinctSpeciesStage2Plus: distinctSpeciesStage2Plus.size,
    representedLayersStage2Plus: Array.from(representedLayersSet),
  };
}

/**
 * Computes Litter Cleanliness (0–20 pts) based strictly on valid biome litter plots cleared.
 */
export function calculateLitterCleanlinessMetric(
  clearedLitterPlotIds: readonly string[],
  content: MvpContentBundle,
): LitterCleanlinessResult {
  const validLitterSet = new Set(content.litterPlotIds);
  const totalCount = validLitterSet.size;

  if (totalCount === 0) {
    return {
      score: MAX_LITTER_CLEANLINESS_SCORE,
      clearedCount: 0,
      totalCount: 0,
    };
  }

  const uniqueCleared = new Set<string>();
  for (const plotId of clearedLitterPlotIds) {
    if (validLitterSet.has(plotId)) {
      uniqueCleared.add(plotId);
    }
  }

  const clearedCount = uniqueCleared.size;
  const ratio = Math.min(1, clearedCount / totalCount);
  const score = roundToOneDecimal(ratio * MAX_LITTER_CLEANLINESS_SCORE);

  return {
    score,
    clearedCount,
    totalCount,
  };
}

/**
 * Computes Tree Vitality (0–10 pts) from mean vitality of planted trees (0 on empty forest).
 */
export function calculateVitalityMetric(
  plantedTrees: readonly PlantedTreeState[],
): VitalityResult {
  if (plantedTrees.length === 0) {
    return {
      score: 0,
      meanVitality: 0,
    };
  }

  const totalVitality = plantedTrees.reduce<number>(
    (sum, tree) => sum + Math.min(100, Math.max(0, tree.vitality)),
    0,
  );
  const meanVitality = roundToOneDecimal(totalVitality / plantedTrees.length);
  const score = Math.min(
    MAX_VITALITY_SCORE,
    roundToOneDecimal((meanVitality / 100) * MAX_VITALITY_SCORE),
  );

  return {
    score,
    meanVitality,
  };
}

/**
 * Maps Ecosystem Health (0–100) to the 3 MVP visual restoration tiers.
 */
export function deriveVisualRestorationTier(
  ecosystemHealth: number,
): VisualRestorationTier {
  if (ecosystemHealth >= 80) {
    return 'restored';
  }
  if (ecosystemHealth >= 25) {
    return 'sprouting';
  }
  return 'damaged';
}

/**
 * Derives habitat tag counts emitted strictly by Mature (Stage 3) trees.
 */
export function deriveMatureHabitatTags(
  plantedTrees: readonly PlantedTreeState[],
  content: MvpContentBundle,
  growthByPlotId: Readonly<Record<string, EvaluatedTreeGrowth>>,
): Readonly<Record<string, number>> {
  const tags: Record<string, number> = {};

  for (const tree of plantedTrees) {
    const growth = growthByPlotId[tree.plotId];
    if (!growth || !growth.isMature) {
      continue;
    }

    const species = content.treesById[tree.speciesId];
    if (!species) {
      continue;
    }

    for (const tag of species.habitatTags) {
      tags[tag] = (tags[tag] ?? 0) + 1;
    }
  }

  return tags;
}

/**
 * Computes the complete derived ecological snapshot for a forest at an explicit timestamp.
 */
export function evaluateForestEcology(
  state: MvpGameState,
  content: MvpContentBundle,
  nowMs: number,
  demoSpeedMultiplier = 1,
): ForestEcologySnapshot {
  const treeGrowthByPlotId: Record<string, EvaluatedTreeGrowth> = {};
  const stages: GrowthStage[] = [];

  for (const tree of state.plantedTrees) {
    const species = content.treesById[tree.speciesId];
    const plot = content.plotsById[tree.plotId];
    if (!species || !plot) {
      continue;
    }

    const growth = evaluatePlantedTreeGrowth(
      tree,
      species,
      plot,
      nowMs,
      demoSpeedMultiplier,
    );
    treeGrowthByPlotId[tree.plotId] = growth;
    stages.push(growth.stage);
  }

  const canopyCover = calculateCanopyCoverMetric(stages, content.biome.targetPlotCount);
  const biodiversity = calculateBiodiversityMetric(
    state.plantedTrees,
    content,
    treeGrowthByPlotId,
  );
  const litterCleanliness = calculateLitterCleanlinessMetric(
    state.clearedLitterPlotIds,
    content,
  );
  const vitality = calculateVitalityMetric(state.plantedTrees);

  const rawTotal =
    canopyCover.score + biodiversity.score + litterCleanliness.score + vitality.score;
  const ecosystemHealth = Math.min(
    MAX_ECOSYSTEM_HEALTH,
    Math.max(0, roundToOneDecimal(rawTotal)),
  );

  const restorationTier = deriveVisualRestorationTier(ecosystemHealth);
  const matureHabitatTags = deriveMatureHabitatTags(
    state.plantedTrees,
    content,
    treeGrowthByPlotId,
  );

  return {
    ecosystemHealth,
    restorationTier,
    canopyCover,
    biodiversity,
    litterCleanliness,
    vitality,
    matureHabitatTags,
    treeGrowthByPlotId,
  };
}

/**
 * Evaluates deterministic habitat eligibility for an animal species (e.g., Eastern Box Turtle).
 */
export function evaluateAnimalEligibility(
  animal: AnimalSpeciesRecord,
  state: MvpGameState,
  content: MvpContentBundle,
  nowMs: number,
  demoSpeedMultiplier = 1,
): AnimalEligibilityResult {
  const ecology = evaluateForestEcology(state, content, nowMs, demoSpeedMultiplier);
  const prereqs = animal.prerequisites;

  const matureSpeciesCounts = new Map<string, number>();
  const matureLayerCounts = new Map<CanopyLayer, number>();

  for (const tree of state.plantedTrees) {
    const growth = ecology.treeGrowthByPlotId[tree.plotId];
    if (!growth || !growth.isMature) {
      continue;
    }

    const species = content.treesById[tree.speciesId];
    if (!species) {
      continue;
    }

    matureSpeciesCounts.set(
      species.speciesId,
      (matureSpeciesCounts.get(species.speciesId) ?? 0) + 1,
    );
    matureLayerCounts.set(
      species.canopyLayer,
      (matureLayerCounts.get(species.canopyLayer) ?? 0) + 1,
    );
  }

  const ecosystemHealthCheck = {
    current: ecology.ecosystemHealth,
    required: prereqs.minEcosystemHealth,
    met: ecology.ecosystemHealth >= prereqs.minEcosystemHealth,
  };

  const litterClearedCheck = {
    cleared: ecology.litterCleanliness.clearedCount,
    total: ecology.litterCleanliness.totalCount,
    required: prereqs.requireAllLitterCleared,
    met:
      !prereqs.requireAllLitterCleared ||
      ecology.litterCleanliness.clearedCount >= ecology.litterCleanliness.totalCount,
  };

  const speciesChecks: SpeciesRequirementStatus[] = prereqs.requiredMatureSpecies.map(
    (req) => {
      const current = matureSpeciesCounts.get(req.speciesId) ?? 0;
      return {
        speciesId: req.speciesId,
        current,
        required: req.minCount,
        met: current >= req.minCount,
      };
    },
  );

  const layerChecks: LayerRequirementStatus[] = prereqs.requiredMatureLayers.map(
    (req) => {
      const current = req.layers.reduce<number>(
        (sum, layer) => sum + (matureLayerCounts.get(layer) ?? 0),
        0,
      );
      return {
        layers: req.layers,
        current,
        required: req.minCount,
        met: current >= req.minCount,
      };
    },
  );

  const habitatTagChecks: HabitatTagRequirementStatus[] = prereqs.requiredHabitatTags.map(
    (tag) => {
      const presentCount = ecology.matureHabitatTags[tag] ?? 0;
      return {
        tag,
        presentCount,
        met: presentCount >= 1,
      };
    },
  );

  const eligible =
    ecosystemHealthCheck.met &&
    litterClearedCheck.met &&
    speciesChecks.every((c) => c.met) &&
    layerChecks.every((c) => c.met) &&
    habitatTagChecks.every((c) => c.met);

  return {
    animalId: animal.animalId,
    eligible,
    ecosystemHealthCheck,
    litterClearedCheck,
    speciesChecks,
    layerChecks,
    habitatTagChecks,
  };
}

/**
 * Evaluates the locked MVP victory condition: >= 80% Ecosystem Health + rescued Eastern Box Turtle.
 */
export function evaluateMvpVictory(
  state: MvpGameState,
  content: MvpContentBundle,
  nowMs: number,
  demoSpeedMultiplier = 1,
): MvpVictoryStatus {
  const ecology = evaluateForestEcology(state, content, nowMs, demoSpeedMultiplier);
  const healthRequirementMet = ecology.ecosystemHealth >= MVP_VICTORY_HEALTH_THRESHOLD;
  const boxTurtleRescued = state.rescuedAnimalIds.includes('eastern_box_turtle');

  return {
    isVictory: healthRequirementMet && boxTurtleRescued,
    ecosystemHealth: ecology.ecosystemHealth,
    healthRequirementMet,
    boxTurtleRescued,
  };
}
