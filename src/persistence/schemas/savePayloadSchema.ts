import { z } from 'zod';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import {
  createTreelingsBalance,
  MVP_MAX_WATERINGS_PER_TREE,
  type MvpGameState,
} from '../../simulation';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type SaveEnvelope,
} from '../interfaces/SaveRepository';

/**
 * Strict Zod validation for versioned MVP save envelopes.
 * Rejects malformed structures, duplicate IDs, out-of-catalog references,
 * and unexpected derived properties (via .strict()).
 */

const plantedTreePayloadSchema = z
  .object({
    instanceId: z.string().min(1),
    plotId: z.string().min(1),
    speciesId: z.string().min(1),
    plantedAtMs: z.number().finite().nonnegative(),
    wateredCount: z.number().int().min(0).max(MVP_MAX_WATERINGS_PER_TREE),
    growthBoostMs: z.number().finite().nonnegative(),
    vitality: z.number().finite().min(0).max(100),
    maturityRewardClaimed: z.boolean(),
  })
  .strict();

const milestoneIdSchema = z.enum(['health_25', 'health_50', 'health_80']);

const mvpGamePayloadSchema = z
  .object({
    treelings: z.number().int().nonnegative(),
    biomeId: z.string().min(2),
    clearedLitterPlotIds: z.array(z.string().min(1)),
    seedInventory: z.record(z.string(), z.number().int().nonnegative()),
    plantedTrees: z.array(plantedTreePayloadSchema),
    rescuedAnimalIds: z.array(z.string().min(1)),
    claimedMilestoneIds: z.array(milestoneIdSchema).optional().default([]),
    lastHydratedAtMs: z.number().finite().nonnegative(),
  })
  .strict();

const rawEnvelopeSchema = z
  .object({
    schemaVersion: z.number().int().positive(),
    savedAtMs: z.number().finite().nonnegative(),
    mode: z.enum(['normal', 'demo']),
    payload: mvpGamePayloadSchema,
  })
  .strict();

export type SaveValidationResult =
  | { readonly ok: true; readonly envelope: SaveEnvelope<MvpGameState> }
  | {
      readonly ok: false;
      readonly error: 'UNSUPPORTED_VERSION' | 'CORRUPTED_DATA';
      readonly errors: readonly string[];
    };

/**
 * Validates an unknown parsed save object against both the strict schema
 * and the active static MVP content catalog.
 */
export function validateSaveEnvelope(
  input: unknown,
  content: MvpContentBundle,
): SaveValidationResult {
  // Check schemaVersion early so newer/older valid-looking envelopes report UNSUPPORTED_VERSION cleanly.
  if (
    typeof input === 'object' &&
    input !== null &&
    'schemaVersion' in input &&
    typeof (input as { schemaVersion: unknown }).schemaVersion === 'number' &&
    (input as { schemaVersion: number }).schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      error: 'UNSUPPORTED_VERSION',
      errors: [
        `Save schemaVersion ${String((input as { schemaVersion: number }).schemaVersion)} does not match supported version ${CURRENT_SAVE_SCHEMA_VERSION}.`,
      ],
    };
  }

  const parsed = rawEnvelopeSchema.safeParse(input);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, error: 'CORRUPTED_DATA', errors };
  }

  const envelope = parsed.data;
  const { payload } = envelope;
  const errors: string[] = [];

  if (payload.biomeId !== content.biome.biomeId) {
    errors.push(
      `payload.biomeId: Expected "${content.biome.biomeId}", received "${payload.biomeId}".`,
    );
  }

  const seenCleared = new Set<string>();
  const litterSet = new Set(content.litterPlotIds);
  for (const plotId of payload.clearedLitterPlotIds) {
    if (!litterSet.has(plotId)) {
      errors.push(
        `payload.clearedLitterPlotIds: "${plotId}" is not a valid litter plot in "${content.biome.biomeId}".`,
      );
    }
    if (seenCleared.has(plotId)) {
      errors.push(`payload.clearedLitterPlotIds: Duplicate plotId "${plotId}".`);
    }
    seenCleared.add(plotId);
  }

  for (const speciesId of Object.keys(payload.seedInventory)) {
    if (!content.treesById[speciesId]) {
      errors.push(
        `payload.seedInventory: Unknown speciesId "${speciesId}" outside active biome catalog.`,
      );
    }
  }

  const seenInstanceIds = new Set<string>();
  const seenPlotIds = new Set<string>();
  payload.plantedTrees.forEach((tree, index) => {
    if (seenInstanceIds.has(tree.instanceId)) {
      errors.push(
        `payload.plantedTrees.${index}.instanceId: Duplicate instanceId "${tree.instanceId}".`,
      );
    }
    seenInstanceIds.add(tree.instanceId);

    if (!content.plotsById[tree.plotId]) {
      errors.push(
        `payload.plantedTrees.${index}.plotId: Unknown plotId "${tree.plotId}".`,
      );
    }
    if (seenPlotIds.has(tree.plotId)) {
      errors.push(
        `payload.plantedTrees.${index}.plotId: Duplicate planted tree on plotId "${tree.plotId}".`,
      );
    }
    seenPlotIds.add(tree.plotId);

    if (litterSet.has(tree.plotId) && !seenCleared.has(tree.plotId)) {
      errors.push(
        `payload.plantedTrees.${index}.plotId: Tree planted on uncleared litter plot "${tree.plotId}".`,
      );
    }

    if (!content.treesById[tree.speciesId]) {
      errors.push(
        `payload.plantedTrees.${index}.speciesId: Unknown speciesId "${tree.speciesId}".`,
      );
    }
  });

  const seenAnimals = new Set<string>();
  for (const animalId of payload.rescuedAnimalIds) {
    if (!content.animalsById[animalId]) {
      errors.push(`payload.rescuedAnimalIds: Unknown animalId "${animalId}".`);
    }
    if (seenAnimals.has(animalId)) {
      errors.push(`payload.rescuedAnimalIds: Duplicate animalId "${animalId}".`);
    }
    seenAnimals.add(animalId);
  }

  const seenMilestones = new Set<string>();
  for (const milestoneId of payload.claimedMilestoneIds) {
    if (seenMilestones.has(milestoneId)) {
      errors.push(`payload.claimedMilestoneIds: Duplicate milestoneId "${milestoneId}".`);
    }
    seenMilestones.add(milestoneId);
  }

  if (errors.length > 0) {
    return { ok: false, error: 'CORRUPTED_DATA', errors };
  }

  // Normalize missing catalog seed keys to 0 safely.
  const normalizedInventory: Record<string, number> = {};
  for (const species of content.trees) {
    normalizedInventory[species.speciesId] =
      payload.seedInventory[species.speciesId] ?? 0;
  }

  const validatedState: MvpGameState = {
    treelings: createTreelingsBalance(payload.treelings),
    biomeId: payload.biomeId,
    clearedLitterPlotIds: [...payload.clearedLitterPlotIds],
    seedInventory: normalizedInventory,
    plantedTrees: payload.plantedTrees.map((tree) => ({ ...tree })),
    rescuedAnimalIds: [...payload.rescuedAnimalIds],
    claimedMilestoneIds: [...payload.claimedMilestoneIds],
    lastHydratedAtMs: payload.lastHydratedAtMs,
  };

  return {
    ok: true,
    envelope: {
      schemaVersion: envelope.schemaVersion,
      savedAtMs: envelope.savedAtMs,
      mode: envelope.mode,
      payload: validatedState,
    },
  };
}
