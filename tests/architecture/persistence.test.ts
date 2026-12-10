import { describe, expect, it } from 'vitest';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  createNormalSaveEnvelope,
  loadOrCreateHydratedState,
} from '../../src/persistence/loadOrHydrateSave';
import {
  DEFAULT_LOCAL_SAVE_KEY,
  LocalStorageSaveRepository,
  type StorageLike,
} from '../../src/persistence/LocalStorageSaveRepository';
import {
  clearLitter,
  createInitialMvpState,
  plantSeed,
  waterTree,
} from '../../src/simulation';

const content = loadWhisperingWoodsMvpContent();

function createMemoryStorage(): StorageLike & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
  };
}

describe('Versioned LocalStorageSaveRepository and hydration', () => {
  it('round-trips a valid normal save and hydrates elapsed growth with one-time maturity payout', () => {
    const storage = createMemoryStorage();
    const repo = new LocalStorageSaveRepository({ content, storage });

    // Start, clear 1 litter pile (+15T -> 165T), plant Serviceberry on fertile_loam at t=1_000, water once
    let state = createInitialMvpState(content, 1_000);
    const litterPlotId = content.litterPlotIds[0];
    if (!litterPlotId) throw new Error('Expected litter plot in fixture');
    const cleared = clearLitter(state, { plotId: litterPlotId, nowMs: 1_500 }, content);
    if (!cleared.ok) throw new Error(cleared.message);
    state = cleared.state;

    const planted = plantSeed(
      state,
      { plotId: 'ww_plot_04', speciesId: 'serviceberry', nowMs: 2_000 },
      content,
    );
    if (!planted.ok) throw new Error(planted.message);
    state = planted.state;

    const watered = waterTree(state, { plotId: 'ww_plot_04', nowMs: 3_000 }, content);
    if (!watered.ok) throw new Error(watered.message);
    state = watered.state;

    const saveResult = repo.save(createNormalSaveEnvelope(state, 3_000));
    expect(saveResult.ok).toBe(true);

    // Reload after simulated tab refresh at t=30_000 (past maturity; health reaches 33%, crossing 25% milestone)
    const firstLoad = loadOrCreateHydratedState(repo, content, 30_000);
    expect(firstLoad.source).toBe('loaded');
    expect(firstLoad.newlyMaturedPlotIds).toEqual(['ww_plot_04']);
    expect(firstLoad.totalMaturityPayout).toBe(25);
    expect(firstLoad.newlyClaimedMilestones.map((m) => m.id)).toEqual(['health_25']);
    expect(firstLoad.totalMilestonePayout).toBe(50);
    expect(firstLoad.state.treelings).toBe(165 + 25 + 50);
    expect(firstLoad.state.claimedMilestoneIds).toEqual(['health_25']);
    expect(firstLoad.state.plantedTrees[0]?.vitality).toBe(100); // Zero offline decay
    expect(firstLoad.state.plantedTrees[0]?.maturityRewardClaimed).toBe(true);

    // Persist hydrated state and reload again -> strictly 0 duplicate payout
    expect(repo.save(createNormalSaveEnvelope(firstLoad.state, 30_000)).ok).toBe(true);
    const secondLoad = loadOrCreateHydratedState(repo, content, 90_000);
    expect(secondLoad.source).toBe('loaded');
    expect(secondLoad.newlyMaturedPlotIds).toEqual([]);
    expect(secondLoad.totalMaturityPayout).toBe(0);
    expect(secondLoad.newlyClaimedMilestones).toEqual([]);
    expect(secondLoad.totalMilestonePayout).toBe(0);
    expect(secondLoad.state.treelings).toBe(240);
  });

  it('rejects malformed JSON, unsupported schemaVersion, unknown catalog entries, and derived fields safely', () => {
    const storage = createMemoryStorage();
    const repo = new LocalStorageSaveRepository({ content, storage });

    // 1. Missing save -> clean default fallback
    const missing = loadOrCreateHydratedState(repo, content, 5_000);
    expect(missing.source).toBe('default');
    expect(missing.fallbackReason).toBe('NOT_FOUND');
    expect(missing.state.treelings).toBe(150);

    // 2. Malformed JSON
    storage.setItem(DEFAULT_LOCAL_SAVE_KEY, '{broken json');
    expect(repo.load()).toMatchObject({ ok: false, error: 'CORRUPTED_DATA' });
    const fallbackCorrupt = loadOrCreateHydratedState(repo, content, 5_000);
    expect(fallbackCorrupt.source).toBe('default');
    expect(fallbackCorrupt.fallbackReason).toBe('CORRUPTED_DATA');

    // 3. Incompatible schemaVersion
    const valid = createNormalSaveEnvelope(createInitialMvpState(content, 1_000), 1_000);
    storage.setItem(
      DEFAULT_LOCAL_SAVE_KEY,
      JSON.stringify({ ...valid, schemaVersion: 99 }),
    );
    expect(repo.load()).toMatchObject({ ok: false, error: 'UNSUPPORTED_VERSION' });

    // 4. Derived field injected into payload must be rejected by strict schema
    storage.setItem(
      DEFAULT_LOCAL_SAVE_KEY,
      JSON.stringify({
        ...valid,
        payload: { ...valid.payload, ecosystemHealth: 95 },
      }),
    );
    expect(repo.load()).toMatchObject({ ok: false, error: 'CORRUPTED_DATA' });

    // 5. Unknown speciesId outside MVP catalog rejected
    storage.setItem(
      DEFAULT_LOCAL_SAVE_KEY,
      JSON.stringify({
        ...valid,
        payload: {
          ...valid.payload,
          seedInventory: { ...valid.payload.seedInventory, eastern_white_pine: 3 },
        },
      }),
    );
    expect(repo.load()).toMatchObject({ ok: false, error: 'CORRUPTED_DATA' });
  });
});
