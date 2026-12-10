import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import { createTreelingsBalance, type TreelingsBalance } from '../economy/treelings';

/**
 * Authoritative persistent MVP game state types & locked simulation constants.
 * Derived metrics (Ecosystem Health, Biodiversity, Growth Stage, Habitat Tags,
 * Wildlife Eligibility) are intentionally NEVER stored here.
 */

export const MVP_INITIAL_TREELINGS = 150;
export const MVP_LITTER_CLEAR_REWARD = 15;
export const MVP_INITIAL_TREE_VITALITY = 85;
export const MVP_WATERED_TREE_VITALITY = 100;
export const MVP_MAX_WATERINGS_PER_TREE = 2;
export const MVP_WATER_REMAINING_REDUCTION = 0.35;
export const MVP_PREFERRED_ZONE_SPEED = 1.2;
export const MVP_NON_PREFERRED_ZONE_SPEED = 0.8;
export const MVP_NORMAL_SPEED_MULTIPLIER = 1;
export const MVP_DEMO_SPEED_MULTIPLIER = 2;
export const MVP_VICTORY_HEALTH_THRESHOLD = 80;

export type RestorationMilestoneId = 'health_25' | 'health_50' | 'health_80';

export interface RestorationMilestoneDefinition {
  readonly id: RestorationMilestoneId;
  readonly thresholdHealth: number;
  readonly rewardTreelings: number;
  readonly label: string;
}

export const MVP_RESTORATION_MILESTONES: readonly RestorationMilestoneDefinition[] = [
  {
    id: 'health_25',
    thresholdHealth: 25,
    rewardTreelings: 50,
    label: 'Sprouting Hope (25% Health)',
  },
  {
    id: 'health_50',
    thresholdHealth: 50,
    rewardTreelings: 100,
    label: 'Growing Sanctuary (50% Health)',
  },
  {
    id: 'health_80',
    thresholdHealth: 80,
    rewardTreelings: 200,
    label: 'Restored Ecosystem (80% Health)',
  },
];

export const MVP_STARTER_SEEDS: Readonly<Record<string, number>> = {
  serviceberry: 1,
  paper_birch: 1,
  white_oak: 0,
};

export interface PlantedTreeState {
  readonly instanceId: string;
  readonly plotId: string;
  readonly speciesId: string;
  readonly plantedAtMs: number;
  readonly wateredCount: number;
  readonly growthBoostMs: number;
  readonly vitality: number;
  readonly maturityRewardClaimed: boolean;
}

export interface MvpGameState {
  readonly treelings: TreelingsBalance;
  readonly biomeId: string;
  readonly clearedLitterPlotIds: readonly string[];
  readonly seedInventory: Readonly<Record<string, number>>;
  readonly plantedTrees: readonly PlantedTreeState[];
  readonly rescuedAnimalIds: readonly string[];
  readonly claimedMilestoneIds: readonly RestorationMilestoneId[];
  readonly lastHydratedAtMs: number;
}

/**
 * Creates a clean deterministic initial MVP snapshot using an explicit timestamp.
 */
export function createInitialMvpState(
  content: MvpContentBundle,
  nowMs: number,
): MvpGameState {
  if (!Number.isFinite(nowMs) || nowMs < 0) {
    throw new RangeError(
      `nowMs must be a non-negative finite number, received: ${String(nowMs)}`,
    );
  }

  const seedInventory: Record<string, number> = {};
  for (const species of content.trees) {
    seedInventory[species.speciesId] = MVP_STARTER_SEEDS[species.speciesId] ?? 0;
  }

  return {
    treelings: createTreelingsBalance(MVP_INITIAL_TREELINGS),
    biomeId: content.biome.biomeId,
    clearedLitterPlotIds: [],
    seedInventory,
    plantedTrees: [],
    rescuedAnimalIds: [],
    claimedMilestoneIds: [],
    lastHydratedAtMs: Math.trunc(nowMs),
  };
}
