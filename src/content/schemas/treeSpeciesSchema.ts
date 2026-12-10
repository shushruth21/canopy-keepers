import { z } from 'zod';

/**
 * Runtime schema validation for static TreeSpecies content records.
 * Enforces GDD Section M.2 & Section N.1 (including mandatory educational citation metadata).
 */

export const canopyLayerSchema = z.enum(['understory', 'mid', 'canopy', 'emergent']);
export const soilZoneSchema = z.enum(['upland', 'fertile_loam', 'riparian']);

export const treeSpeciesSchema = z.object({
  speciesId: z
    .string()
    .min(2, 'speciesId must be at least 2 characters.')
    .regex(/^[a-z0-9_]+$/, 'speciesId must use lowercase snake_case.'),
  biomeId: z
    .string()
    .min(2, 'biomeId must be at least 2 characters.')
    .regex(/^[a-z0-9_]+$/, 'biomeId must use lowercase snake_case.'),
  commonName: z.string().min(2, 'commonName is required.'),
  scientificName: z.string().min(3, 'scientificName is required.'),
  canopyLayer: canopyLayerSchema,
  preferredZones: z
    .array(soilZoneSchema)
    .min(1, 'At least one preferred soil zone is required.'),
  growthDurationSec: z
    .number()
    .int('growthDurationSec must be a whole number of seconds.')
    .min(10, 'growthDurationSec must be at least 10 seconds per GDD.')
    .max(30, 'growthDurationSec must be at most 30 seconds per GDD.'),
  seedCost: z.number().int().positive('seedCost must be a positive integer.'),
  maturityPayout: z.number().int().positive('maturityPayout must be a positive integer.'),
  habitatTags: z.array(z.string().min(2)).min(1, 'At least one habitat tag is required.'),
  educationalFact: z
    .string()
    .min(15, 'educationalFact must be a meaningful explanation.'),
  sourceRef: z.string().min(3, 'sourceRef is required for educational integrity.'),
  reviewedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'reviewedDate must follow YYYY-MM-DD format.'),
});

export type TreeSpeciesRecord = z.infer<typeof treeSpeciesSchema>;

export type ContentValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly errors: readonly string[] };

/**
 * Validates an unknown static TreeSpecies object and returns clear human-readable field errors.
 */
export function validateTreeSpeciesRecord(
  input: unknown,
): ContentValidationResult<TreeSpeciesRecord> {
  const parsed = treeSpeciesSchema.safeParse(input);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }

  const errors = parsed.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${path}: ${issue.message}`;
  });

  return { ok: false, errors };
}
