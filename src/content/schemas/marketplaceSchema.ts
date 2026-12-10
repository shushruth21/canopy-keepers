import { z } from 'zod';
import type { MvpContentBundle } from './mvpContentValidator';
import type { ContentValidationResult } from './treeSpeciesSchema';

/**
 * Runtime schema validation for Compact MVP Marketplace catalog items.
 * Guarantees deterministic, transparent bundle contents (never randomized / never loot boxes).
 */

const snakeCaseIdSchema = z
  .string()
  .min(2, 'Identifier must be at least 2 characters.')
  .regex(/^[a-z0-9_]+$/, 'Identifier must use lowercase snake_case.');

export const bundleContentEntrySchema = z.object({
  speciesId: snakeCaseIdSchema,
  quantity: z.number().int().positive('Bundle seed quantity must be a positive integer.'),
});

export const singleSeedMarketplaceItemSchema = z.object({
  itemId: snakeCaseIdSchema,
  kind: z.literal('seed'),
  name: z.string().min(2, 'Item name is required.'),
  description: z.string().min(10, 'Item description is required.'),
  costTreelings: z.number().int().positive('costTreelings must be a positive integer.'),
  speciesId: snakeCaseIdSchema,
  quantity: z.literal(1),
});

export const seedBundleMarketplaceItemSchema = z.object({
  itemId: snakeCaseIdSchema,
  kind: z.literal('seed_bundle'),
  name: z.string().min(2, 'Bundle name is required.'),
  description: z.string().min(10, 'Bundle description is required.'),
  costTreelings: z.number().int().positive('costTreelings must be a positive integer.'),
  isRandomized: z.literal(false),
  guaranteedContents: z
    .array(bundleContentEntrySchema)
    .min(2, 'A diversity bundle must contain at least 2 distinct species.'),
});

export const marketplaceItemSchema = z.discriminatedUnion('kind', [
  singleSeedMarketplaceItemSchema,
  seedBundleMarketplaceItemSchema,
]);

export type BundleContentEntry = z.infer<typeof bundleContentEntrySchema>;
export type SingleSeedMarketplaceItem = z.infer<typeof singleSeedMarketplaceItemSchema>;
export type SeedBundleMarketplaceItem = z.infer<typeof seedBundleMarketplaceItemSchema>;
export type MarketplaceItemRecord = z.infer<typeof marketplaceItemSchema>;

export interface MvpMarketplaceCatalog {
  readonly items: readonly MarketplaceItemRecord[];
  readonly seedItems: readonly SingleSeedMarketplaceItem[];
  readonly bundleItems: readonly SeedBundleMarketplaceItem[];
  readonly itemsById: Readonly<Record<string, MarketplaceItemRecord>>;
}

const rawCatalogSchema = z.object({
  items: z
    .array(marketplaceItemSchema)
    .min(1, 'Marketplace must list at least one item.'),
});

/**
 * Validates Marketplace items both structurally and cross-referentially against
 * the active MVP Whispering Woods tree species catalog.
 */
export function validateMvpMarketplaceCatalog(
  input: unknown,
  mvpContent: MvpContentBundle,
): ContentValidationResult<MvpMarketplaceCatalog> {
  const parsed = rawCatalogSchema.safeParse(input);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, errors };
  }

  const errors: string[] = [];
  const itemsById: Record<string, MarketplaceItemRecord> = {};
  const seedItems: SingleSeedMarketplaceItem[] = [];
  const bundleItems: SeedBundleMarketplaceItem[] = [];

  parsed.data.items.forEach((item, index) => {
    if (itemsById[item.itemId]) {
      errors.push(
        `items.${index}.itemId: Duplicate marketplace itemId "${item.itemId}".`,
      );
    } else {
      itemsById[item.itemId] = item;
    }

    if (item.kind === 'seed') {
      const species = mvpContent.treesById[item.speciesId];
      if (!species) {
        errors.push(
          `items.${index}.speciesId: Unknown species "${item.speciesId}" outside active MVP biome catalog.`,
        );
      } else if (item.costTreelings !== species.seedCost) {
        errors.push(
          `items.${index}.costTreelings: Expected ${species.seedCost}T for "${item.speciesId}", received ${item.costTreelings}T.`,
        );
      }
      seedItems.push(item);
    } else {
      const seenBundleSpecies = new Set<string>();
      let individualTotal = 0;

      item.guaranteedContents.forEach((entry, entryIdx) => {
        if (seenBundleSpecies.has(entry.speciesId)) {
          errors.push(
            `items.${index}.guaranteedContents.${entryIdx}.speciesId: Duplicate species "${entry.speciesId}" in bundle "${item.itemId}".`,
          );
        }
        seenBundleSpecies.add(entry.speciesId);

        const species = mvpContent.treesById[entry.speciesId];
        if (!species) {
          errors.push(
            `items.${index}.guaranteedContents.${entryIdx}.speciesId: Unknown species "${entry.speciesId}" outside active MVP biome catalog.`,
          );
        } else {
          individualTotal += species.seedCost * entry.quantity;
        }
      });

      if (individualTotal > 0 && item.costTreelings > individualTotal) {
        errors.push(
          `items.${index}.costTreelings: Bundle price (${item.costTreelings}T) exceeds individual seed sum (${individualTotal}T).`,
        );
      }

      bundleItems.push(item);
    }
  });

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      items: parsed.data.items,
      seedItems,
      bundleItems,
      itemsById,
    },
  };
}
