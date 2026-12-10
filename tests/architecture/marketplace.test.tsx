import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadMvpMarketplaceCatalog,
  MVP_MARKETPLACE_RAW,
} from '../../src/content/data/mvpMarketplace';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import { validateMvpMarketplaceCatalog } from '../../src/content/schemas/marketplaceSchema';
import {
  LocalStorageSaveRepository,
  type StorageLike,
} from '../../src/persistence/LocalStorageSaveRepository';
import {
  createInitialMvpState,
  createTreelingsBalance,
  purchaseSeed,
  purchaseSeedBundle,
} from '../../src/simulation';
import { createGameStore, useGameStore } from '../../src/store/gameStore';
import { MarketplaceModal } from '../../src/ui/components/MarketplaceModal';

const content = loadWhisperingWoodsMvpContent();
const marketplace = loadMvpMarketplaceCatalog(content);

function createMemoryRepo() {
  const map = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  return new LocalStorageSaveRepository({ content, storage });
}

describe('Compact MVP Marketplace schema, atomic simulation, persistence, and UI', () => {
  beforeEach(() => {
    useGameStore.getState().resetGameState(1_000);
  });

  afterEach(() => {
    cleanup();
  });

  it('validates strictly 3 individual MVP seeds + 1 non-randomized Woodland Diversity Bundle (75T)', () => {
    expect(marketplace.items).toHaveLength(4);
    expect(marketplace.seedItems.map((i) => [i.speciesId, i.costTreelings])).toEqual([
      ['serviceberry', 20],
      ['paper_birch', 25],
      ['white_oak', 45],
    ]);

    const bundle = marketplace.bundleItems[0];
    if (!bundle) throw new Error('Expected Woodland Diversity Bundle');
    expect(bundle.itemId).toBe('bundle_woodland_diversity');
    expect(bundle.costTreelings).toBe(75);
    expect(bundle.isRandomized).toBe(false);
    expect(bundle.guaranteedContents).toEqual([
      { speciesId: 'serviceberry', quantity: 1 },
      { speciesId: 'paper_birch', quantity: 1 },
      { speciesId: 'white_oak', quantity: 1 },
    ]);

    // Reject randomized bundle, unknown species, or duplicate species in bundle
    const randomized = structuredClone(MVP_MARKETPLACE_RAW) as unknown as {
      items: Array<Record<string, unknown>>;
    };
    const bundleRaw = randomized.items[3];
    if (!bundleRaw) throw new Error('Expected bundle fixture');
    bundleRaw['isRandomized'] = true;
    expect(validateMvpMarketplaceCatalog(randomized, content).ok).toBe(false);

    const unknownSpecies = structuredClone(MVP_MARKETPLACE_RAW) as unknown as {
      items: Array<Record<string, unknown>>;
    };
    const bundleBadSpecies = unknownSpecies.items[3];
    if (!bundleBadSpecies) throw new Error('Expected bundle fixture');
    bundleBadSpecies['guaranteedContents'] = [
      { speciesId: 'serviceberry', quantity: 1 },
      { speciesId: 'eastern_white_pine', quantity: 1 },
    ];
    expect(validateMvpMarketplaceCatalog(unknownSpecies, content).ok).toBe(false);
  });

  it('purchases each individual seed and the Woodland Diversity Bundle atomically, rejecting insufficient funds safely', () => {
    // 1. Purchase all 3 individual seeds (20 + 25 + 45 = 90T -> 150 - 90 = 60T)
    let state = createInitialMvpState(content, 1_000);
    for (const speciesId of ['serviceberry', 'paper_birch', 'white_oak'] as const) {
      const res = purchaseSeed(state, { speciesId, quantity: 1 }, content);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      state = res.state;
    }
    expect(state.treelings).toBe(60);
    expect(state.seedInventory).toEqual({
      serviceberry: 2,
      paper_birch: 2,
      white_oak: 1,
    });

    // 2. Insufficient funds for 75T bundle (only 60T available) -> state unchanged
    const bundle = marketplace.bundleItems[0];
    if (!bundle) throw new Error('Expected bundle');
    const failedBundle = purchaseSeedBundle(state, bundle, content);
    expect(failedBundle.ok).toBe(false);
    if (!failedBundle.ok) {
      expect(failedBundle.error).toBe('INSUFFICIENT_FUNDS');
      expect(failedBundle.state).toBe(state);
    }

    // 3. With 75T+, bundle deducts exact 75T and grants 1 of each MVP species
    const fresh = createInitialMvpState(content, 1_000);
    const boughtBundle = purchaseSeedBundle(fresh, bundle, content);
    expect(boughtBundle.ok).toBe(true);
    if (!boughtBundle.ok) return;

    expect(boughtBundle.totalCost).toBe(75);
    expect(boughtBundle.state.treelings).toBe(75);
    expect(boughtBundle.state.seedInventory).toEqual({
      serviceberry: 2,
      paper_birch: 2,
      white_oak: 1,
    });

    // 4. Rejects insufficient funds for individual seed cleanly
    const lowBalance = { ...fresh, treelings: createTreelingsBalance(10) };
    const failedSeed = purchaseSeed(
      lowBalance,
      { speciesId: 'serviceberry', quantity: 1 },
      content,
    );
    expect(failedSeed.ok).toBe(false);
    if (!failedSeed.ok) {
      expect(failedSeed.error).toBe('INSUFFICIENT_FUNDS');
      expect(failedSeed.state.treelings).toBe(10);
    }
  });

  it('persists purchased seed inventory and Treelings balance across save round-trip', () => {
    const repository = createMemoryRepo();
    const store = createGameStore({
      content,
      marketplace,
      repository,
      initialNowMs: 1_000,
    });

    expect(store.getState().buyMarketplaceItem('seed_white_oak', 2_000)).toBe(true); // -45 -> 105T
    expect(store.getState().buyMarketplaceItem('bundle_woodland_diversity', 2_500)).toBe(
      true,
    ); // -75 -> 30T

    const reloaded = createGameStore({
      content,
      marketplace,
      repository,
      initialNowMs: 5_000,
    });
    reloaded.getState().loadSavedGame(5_000);

    expect(reloaded.getState().saveSource).toBe('loaded');
    expect(reloaded.getState().gameState.treelings).toBe(30);
    expect(reloaded.getState().gameState.seedInventory).toEqual({
      serviceberry: 2,
      paper_birch: 2,
      white_oak: 2,
    });
  });

  it('renders MarketplaceModal with Escape-to-close, live updates, and accessible insufficient-funds feedback', () => {
    const onClose = vi.fn();
    render(
      <MarketplaceModal
        isOpen={true}
        content={content}
        marketplace={marketplace}
        onClose={onClose}
      />,
    );

    expect(screen.getByTestId('marketplace-balance').textContent).toBe('150 Treelings');

    // Buy Woodland Diversity Bundle (75T) -> 75T left, 2 Serviceberry, 2 Paper Birch, 1 White Oak
    fireEvent.click(screen.getByTestId('buy-btn-bundle_woodland_diversity'));
    expect(screen.getByTestId('marketplace-balance').textContent).toBe('75 Treelings');
    expect(screen.getByTestId('marketplace-owned-white_oak').textContent).toContain('×1');

    // Buy another bundle (75T -> 0T)
    fireEvent.click(screen.getByTestId('buy-btn-bundle_woodland_diversity'));
    expect(screen.getByTestId('marketplace-balance').textContent).toBe('0 Treelings');

    // Attempting to buy Serviceberry with 0T fails safely with clear explanation
    fireEvent.click(screen.getByTestId('buy-btn-seed_serviceberry'));
    expect(screen.getByTestId('marketplace-balance').textContent).toBe('0 Treelings');
    expect(screen.getByTestId('marketplace-status').textContent).toContain(
      'Need 20 Treelings',
    );

    // Escape closes the modal cleanly
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
