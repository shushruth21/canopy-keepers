import { z } from 'zod';
import { animalSpeciesSchema, type AnimalSpeciesRecord } from './animalSpeciesSchema';
import {
  biomeDefinitionSchema,
  type BiomeDefinition,
  type PlotDefinition,
} from './biomeSchema';
import {
  treeSpeciesSchema,
  type ContentValidationResult,
  type TreeSpeciesRecord,
} from './treeSpeciesSchema';

/**
 * Cross-record validator ensuring the entire MVP content bundle is internally consistent:
 * - Rejects duplicate species/animal/plot IDs
 * - Rejects species outside the active biome catalog
 * - Rejects dangling biome catalog references
 * - Rejects impossible animal prerequisites (unknown speciesId, unachievable layer/tag, minCount > plots)
 */

const rawMvpBundleSchema = z.object({
  biome: biomeDefinitionSchema,
  trees: z.array(treeSpeciesSchema).min(1, 'At least one tree species is required.'),
  animals: z
    .array(animalSpeciesSchema)
    .min(1, 'At least one animal species is required.'),
});

export interface MvpContentBundle {
  readonly biome: BiomeDefinition;
  readonly trees: readonly TreeSpeciesRecord[];
  readonly animals: readonly AnimalSpeciesRecord[];
  readonly plotsById: Readonly<Record<string, PlotDefinition>>;
  readonly treesById: Readonly<Record<string, TreeSpeciesRecord>>;
  readonly animalsById: Readonly<Record<string, AnimalSpeciesRecord>>;
  readonly litterPlotIds: readonly string[];
}

export function validateMvpContentBundle(
  input: unknown,
): ContentValidationResult<MvpContentBundle> {
  const parsed = rawMvpBundleSchema.safeParse(input);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, errors };
  }

  const { biome, trees, animals } = parsed.data;
  const errors: string[] = [];

  const biomeTreeSet = new Set(biome.nativeTreeSpeciesIds);
  const biomeAnimalSet = new Set(biome.nativeAnimalSpeciesIds);

  const treesById: Record<string, TreeSpeciesRecord> = {};
  const availableLayers = new Set<string>();
  const availableHabitatTags = new Set<string>();

  trees.forEach((tree, index) => {
    if (treesById[tree.speciesId]) {
      errors.push(`trees.${index}.speciesId: Duplicate speciesId "${tree.speciesId}".`);
    } else {
      treesById[tree.speciesId] = tree;
    }

    if (tree.biomeId !== biome.biomeId) {
      errors.push(
        `trees.${index}.biomeId: Tree "${tree.speciesId}" belongs to biome "${tree.biomeId}" instead of "${biome.biomeId}".`,
      );
    }

    if (!biomeTreeSet.has(tree.speciesId)) {
      errors.push(
        `trees.${index}.speciesId: Tree "${tree.speciesId}" is not declared in biome "${biome.biomeId}" nativeTreeSpeciesIds.`,
      );
    }

    availableLayers.add(tree.canopyLayer);
    for (const tag of tree.habitatTags) {
      availableHabitatTags.add(tag);
    }
  });

  for (const declaredTreeId of biome.nativeTreeSpeciesIds) {
    if (!treesById[declaredTreeId]) {
      errors.push(
        `biome.nativeTreeSpeciesIds: Declared species "${declaredTreeId}" is missing from trees catalog.`,
      );
    }
  }

  const animalsById: Record<string, AnimalSpeciesRecord> = {};
  const maxPlots = biome.plots.length;

  animals.forEach((animal, index) => {
    if (animalsById[animal.animalId]) {
      errors.push(`animals.${index}.animalId: Duplicate animalId "${animal.animalId}".`);
    } else {
      animalsById[animal.animalId] = animal;
    }

    if (animal.biomeId !== biome.biomeId) {
      errors.push(
        `animals.${index}.biomeId: Animal "${animal.animalId}" belongs to biome "${animal.biomeId}" instead of "${biome.biomeId}".`,
      );
    }

    if (!biomeAnimalSet.has(animal.animalId)) {
      errors.push(
        `animals.${index}.animalId: Animal "${animal.animalId}" is not declared in biome "${biome.biomeId}" nativeAnimalSpeciesIds.`,
      );
    }

    animal.prerequisites.requiredMatureSpecies.forEach((req, reqIdx) => {
      if (!treesById[req.speciesId]) {
        errors.push(
          `animals.${index}.prerequisites.requiredMatureSpecies.${reqIdx}: Unknown speciesId "${req.speciesId}" not in active biome catalog.`,
        );
      }
      if (req.minCount > maxPlots) {
        errors.push(
          `animals.${index}.prerequisites.requiredMatureSpecies.${reqIdx}: minCount (${req.minCount}) exceeds total biome plots (${maxPlots}).`,
        );
      }
    });

    animal.prerequisites.requiredMatureLayers.forEach((req, reqIdx) => {
      const hasAnyMatchingLayer = req.layers.some((layer) => availableLayers.has(layer));
      if (!hasAnyMatchingLayer) {
        errors.push(
          `animals.${index}.prerequisites.requiredMatureLayers.${reqIdx}: None of layers [${req.layers.join(', ')}] exist in biome tree catalog.`,
        );
      }
      if (req.minCount > maxPlots) {
        errors.push(
          `animals.${index}.prerequisites.requiredMatureLayers.${reqIdx}: minCount (${req.minCount}) exceeds total biome plots (${maxPlots}).`,
        );
      }
    });

    animal.prerequisites.requiredHabitatTags.forEach((tag, tagIdx) => {
      if (!availableHabitatTags.has(tag)) {
        errors.push(
          `animals.${index}.prerequisites.requiredHabitatTags.${tagIdx}: Habitat tag "${tag}" is not emitted by any tree in biome "${biome.biomeId}".`,
        );
      }
    });
  });

  for (const declaredAnimalId of biome.nativeAnimalSpeciesIds) {
    if (!animalsById[declaredAnimalId]) {
      errors.push(
        `biome.nativeAnimalSpeciesIds: Declared animal "${declaredAnimalId}" is missing from animals catalog.`,
      );
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const plotsById: Record<string, PlotDefinition> = {};
  const litterPlotIds: string[] = [];
  for (const plot of biome.plots) {
    plotsById[plot.plotId] = plot;
    if (plot.initialThreat === 'litter') {
      litterPlotIds.push(plot.plotId);
    }
  }

  return {
    ok: true,
    data: {
      biome,
      trees,
      animals,
      plotsById,
      treesById,
      animalsById,
      litterPlotIds,
    },
  };
}
