import {
  validateMvpContentBundle,
  type MvpContentBundle,
} from '../schemas/mvpContentValidator';

/**
 * Locked Phase 3 MVP static content for Whispering Woods (ADR-10 & GDD Section P.1).
 *
 * Strictly scoped to:
 * - 1 biome (Whispering Woods) with 12 ecological plots (2 initially blocked by litter, 10 empty)
 * - 3 native tree species (Serviceberry, Paper Birch, White Oak)
 * - 1 native wildlife species (Eastern Box Turtle, Terrapene carolina, IUCN VU)
 */

export const WHISPERING_WOODS_MVP_RAW = {
  biome: {
    biomeId: 'whispering_woods',
    name: 'Whispering Woods',
    ecosystemType: 'Eastern North American Temperate Woodland',
    targetPlotCount: 10,
    nativeTreeSpeciesIds: ['serviceberry', 'paper_birch', 'white_oak'],
    nativeAnimalSpeciesIds: ['eastern_box_turtle'],
    conservationLesson:
      'Healthy temperate woodlands depend on clean soil and diverse native layers—understory berry shrubs, mid-story shade trees, and tall canopy oaks—rather than monocultures.',
    sourceRef: 'USDA Forest Service Eastern Forest Ecology Guide',
    reviewedDate: '2026-12-09',
    plots: [
      {
        plotId: 'ww_plot_01',
        biomeId: 'whispering_woods',
        label: 'North Ridge Upland',
        nx: 0.14,
        ny: 0.54,
        tabOrder: 1,
        soilZone: 'upland',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_02',
        biomeId: 'whispering_woods',
        label: 'Sunny Slope Upland',
        nx: 0.27,
        ny: 0.49,
        tabOrder: 2,
        soilZone: 'upland',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_03',
        biomeId: 'whispering_woods',
        label: 'Trailhead Clearing (Litter)',
        nx: 0.22,
        ny: 0.67,
        tabOrder: 3,
        soilZone: 'fertile_loam',
        initialThreat: 'litter',
      },
      {
        plotId: 'ww_plot_04',
        biomeId: 'whispering_woods',
        label: 'West Meadow Loam',
        nx: 0.36,
        ny: 0.6,
        tabOrder: 4,
        soilZone: 'fertile_loam',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_05',
        biomeId: 'whispering_woods',
        label: 'Upper Creek Bank',
        nx: 0.48,
        ny: 0.52,
        tabOrder: 5,
        soilZone: 'riparian',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_06',
        biomeId: 'whispering_woods',
        label: 'Creek Bend Riparian',
        nx: 0.53,
        ny: 0.68,
        tabOrder: 6,
        soilZone: 'riparian',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_07',
        biomeId: 'whispering_woods',
        label: 'Lower Stream Edge',
        nx: 0.41,
        ny: 0.81,
        tabOrder: 7,
        soilZone: 'riparian',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_08',
        biomeId: 'whispering_woods',
        label: 'Picnic Glade (Litter)',
        nx: 0.63,
        ny: 0.58,
        tabOrder: 8,
        soilZone: 'fertile_loam',
        initialThreat: 'litter',
      },
      {
        plotId: 'ww_plot_09',
        biomeId: 'whispering_woods',
        label: 'Mossy Hollow Loam',
        nx: 0.68,
        ny: 0.76,
        tabOrder: 9,
        soilZone: 'fertile_loam',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_10',
        biomeId: 'whispering_woods',
        label: 'East Woodland Loam',
        nx: 0.78,
        ny: 0.63,
        tabOrder: 10,
        soilZone: 'fertile_loam',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_11',
        biomeId: 'whispering_woods',
        label: 'Oak Crest Upland',
        nx: 0.74,
        ny: 0.48,
        tabOrder: 11,
        soilZone: 'upland',
        initialThreat: null,
      },
      {
        plotId: 'ww_plot_12',
        biomeId: 'whispering_woods',
        label: 'Far Ridge Upland',
        nx: 0.87,
        ny: 0.53,
        tabOrder: 12,
        soilZone: 'upland',
        initialThreat: null,
      },
    ],
  },
  trees: [
    {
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
    },
    {
      speciesId: 'paper_birch',
      biomeId: 'whispering_woods',
      commonName: 'Paper Birch',
      scientificName: 'Betula papyrifera',
      canopyLayer: 'mid',
      preferredZones: ['fertile_loam', 'riparian'],
      growthDurationSec: 16,
      seedCost: 25,
      maturityPayout: 30,
      habitatTags: ['mid_canopy', 'stream_shade'],
      educationalFact:
        'Paper Birch is a fast-growing native pioneer tree whose mid-story branches cool woodland streams and shelter young saplings.',
      sourceRef: 'USDA Forest Service Silvics of North America',
      reviewedDate: '2026-12-09',
    },
    {
      speciesId: 'white_oak',
      biomeId: 'whispering_woods',
      commonName: 'White Oak',
      scientificName: 'Quercus alba',
      canopyLayer: 'canopy',
      preferredZones: ['upland', 'fertile_loam'],
      growthDurationSec: 24,
      seedCost: 45,
      maturityPayout: 55,
      habitatTags: ['tall_canopy', 'acorn_food', 'nesting_cavity'],
      educationalFact:
        'White Oak is a keystone temperate canopy tree supporting hundreds of native caterpillars, nesting birds, and forest-floor mammals with nutrient-rich acorns.',
      sourceRef: 'USDA Forest Service Silvics of North America',
      reviewedDate: '2026-12-09',
    },
  ],
  animals: [
    {
      animalId: 'eastern_box_turtle',
      biomeId: 'whispering_woods',
      commonName: 'Eastern Box Turtle',
      scientificName: 'Terrapene carolina',
      iucnStatus: 'VU',
      ecologicalTier: 'indicator',
      rescuePayout: 75,
      prerequisites: {
        minEcosystemHealth: 45,
        requireAllLitterCleared: true,
        requiredMatureSpecies: [{ speciesId: 'serviceberry', minCount: 1 }],
        requiredMatureLayers: [{ layers: ['mid', 'canopy'], minCount: 2 }],
        requiredHabitatTags: ['berry_food', 'understory_cover'],
      },
      diet: 'Omnivorous: woodland berries, mushrooms, earthworms, beetles, and leafy understory plants.',
      threats:
        'Habitat loss, road fragmentation, litter entanglement, and illegal pet-trade collection.',
      educationalFact:
        'Eastern Box Turtles disperse native berry seeds across the forest floor and can live over 50 years in healthy, connected woodlands.',
      sourceRef:
        'IUCN Red List of Threatened Species — Terrapene carolina (van Dijk, P.P., 2011; assessed Vulnerable VU)',
      reviewedDate: '2026-12-09',
    },
  ],
} as const;

let cachedMvpBundle: MvpContentBundle | null = null;

/**
 * Loads and Zod-validates the locked Whispering Woods MVP content bundle once.
 */
export function loadWhisperingWoodsMvpContent(): MvpContentBundle {
  if (cachedMvpBundle) {
    return cachedMvpBundle;
  }

  const result = validateMvpContentBundle(WHISPERING_WOODS_MVP_RAW);
  if (!result.ok) {
    throw new Error(
      `Invalid Whispering Woods MVP content bundle:\n${result.errors.join('\n')}`,
    );
  }

  cachedMvpBundle = result.data;
  return cachedMvpBundle;
}
