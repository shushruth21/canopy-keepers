import { loadWhisperingWoodsMvpContent } from './whisperingWoodsMvp';
import {
  validateMvpMarketplaceCatalog,
  type MvpMarketplaceCatalog,
} from '../schemas/marketplaceSchema';
import type { MvpContentBundle } from '../schemas/mvpContentValidator';

/**
 * Locked Compact MVP Marketplace catalog (ADR-11):
 * - Strictly 3 individual native MVP seeds + 1 guaranteed Woodland Diversity Bundle (75T)
 * - Zero randomization, zero loot boxes, zero decorations (deferred to Phase 4).
 */
export const MVP_MARKETPLACE_RAW = {
  items: [
    {
      itemId: 'seed_serviceberry',
      kind: 'seed',
      name: 'Serviceberry Seed',
      description:
        'Understory berry shrub (12s growth). Ideal for Fertile Loam soil and essential food for woodland wildlife.',
      costTreelings: 20,
      speciesId: 'serviceberry',
      quantity: 1,
    },
    {
      itemId: 'seed_paper_birch',
      kind: 'seed',
      name: 'Paper Birch Seed',
      description:
        'Mid-story pioneer tree (16s growth). Thrives in Fertile Loam and Riparian creek banks.',
      costTreelings: 25,
      speciesId: 'paper_birch',
      quantity: 1,
    },
    {
      itemId: 'seed_white_oak',
      kind: 'seed',
      name: 'White Oak Seed',
      description:
        'Tall keystone canopy tree (24s growth). Thrives in Upland ridges and Fertile Loam.',
      costTreelings: 45,
      speciesId: 'white_oak',
      quantity: 1,
    },
    {
      itemId: 'bundle_woodland_diversity',
      kind: 'seed_bundle',
      name: 'Woodland Diversity Bundle',
      description:
        'Guaranteed pack of all three native canopy layers (90 Treelings individual value — save 15 Treelings).',
      costTreelings: 75,
      isRandomized: false,
      guaranteedContents: [
        { speciesId: 'serviceberry', quantity: 1 },
        { speciesId: 'paper_birch', quantity: 1 },
        { speciesId: 'white_oak', quantity: 1 },
      ],
    },
  ],
} as const;

let cachedMarketplace: MvpMarketplaceCatalog | null = null;

/**
 * Loads and Zod-validates the compact MVP Marketplace catalog.
 */
export function loadMvpMarketplaceCatalog(
  mvpContent?: MvpContentBundle,
): MvpMarketplaceCatalog {
  if (!mvpContent && cachedMarketplace) {
    return cachedMarketplace;
  }

  const content = mvpContent ?? loadWhisperingWoodsMvpContent();
  const result = validateMvpMarketplaceCatalog(MVP_MARKETPLACE_RAW, content);
  if (!result.ok) {
    throw new Error(`Invalid MVP Marketplace catalog:\n${result.errors.join('\n')}`);
  }

  if (!mvpContent) {
    cachedMarketplace = result.data;
  }
  return result.data;
}
