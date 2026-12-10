import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import {
  evaluateForestEcology,
  MVP_RESTORATION_MILESTONES,
  type ForestEcologySnapshot,
  type MvpGameState,
} from '../../simulation';

/**
 * Minimal store slice needed by Phaser's local growth sync tick.
 * Kept narrow so tests can verify maturity & milestone hydration safety cleanly without WebGL.
 */
export interface GrowthSyncStoreAdapter {
  getState: () => {
    readonly gameState: MvpGameState;
    readonly growthSpeedMultiplier?: number;
    readonly hydrateNow: (nowMs?: number) => number;
  };
}

export interface GrowthTickEvaluation {
  readonly ecology: ForestEcologySnapshot;
  readonly hasGrowingTrees: boolean;
  readonly triggeredHydration: boolean;
  readonly payout: number;
}

/**
 * Evaluates current derived growth & ecology at `nowMs` using pure simulation helpers.
 * Calls `hydrateNow(nowMs)` ONLY when at least one unclaimed tree has newly matured
 * OR at least one unclaimed restoration milestone threshold has been crossed.
 * Guarantees zero per-frame store writes and zero duplicate payouts.
 */
export function evaluateAndSyncMaturity(
  store: GrowthSyncStoreAdapter,
  content: MvpContentBundle,
  nowMs: number,
): GrowthTickEvaluation {
  const { gameState: initialState, growthSpeedMultiplier = 1 } = store.getState();
  const initialEcology = evaluateForestEcology(
    initialState,
    content,
    nowMs,
    growthSpeedMultiplier,
  );

  let needsHydration = false;
  let hasGrowingTrees = false;

  for (const tree of initialState.plantedTrees) {
    const growth = initialEcology.treeGrowthByPlotId[tree.plotId];
    if (!growth) {
      continue;
    }

    if (growth.isMature) {
      if (!tree.maturityRewardClaimed) {
        needsHydration = true;
      }
    } else {
      hasGrowingTrees = true;
    }
  }

  if (!needsHydration) {
    const claimedSet = new Set(initialState.claimedMilestoneIds);
    for (const milestone of MVP_RESTORATION_MILESTONES) {
      if (
        initialEcology.ecosystemHealth >= milestone.thresholdHealth &&
        !claimedSet.has(milestone.id)
      ) {
        needsHydration = true;
        break;
      }
    }
  }

  if (!needsHydration) {
    return {
      ecology: initialEcology,
      hasGrowingTrees,
      triggeredHydration: false,
      payout: 0,
    };
  }

  const payout = store.getState().hydrateNow(nowMs);
  const { gameState: updatedState, growthSpeedMultiplier: updatedSpeed = 1 } =
    store.getState();
  const updatedEcology = evaluateForestEcology(
    updatedState,
    content,
    nowMs,
    updatedSpeed,
  );

  return {
    ecology: updatedEcology,
    hasGrowingTrees,
    triggeredHydration: true,
    payout,
  };
}
