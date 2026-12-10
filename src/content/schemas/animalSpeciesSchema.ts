import { z } from 'zod';
import { canopyLayerSchema } from './treeSpeciesSchema';

/**
 * Runtime schema validation for AnimalSpecies educational & prerequisite records.
 */

const snakeCaseIdSchema = z
  .string()
  .min(2, 'Identifier must be at least 2 characters.')
  .regex(/^[a-z0-9_]+$/, 'Identifier must use lowercase snake_case.');

export const iucnStatusSchema = z.enum(['LC', 'NT', 'VU', 'EN', 'CR']);
export const ecologicalTierSchema = z.enum(['indicator', 'keystone', 'flagship']);

export const requiredMatureSpeciesSchema = z.object({
  speciesId: snakeCaseIdSchema,
  minCount: z.number().int().positive('minCount must be a positive integer.'),
});

export const requiredMatureLayersSchema = z.object({
  layers: z.array(canopyLayerSchema).min(1, 'At least one canopy layer is required.'),
  minCount: z.number().int().positive('minCount must be a positive integer.'),
});

export const animalPrerequisitesSchema = z.object({
  minEcosystemHealth: z.number().min(0).max(100),
  requireAllLitterCleared: z.boolean(),
  requiredMatureSpecies: z.array(requiredMatureSpeciesSchema),
  requiredMatureLayers: z.array(requiredMatureLayersSchema),
  requiredHabitatTags: z.array(snakeCaseIdSchema).default([]),
});

export const animalSpeciesSchema = z.object({
  animalId: snakeCaseIdSchema,
  biomeId: snakeCaseIdSchema,
  commonName: z.string().min(2, 'commonName is required.'),
  scientificName: z.string().min(3, 'scientificName is required.'),
  iucnStatus: iucnStatusSchema,
  ecologicalTier: ecologicalTierSchema,
  rescuePayout: z.number().int().positive('rescuePayout must be a positive integer.'),
  prerequisites: animalPrerequisitesSchema,
  diet: z.string().min(5, 'diet summary is required.'),
  threats: z.string().min(5, 'threats summary is required.'),
  educationalFact: z
    .string()
    .min(15, 'educationalFact must be a meaningful explanation.'),
  sourceRef: z.string().min(3, 'sourceRef is required for educational integrity.'),
  reviewedDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'reviewedDate must follow YYYY-MM-DD format.'),
});

export type AnimalPrerequisites = z.infer<typeof animalPrerequisitesSchema>;
export type AnimalSpeciesRecord = z.infer<typeof animalSpeciesSchema>;
