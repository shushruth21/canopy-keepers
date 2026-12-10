import type { MvpContentBundle } from '../content/schemas/mvpContentValidator';
import {
  createInitialMvpState,
  hydrateForestState,
  type MvpGameState,
  type RestorationMilestoneDefinition,
} from '../simulation';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type PersistenceErrorCode,
  type SaveEnvelope,
  type SaveMode,
  type SaveRepository,
} from './interfaces/SaveRepository';

export interface LoadAndHydrateResult {
  readonly state: MvpGameState;
  readonly source: 'loaded' | 'default';
  readonly fallbackReason?: PersistenceErrorCode;
  readonly newlyMaturedPlotIds: readonly string[];
  readonly totalMaturityPayout: number;
  readonly newlyClaimedMilestones: readonly RestorationMilestoneDefinition[];
  readonly totalMilestonePayout: number;
}

/**
 * Loads a versioned save via SaveRepository and hydrates it deterministically at nowMs.
 * Falls back cleanly to a fresh initial MVP snapshot if no valid save exists.
 * Never mutates storage inside pure simulation functions.
 */
export function loadOrCreateHydratedState(
  repository: SaveRepository<MvpGameState>,
  content: MvpContentBundle,
  nowMs: number,
  demoSpeedMultiplier = 1,
): LoadAndHydrateResult {
  const loadResult = repository.load();

  if (!loadResult.ok) {
    return {
      state: createInitialMvpState(content, nowMs),
      source: 'default',
      fallbackReason: loadResult.error,
      newlyMaturedPlotIds: [],
      totalMaturityPayout: 0,
      newlyClaimedMilestones: [],
      totalMilestonePayout: 0,
    };
  }

  const hydrated = hydrateForestState(
    loadResult.value.payload,
    { nowMs, demoSpeedMultiplier },
    content,
  );

  return {
    state: hydrated.state,
    source: 'loaded',
    newlyMaturedPlotIds: hydrated.newlyMaturedPlotIds,
    totalMaturityPayout: hydrated.totalMaturityPayout,
    newlyClaimedMilestones: hydrated.newlyClaimedMilestones,
    totalMilestonePayout: hydrated.totalMilestonePayout,
  };
}

/**
 * Helper constructing a versioned SaveEnvelope for either normal or demo mode.
 */
export function createSaveEnvelope(
  state: MvpGameState,
  savedAtMs: number,
  mode: SaveMode = 'normal',
): SaveEnvelope<MvpGameState> {
  return {
    schemaVersion: CURRENT_SAVE_SCHEMA_VERSION,
    savedAtMs: Math.trunc(savedAtMs),
    mode,
    payload: state,
  };
}

/**
 * Helper constructing a versioned normal-mode SaveEnvelope at an explicit timestamp.
 */
export function createNormalSaveEnvelope(
  state: MvpGameState,
  savedAtMs: number,
): SaveEnvelope<MvpGameState> {
  return createSaveEnvelope(state, savedAtMs, 'normal');
}
