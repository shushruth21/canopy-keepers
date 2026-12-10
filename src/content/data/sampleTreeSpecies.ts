import {
  validateTreeSpeciesRecord,
  type TreeSpeciesRecord,
} from '../schemas/treeSpeciesSchema';

/**
 * Single verified example content record demonstrating the static content validation boundary.
 * Full biome catalogs belong to Phase 3 and Phase 5.
 */
export const SAMPLE_TREE_SPECIES_RAW = {
  speciesId: 'serviceberry',
  biomeId: 'whispering_woods',
  commonName: 'Serviceberry',
  scientificName: 'Amelanchier arborea',
  canopyLayer: 'understory',
  preferredZones: ['fertile_loam'],
  growthDurationSec: 12,
  seedCost: 20,
  maturityPayout: 25,
  habitatTags: ['berry_food', 'pollinator_flowers', 'understory_cover'],
  educationalFact:
    'Serviceberry shrubs bloom early in spring for native bees and produce summer berries eaten by woodland turtles and songbirds.',
  sourceRef: 'USDA Forest Service Plant Guide',
  reviewedDate: '2026-12-09',
} as const;

export function loadValidatedSampleTreeSpecies(): TreeSpeciesRecord {
  const result = validateTreeSpeciesRecord(SAMPLE_TREE_SPECIES_RAW);
  if (!result.ok) {
    throw new Error(`Invalid sample tree species content: ${result.errors.join('; ')}`);
  }
  return result.data;
}
