import type {
  BundleContentEntry,
  SeedBundleMarketplaceItem,
} from '../../content/schemas/marketplaceSchema';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import { evaluateAnimalEligibility, evaluateForestEcology } from '../ecology/metrics';
import { earnTreelings, spendTreelings } from '../economy/treelings';
import { evaluatePlantedTreeGrowth } from '../growth/treeGrowth';
import {
  MVP_INITIAL_TREE_VITALITY,
  MVP_LITTER_CLEAR_REWARD,
  MVP_MAX_WATERINGS_PER_TREE,
  MVP_RESTORATION_MILESTONES,
  MVP_WATERED_TREE_VITALITY,
  MVP_WATER_REMAINING_REDUCTION,
  type MvpGameState,
  type PlantedTreeState,
  type RestorationMilestoneDefinition,
  type RestorationMilestoneId,
} from '../state/types';

/**
 * Pure immutable forest restoration, bundle, wildlife rescue, and milestone transitions.
 * Zero React, Phaser, Zustand, browser storage, or Date.now() dependencies.
 */

export type SimulationErrorCode =
  | 'INVALID_TIMESTAMP'
  | 'INVALID_QUANTITY'
  | 'INVALID_PLOT'
  | 'INVALID_SPECIES'
  | 'INVALID_ANIMAL'
  | 'INVALID_BUNDLE'
  | 'INVALID_BALANCE'
  | 'INSUFFICIENT_FUNDS'
  | 'INSUFFICIENT_SEEDS'
  | 'NOT_A_LITTER_PLOT'
  | 'ALREADY_CLEARED'
  | 'ALREADY_RESCUED'
  | 'PREREQUISITES_NOT_MET'
  | 'PLOT_BLOCKED'
  | 'PLOT_OCCUPIED'
  | 'TREE_NOT_FOUND'
  | 'MAX_WATERINGS_REACHED'
  | 'ALREADY_MATURE';

export type SimulationActionResult<TExtra = Record<string, never>> =
  | ({
      readonly ok: true;
      readonly state: MvpGameState;
    } & TExtra)
  | {
      readonly ok: false;
      readonly error: SimulationErrorCode;
      readonly message: string;
      readonly state: MvpGameState;
    };

export interface MilestoneClaimSummary {
  readonly newlyClaimedMilestones: readonly RestorationMilestoneDefinition[];
  readonly totalMilestonePayout: number;
}

export interface ClearLitterInput {
  readonly plotId: string;
  readonly nowMs: number;
  readonly demoSpeedMultiplier?: number;
}

export interface PurchaseSeedInput {
  readonly speciesId: string;
  readonly quantity?: number;
}

export interface PlantSeedInput {
  readonly plotId: string;
  readonly speciesId: string;
  readonly nowMs: number;
  readonly demoSpeedMultiplier?: number;
}

export interface WaterTreeInput {
  readonly plotId: string;
  readonly nowMs: number;
  readonly demoSpeedMultiplier?: number;
}

export interface RescueAnimalInput {
  readonly animalId: string;
  readonly nowMs: number;
  readonly demoSpeedMultiplier?: number;
}

export interface HydrateForestInput {
  readonly nowMs: number;
  readonly demoSpeedMultiplier?: number;
}

export interface HydrateForestResult extends MilestoneClaimSummary {
  readonly state: MvpGameState;
  readonly newlyMaturedPlotIds: readonly string[];
  readonly totalMaturityPayout: number;
}

function isPlotBlockedByLitter(
  state: MvpGameState,
  plotId: string,
  content: MvpContentBundle,
): boolean {
  const plot = content.plotsById[plotId];
  if (!plot || plot.initialThreat !== 'litter') {
    return false;
  }
  return !state.clearedLitterPlotIds.includes(plotId);
}

/**
 * Pure one-time restoration milestone evaluator (25%: +50T, 50%: +100T, 80%: +200T).
 * Awards every newly crossed threshold strictly once and persists only milestone IDs.
 */
export function claimEligibleRestorationMilestones(
  state: MvpGameState,
  input: HydrateForestInput,
  content: MvpContentBundle,
): { readonly state: MvpGameState } & MilestoneClaimSummary {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    throw new RangeError(
      `nowMs must be a non-negative finite number, received: ${String(input.nowMs)}`,
    );
  }

  const ecology = evaluateForestEcology(
    state,
    content,
    input.nowMs,
    input.demoSpeedMultiplier ?? 1,
  );

  let currentBalance = state.treelings;
  const claimedSet = new Set<RestorationMilestoneId>(state.claimedMilestoneIds);
  const newlyClaimedMilestones: RestorationMilestoneDefinition[] = [];
  let totalMilestonePayout = 0;

  for (const milestone of MVP_RESTORATION_MILESTONES) {
    if (
      ecology.ecosystemHealth >= milestone.thresholdHealth &&
      !claimedSet.has(milestone.id)
    ) {
      const earnResult = earnTreelings(currentBalance, milestone.rewardTreelings);
      if (earnResult.ok) {
        currentBalance = earnResult.balance;
        claimedSet.add(milestone.id);
        newlyClaimedMilestones.push(milestone);
        totalMilestonePayout += earnResult.earned;
      }
    }
  }

  if (newlyClaimedMilestones.length === 0) {
    return {
      state,
      newlyClaimedMilestones: [],
      totalMilestonePayout: 0,
    };
  }

  return {
    state: {
      ...state,
      treelings: currentBalance,
      claimedMilestoneIds: Array.from(claimedSet),
    },
    newlyClaimedMilestones,
    totalMilestonePayout,
  };
}

/**
 * Clears one of the initial litter piles once, awards Treelings atomically,
 * and evaluates any newly crossed restoration milestones.
 */
export function clearLitter(
  state: MvpGameState,
  input: ClearLitterInput,
  content: MvpContentBundle,
): SimulationActionResult<{ readonly rewardEarned: number } & MilestoneClaimSummary> {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    return {
      ok: false,
      error: 'INVALID_TIMESTAMP',
      message: 'Timestamp must be a non-negative finite number.',
      state,
    };
  }

  const plot = content.plotsById[input.plotId];
  if (!plot) {
    return {
      ok: false,
      error: 'INVALID_PLOT',
      message: `Unknown plot "${input.plotId}".`,
      state,
    };
  }

  if (plot.initialThreat !== 'litter') {
    return {
      ok: false,
      error: 'NOT_A_LITTER_PLOT',
      message: `Plot "${input.plotId}" does not have a litter pile.`,
      state,
    };
  }

  if (state.clearedLitterPlotIds.includes(input.plotId)) {
    return {
      ok: false,
      error: 'ALREADY_CLEARED',
      message: `Litter on plot "${input.plotId}" has already been cleared.`,
      state,
    };
  }

  const earnResult = earnTreelings(state.treelings, MVP_LITTER_CLEAR_REWARD);
  if (!earnResult.ok) {
    return {
      ok: false,
      error:
        earnResult.error === 'INVALID_BALANCE' ? 'INVALID_BALANCE' : 'INVALID_QUANTITY',
      message: earnResult.message,
      state,
    };
  }

  const afterClear: MvpGameState = {
    ...state,
    treelings: earnResult.balance,
    clearedLitterPlotIds: [...state.clearedLitterPlotIds, input.plotId],
    lastHydratedAtMs: Math.max(state.lastHydratedAtMs, Math.trunc(input.nowMs)),
  };

  const withMilestones = claimEligibleRestorationMilestones(
    afterClear,
    { nowMs: input.nowMs, demoSpeedMultiplier: input.demoSpeedMultiplier ?? 1 },
    content,
  );

  return {
    ok: true,
    rewardEarned: earnResult.earned,
    newlyClaimedMilestones: withMilestones.newlyClaimedMilestones,
    totalMilestonePayout: withMilestones.totalMilestonePayout,
    state: withMilestones.state,
  };
}

/**
 * Atomically purchases 1 or more seeds of an active biome species.
 */
export function purchaseSeed(
  state: MvpGameState,
  input: PurchaseSeedInput,
  content: MvpContentBundle,
): SimulationActionResult<{ readonly totalCost: number; readonly newQuantity: number }> {
  const quantity = input.quantity ?? 1;
  if (!Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity <= 0) {
    return {
      ok: false,
      error: 'INVALID_QUANTITY',
      message: 'Seed purchase quantity must be a positive whole number.',
      state,
    };
  }

  const species = content.treesById[input.speciesId];
  if (!species) {
    return {
      ok: false,
      error: 'INVALID_SPECIES',
      message: `Species "${input.speciesId}" is not in the active biome catalog.`,
      state,
    };
  }

  const totalCost = species.seedCost * quantity;
  const spendResult = spendTreelings(state.treelings, totalCost);
  if (!spendResult.ok) {
    return {
      ok: false,
      error:
        spendResult.error === 'INSUFFICIENT_FUNDS'
          ? 'INSUFFICIENT_FUNDS'
          : spendResult.error === 'INVALID_BALANCE'
            ? 'INVALID_BALANCE'
            : 'INVALID_QUANTITY',
      message: spendResult.message,
      state,
    };
  }

  const currentQty = state.seedInventory[species.speciesId] ?? 0;
  const newQuantity = currentQty + quantity;

  return {
    ok: true,
    totalCost,
    newQuantity,
    state: {
      ...state,
      treelings: spendResult.balance,
      seedInventory: {
        ...state.seedInventory,
        [species.speciesId]: newQuantity,
      },
    },
  };
}

/**
 * Atomically purchases a deterministic seed bundle:
 * validates all bundle contents and costs BEFORE mutating balance or seedInventory.
 */
export function purchaseSeedBundle(
  state: MvpGameState,
  bundle: SeedBundleMarketplaceItem,
  content: MvpContentBundle,
): SimulationActionResult<{
  readonly totalCost: number;
  readonly grantedSeeds: readonly BundleContentEntry[];
}> {
  if (
    bundle.kind !== 'seed_bundle' ||
    bundle.isRandomized !== false ||
    bundle.guaranteedContents.length === 0
  ) {
    return {
      ok: false,
      error: 'INVALID_BUNDLE',
      message: 'Seed bundle definition is invalid or missing guaranteed contents.',
      state,
    };
  }

  const validatedEntries: BundleContentEntry[] = [];
  for (const entry of bundle.guaranteedContents) {
    if (!content.treesById[entry.speciesId]) {
      return {
        ok: false,
        error: 'INVALID_SPECIES',
        message: `Bundle references unknown species "${entry.speciesId}".`,
        state,
      };
    }
    if (
      !Number.isFinite(entry.quantity) ||
      !Number.isInteger(entry.quantity) ||
      entry.quantity <= 0
    ) {
      return {
        ok: false,
        error: 'INVALID_QUANTITY',
        message: `Bundle entry for "${entry.speciesId}" must have a positive whole quantity.`,
        state,
      };
    }
    validatedEntries.push({ speciesId: entry.speciesId, quantity: entry.quantity });
  }

  const spendResult = spendTreelings(state.treelings, bundle.costTreelings);
  if (!spendResult.ok) {
    return {
      ok: false,
      error:
        spendResult.error === 'INSUFFICIENT_FUNDS'
          ? 'INSUFFICIENT_FUNDS'
          : spendResult.error === 'INVALID_BALANCE'
            ? 'INVALID_BALANCE'
            : 'INVALID_QUANTITY',
      message: spendResult.message,
      state,
    };
  }

  const nextInventory: Record<string, number> = { ...state.seedInventory };
  for (const entry of validatedEntries) {
    nextInventory[entry.speciesId] =
      (nextInventory[entry.speciesId] ?? 0) + entry.quantity;
  }

  return {
    ok: true,
    totalCost: spendResult.spent,
    grantedSeeds: validatedEntries,
    state: {
      ...state,
      treelings: spendResult.balance,
      seedInventory: nextInventory,
    },
  };
}

/**
 * Atomically consumes 1 seed from inventory, plants it in a valid empty plot,
 * and evaluates any newly crossed restoration milestones.
 */
export function plantSeed(
  state: MvpGameState,
  input: PlantSeedInput,
  content: MvpContentBundle,
): SimulationActionResult<
  { readonly plantedTree: PlantedTreeState } & MilestoneClaimSummary
> {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    return {
      ok: false,
      error: 'INVALID_TIMESTAMP',
      message: 'Timestamp must be a non-negative finite number.',
      state,
    };
  }

  const plot = content.plotsById[input.plotId];
  if (!plot) {
    return {
      ok: false,
      error: 'INVALID_PLOT',
      message: `Unknown plot "${input.plotId}".`,
      state,
    };
  }

  const species = content.treesById[input.speciesId];
  if (!species) {
    return {
      ok: false,
      error: 'INVALID_SPECIES',
      message: `Species "${input.speciesId}" is not in the active biome catalog.`,
      state,
    };
  }

  if (isPlotBlockedByLitter(state, input.plotId, content)) {
    return {
      ok: false,
      error: 'PLOT_BLOCKED',
      message: `Plot "${input.plotId}" is blocked by litter and must be cleared first.`,
      state,
    };
  }

  if (state.plantedTrees.some((tree) => tree.plotId === input.plotId)) {
    return {
      ok: false,
      error: 'PLOT_OCCUPIED',
      message: `Plot "${input.plotId}" already has a planted tree.`,
      state,
    };
  }

  const availableSeeds = state.seedInventory[species.speciesId] ?? 0;
  if (!Number.isInteger(availableSeeds) || availableSeeds < 1) {
    return {
      ok: false,
      error: 'INSUFFICIENT_SEEDS',
      message: `No ${species.commonName} seeds available in inventory.`,
      state,
    };
  }

  const plantedAtMs = Math.trunc(input.nowMs);
  const plantedTree: PlantedTreeState = {
    instanceId: `${input.plotId}_${plantedAtMs}_${state.plantedTrees.length + 1}`,
    plotId: input.plotId,
    speciesId: species.speciesId,
    plantedAtMs,
    wateredCount: 0,
    growthBoostMs: 0,
    vitality: MVP_INITIAL_TREE_VITALITY,
    maturityRewardClaimed: false,
  };

  const afterPlant: MvpGameState = {
    ...state,
    seedInventory: {
      ...state.seedInventory,
      [species.speciesId]: availableSeeds - 1,
    },
    plantedTrees: [...state.plantedTrees, plantedTree],
    lastHydratedAtMs: Math.max(state.lastHydratedAtMs, plantedAtMs),
  };

  const withMilestones = claimEligibleRestorationMilestones(
    afterPlant,
    { nowMs: plantedAtMs, demoSpeedMultiplier: input.demoSpeedMultiplier ?? 1 },
    content,
  );

  return {
    ok: true,
    plantedTree,
    newlyClaimedMilestones: withMilestones.newlyClaimedMilestones,
    totalMilestonePayout: withMilestones.totalMilestonePayout,
    state: withMilestones.state,
  };
}

/**
 * Waters a planted tree:
 * - Max 2 waterings per tree
 * - Reduces remaining growth time by 35% without allowing negative remaining time
 * - Raises vitality from 85 to 100
 * - Evaluates any newly crossed restoration milestones
 */
export function waterTree(
  state: MvpGameState,
  input: WaterTreeInput,
  content: MvpContentBundle,
): SimulationActionResult<
  { readonly boostAddedMs: number; readonly wateredCount: number } & MilestoneClaimSummary
> {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    return {
      ok: false,
      error: 'INVALID_TIMESTAMP',
      message: 'Timestamp must be a non-negative finite number.',
      state,
    };
  }

  const treeIndex = state.plantedTrees.findIndex((t) => t.plotId === input.plotId);
  if (treeIndex === -1) {
    return {
      ok: false,
      error: 'TREE_NOT_FOUND',
      message: `No planted tree found on plot "${input.plotId}".`,
      state,
    };
  }

  const tree = state.plantedTrees[treeIndex];
  if (!tree) {
    return {
      ok: false,
      error: 'TREE_NOT_FOUND',
      message: `No planted tree found on plot "${input.plotId}".`,
      state,
    };
  }

  if (tree.wateredCount >= MVP_MAX_WATERINGS_PER_TREE) {
    return {
      ok: false,
      error: 'MAX_WATERINGS_REACHED',
      message: `This tree has already reached the maximum of ${MVP_MAX_WATERINGS_PER_TREE} waterings.`,
      state,
    };
  }

  const species = content.treesById[tree.speciesId];
  const plot = content.plotsById[tree.plotId];
  if (!species || !plot) {
    return {
      ok: false,
      error: 'INVALID_SPECIES',
      message: 'Planted tree references invalid species or plot.',
      state,
    };
  }

  const demoSpeed = input.demoSpeedMultiplier ?? 1;
  const growth = evaluatePlantedTreeGrowth(tree, species, plot, input.nowMs, demoSpeed);

  if (growth.isMature && tree.vitality >= MVP_WATERED_TREE_VITALITY) {
    return {
      ok: false,
      error: 'ALREADY_MATURE',
      message: 'This tree is already mature and fully hydrated.',
      state,
    };
  }

  const boostAddedMs = growth.isMature
    ? 0
    : Math.max(0, growth.effectiveRemainingMs * MVP_WATER_REMAINING_REDUCTION);
  const nextWateredCount = tree.wateredCount + 1;

  const updatedTree: PlantedTreeState = {
    ...tree,
    wateredCount: nextWateredCount,
    growthBoostMs: tree.growthBoostMs + boostAddedMs,
    vitality: MVP_WATERED_TREE_VITALITY,
  };

  const nextTrees = [...state.plantedTrees];
  nextTrees[treeIndex] = updatedTree;

  const afterWater: MvpGameState = {
    ...state,
    plantedTrees: nextTrees,
    lastHydratedAtMs: Math.max(state.lastHydratedAtMs, Math.trunc(input.nowMs)),
  };

  const withMilestones = claimEligibleRestorationMilestones(
    afterWater,
    { nowMs: input.nowMs, demoSpeedMultiplier: demoSpeed },
    content,
  );

  return {
    ok: true,
    boostAddedMs,
    wateredCount: nextWateredCount,
    newlyClaimedMilestones: withMilestones.newlyClaimedMilestones,
    totalMilestonePayout: withMilestones.totalMilestonePayout,
    state: withMilestones.state,
  };
}

/**
 * Pure deterministic wildlife rescue transition (e.g., Eastern Box Turtle):
 * - Rejects unknown animal, duplicate rescue, or any unmet habitat prerequisite
 * - Awards exact animal.rescuePayout (+75T for Eastern Box Turtle) strictly once
 * - Persists only rescuedAnimalIds (never derived eligibility)
 */
export function rescueAnimal(
  state: MvpGameState,
  input: RescueAnimalInput,
  content: MvpContentBundle,
): SimulationActionResult<
  { readonly animalId: string; readonly rewardEarned: number } & MilestoneClaimSummary
> {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    return {
      ok: false,
      error: 'INVALID_TIMESTAMP',
      message: 'Timestamp must be a non-negative finite number.',
      state,
    };
  }

  const animal = content.animalsById[input.animalId];
  if (!animal) {
    return {
      ok: false,
      error: 'INVALID_ANIMAL',
      message: `Unknown wildlife species "${input.animalId}".`,
      state,
    };
  }

  if (state.rescuedAnimalIds.includes(animal.animalId)) {
    return {
      ok: false,
      error: 'ALREADY_RESCUED',
      message: `${animal.commonName} has already been rescued and welcomed to Whispering Woods.`,
      state,
    };
  }

  const demoSpeed = input.demoSpeedMultiplier ?? 1;
  const eligibility = evaluateAnimalEligibility(
    animal,
    state,
    content,
    input.nowMs,
    demoSpeed,
  );

  if (!eligibility.eligible) {
    return {
      ok: false,
      error: 'PREREQUISITES_NOT_MET',
      message: `Habitat prerequisites for ${animal.commonName} are not yet complete.`,
      state,
    };
  }

  const earnResult = earnTreelings(state.treelings, animal.rescuePayout);
  if (!earnResult.ok) {
    return {
      ok: false,
      error:
        earnResult.error === 'INVALID_BALANCE' ? 'INVALID_BALANCE' : 'INVALID_QUANTITY',
      message: earnResult.message,
      state,
    };
  }

  const afterRescue: MvpGameState = {
    ...state,
    treelings: earnResult.balance,
    rescuedAnimalIds: [...state.rescuedAnimalIds, animal.animalId],
    lastHydratedAtMs: Math.max(state.lastHydratedAtMs, Math.trunc(input.nowMs)),
  };

  const withMilestones = claimEligibleRestorationMilestones(
    afterRescue,
    { nowMs: input.nowMs, demoSpeedMultiplier: demoSpeed },
    content,
  );

  return {
    ok: true,
    animalId: animal.animalId,
    rewardEarned: earnResult.earned,
    newlyClaimedMilestones: withMilestones.newlyClaimedMilestones,
    totalMilestonePayout: withMilestones.totalMilestonePayout,
    state: withMilestones.state,
  };
}

/**
 * Pure deterministic hydration advancing forest state to explicit nowMs:
 * - Zero offline vitality decay
 * - Awards each newly matured tree's maturityPayout strictly once
 * - Awards any newly crossed restoration milestones strictly once (including multiple in one hydration)
 */
export function hydrateForestState(
  state: MvpGameState,
  input: HydrateForestInput,
  content: MvpContentBundle,
): HydrateForestResult {
  if (!Number.isFinite(input.nowMs) || input.nowMs < 0) {
    throw new RangeError(
      `nowMs must be a non-negative finite number, received: ${String(input.nowMs)}`,
    );
  }

  const demoSpeed = input.demoSpeedMultiplier ?? 1;
  let currentBalance = state.treelings;
  let totalMaturityPayout = 0;
  const newlyMaturedPlotIds: string[] = [];
  let treesChanged = false;

  const nextTrees = state.plantedTrees.map((tree) => {
    if (tree.maturityRewardClaimed) {
      return tree;
    }

    const species = content.treesById[tree.speciesId];
    const plot = content.plotsById[tree.plotId];
    if (!species || !plot) {
      return tree;
    }

    const growth = evaluatePlantedTreeGrowth(tree, species, plot, input.nowMs, demoSpeed);
    if (!growth.isMature) {
      return tree;
    }

    const earnResult = earnTreelings(currentBalance, species.maturityPayout);
    if (!earnResult.ok) {
      return tree;
    }

    currentBalance = earnResult.balance;
    totalMaturityPayout += earnResult.earned;
    newlyMaturedPlotIds.push(tree.plotId);
    treesChanged = true;

    return {
      ...tree,
      maturityRewardClaimed: true,
    };
  });

  const nextHydratedAtMs = Math.max(state.lastHydratedAtMs, Math.trunc(input.nowMs));
  const afterMaturity: MvpGameState =
    treesChanged || nextHydratedAtMs !== state.lastHydratedAtMs
      ? {
          ...state,
          treelings: currentBalance,
          plantedTrees: treesChanged ? nextTrees : state.plantedTrees,
          lastHydratedAtMs: nextHydratedAtMs,
        }
      : state;

  const withMilestones = claimEligibleRestorationMilestones(
    afterMaturity,
    { nowMs: input.nowMs, demoSpeedMultiplier: demoSpeed },
    content,
  );

  return {
    state: withMilestones.state,
    newlyMaturedPlotIds,
    totalMaturityPayout,
    newlyClaimedMilestones: withMilestones.newlyClaimedMilestones,
    totalMilestonePayout: withMilestones.totalMilestonePayout,
  };
}
