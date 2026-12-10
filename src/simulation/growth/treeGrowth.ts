import type { PlotDefinition } from '../../content/schemas/biomeSchema';
import type { TreeSpeciesRecord } from '../../content/schemas/treeSpeciesSchema';
import type { GrowthStage } from '../../types/domain';
import {
  MVP_NON_PREFERRED_ZONE_SPEED,
  MVP_PREFERRED_ZONE_SPEED,
  type PlantedTreeState,
} from '../state/types';

/**
 * Pure deterministic timestamp-based growth calculator.
 * Accepts explicit timestamps so tests never depend on Date.now() or wall-clock timers.
 */

export interface GrowthCalculationInput {
  readonly plantedAtMs: number;
  readonly nowMs: number;
  readonly durationMs: number;
  readonly boostMs?: number;
  readonly speedMultiplier?: number;
}

export interface GrowthCalculationResult {
  /** Clamped normalized progress in [0, 1]. */
  readonly progress: number;
  /** Discrete GDD growth stage (0 = Seed, 1 = Sprout, 2 = Sapling, 3 = Mature). */
  readonly stage: GrowthStage;
  readonly isMature: boolean;
  /** Remaining wall-clock milliseconds before reaching maturity (0 when mature). */
  readonly remainingMs: number;
}

export interface EvaluatedTreeGrowth extends GrowthCalculationResult {
  /** Remaining effective (pre-speedMultiplier) growth milliseconds in [0, durationMs]. */
  readonly effectiveRemainingMs: number;
  readonly zoneSpeedMultiplier: number;
  readonly isPreferredZone: boolean;
}

export function deriveGrowthStage(progress: number): GrowthStage {
  if (progress >= 1) {
    return 3;
  }
  if (progress >= 0.5) {
    return 2;
  }
  if (progress >= 0.15) {
    return 1;
  }
  return 0;
}

export function isPreferredSoilZone(
  species: TreeSpeciesRecord,
  plot: PlotDefinition,
): boolean {
  return species.preferredZones.includes(plot.soilZone);
}

export function getZoneSpeedMultiplier(
  species: TreeSpeciesRecord,
  plot: PlotDefinition,
): number {
  return isPreferredSoilZone(species, plot)
    ? MVP_PREFERRED_ZONE_SPEED
    : MVP_NON_PREFERRED_ZONE_SPEED;
}

/**
 * Computes deterministic growth state for a planted tree given explicit timestamps.
 */
export function calculateGrowthProgress(
  input: GrowthCalculationInput,
): GrowthCalculationResult {
  const { plantedAtMs, nowMs, durationMs, boostMs = 0, speedMultiplier = 1 } = input;

  if (!Number.isFinite(plantedAtMs) || !Number.isFinite(nowMs)) {
    throw new RangeError('Timestamps plantedAtMs and nowMs must be finite numbers.');
  }

  if (!Number.isFinite(durationMs) || durationMs <= 0) {
    throw new RangeError(
      `Tree growth durationMs must be a positive finite number, received: ${String(durationMs)}`,
    );
  }

  if (!Number.isFinite(boostMs) || boostMs < 0) {
    throw new RangeError(
      `Tree growth boostMs must be a non-negative finite number, received: ${String(boostMs)}`,
    );
  }

  if (!Number.isFinite(speedMultiplier) || speedMultiplier <= 0) {
    throw new RangeError(
      `Tree growth speedMultiplier must be a positive finite number, received: ${String(speedMultiplier)}`,
    );
  }

  const rawElapsedMs = Math.max(0, nowMs - plantedAtMs);
  const effectiveElapsedMs = rawElapsedMs * speedMultiplier + boostMs;
  const progress = Math.min(1, Math.max(0, effectiveElapsedMs / durationMs));
  const stage = deriveGrowthStage(progress);
  const isMature = progress >= 1;
  const remainingEffectiveMs = Math.max(0, durationMs - effectiveElapsedMs);
  const remainingMs = isMature ? 0 : Math.ceil(remainingEffectiveMs / speedMultiplier);

  return {
    progress,
    stage,
    isMature,
    remainingMs,
  };
}

/**
 * Evaluates a persisted PlantedTreeState against its static species and plot soil zone.
 */
export function evaluatePlantedTreeGrowth(
  tree: PlantedTreeState,
  species: TreeSpeciesRecord,
  plot: PlotDefinition,
  nowMs: number,
  demoSpeedMultiplier = 1,
): EvaluatedTreeGrowth {
  if (!Number.isFinite(demoSpeedMultiplier) || demoSpeedMultiplier <= 0) {
    throw new RangeError(
      `demoSpeedMultiplier must be a positive finite number, received: ${String(demoSpeedMultiplier)}`,
    );
  }

  const preferred = isPreferredSoilZone(species, plot);
  const zoneSpeedMultiplier = preferred
    ? MVP_PREFERRED_ZONE_SPEED
    : MVP_NON_PREFERRED_ZONE_SPEED;
  const combinedSpeed = zoneSpeedMultiplier * demoSpeedMultiplier;
  const durationMs = species.growthDurationSec * 1000;

  const base = calculateGrowthProgress({
    plantedAtMs: tree.plantedAtMs,
    nowMs,
    durationMs,
    boostMs: tree.growthBoostMs,
    speedMultiplier: combinedSpeed,
  });

  const rawElapsedMs = Math.max(0, nowMs - tree.plantedAtMs);
  const effectiveElapsedMs = rawElapsedMs * combinedSpeed + tree.growthBoostMs;
  const effectiveRemainingMs = Math.max(0, durationMs - effectiveElapsedMs);

  return {
    ...base,
    effectiveRemainingMs,
    zoneSpeedMultiplier,
    isPreferredZone: preferred,
  };
}
