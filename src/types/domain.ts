/**
 * Lightweight shared domain primitives referenced across simulation, content, persistence, and UI layers.
 */

export type CanopyLayer = 'understory' | 'mid' | 'canopy' | 'emergent';

export type SoilZone = 'upland' | 'fertile_loam' | 'riparian';

/**
 * 0 = Planted Seed, 1 = Sprout (15–49%), 2 = Sapling (50–99%), 3 = Mature Tree (100%).
 */
export type GrowthStage = 0 | 1 | 2 | 3;

export const GROWTH_STAGE_WEIGHTS: Record<GrowthStage, number> = {
  0: 0.1,
  1: 0.3,
  2: 0.65,
  3: 1.0,
};

/**
 * Three visual restoration tiers for the MVP biome diorama.
 */
export type VisualRestorationTier = 'damaged' | 'sprouting' | 'restored';

/**
 * Official IUCN Red List categories used for honest conservation literacy.
 */
export type IucnStatus = 'LC' | 'NT' | 'VU' | 'EN' | 'CR';

/**
 * Ecological classification replacing game loot rarity.
 */
export type EcologicalTier = 'indicator' | 'keystone' | 'flagship';

/**
 * MVP environmental threat types (strictly litter piles in Phase 3 MVP).
 */
export type MvpThreatType = 'litter';
