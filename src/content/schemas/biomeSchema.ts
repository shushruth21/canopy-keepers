import { z } from 'zod';
import { soilZoneSchema } from './treeSpeciesSchema';

/**
 * Runtime schema validation for Biome and ecological Plot definitions.
 */

const snakeCaseIdSchema = z
  .string()
  .min(2, 'Identifier must be at least 2 characters.')
  .regex(/^[a-z0-9_]+$/, 'Identifier must use lowercase snake_case.');

export const mvpThreatTypeSchema = z.enum(['litter']);

export const plotDefinitionSchema = z.object({
  plotId: snakeCaseIdSchema,
  biomeId: snakeCaseIdSchema,
  label: z.string().min(2, 'Plot label is required.'),
  nx: z.number().min(0.05, 'nx must be within [0.05, 0.95].').max(0.95),
  ny: z.number().min(0.05, 'ny must be within [0.05, 0.95].').max(0.95),
  tabOrder: z.number().int().positive('tabOrder must be a positive integer.'),
  soilZone: soilZoneSchema,
  initialThreat: mvpThreatTypeSchema.nullable(),
});

export const biomeDefinitionSchema = z
  .object({
    biomeId: snakeCaseIdSchema,
    name: z.string().min(2, 'Biome name is required.'),
    ecosystemType: z.string().min(3, 'ecosystemType is required.'),
    targetPlotCount: z.number().int().positive('targetPlotCount must be positive.'),
    plots: z.array(plotDefinitionSchema).min(1, 'Biome must contain at least one plot.'),
    nativeTreeSpeciesIds: z
      .array(snakeCaseIdSchema)
      .min(1, 'Biome must declare at least one native tree species.'),
    nativeAnimalSpeciesIds: z
      .array(snakeCaseIdSchema)
      .min(1, 'Biome must declare at least one native animal species.'),
    conservationLesson: z.string().min(15, 'conservationLesson is required.'),
    sourceRef: z.string().min(3, 'sourceRef is required for educational integrity.'),
    reviewedDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'reviewedDate must follow YYYY-MM-DD format.'),
  })
  .superRefine((biome, ctx) => {
    if (biome.targetPlotCount > biome.plots.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['targetPlotCount'],
        message: `targetPlotCount (${biome.targetPlotCount}) cannot exceed total plots (${biome.plots.length}).`,
      });
    }

    const seenPlotIds = new Set<string>();
    const seenTabOrders = new Set<number>();

    biome.plots.forEach((plot, index) => {
      if (plot.biomeId !== biome.biomeId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plots', index, 'biomeId'],
          message: `Plot "${plot.plotId}" references biome "${plot.biomeId}" instead of "${biome.biomeId}".`,
        });
      }

      if (seenPlotIds.has(plot.plotId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plots', index, 'plotId'],
          message: `Duplicate plotId "${plot.plotId}".`,
        });
      }
      seenPlotIds.add(plot.plotId);

      if (seenTabOrders.has(plot.tabOrder)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['plots', index, 'tabOrder'],
          message: `Duplicate tabOrder "${plot.tabOrder}".`,
        });
      }
      seenTabOrders.add(plot.tabOrder);
    });

    const seenTrees = new Set<string>();
    biome.nativeTreeSpeciesIds.forEach((speciesId, index) => {
      if (seenTrees.has(speciesId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nativeTreeSpeciesIds', index],
          message: `Duplicate nativeTreeSpeciesId "${speciesId}".`,
        });
      }
      seenTrees.add(speciesId);
    });

    const seenAnimals = new Set<string>();
    biome.nativeAnimalSpeciesIds.forEach((animalId, index) => {
      if (seenAnimals.has(animalId)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nativeAnimalSpeciesIds', index],
          message: `Duplicate nativeAnimalSpeciesId "${animalId}".`,
        });
      }
      seenAnimals.add(animalId);
    });
  });

export type PlotDefinition = z.infer<typeof plotDefinitionSchema>;
export type BiomeDefinition = z.infer<typeof biomeDefinitionSchema>;
