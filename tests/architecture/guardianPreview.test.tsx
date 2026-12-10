import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GUARDIAN_ASSET_MANIFEST } from '../../src/game/assets/guardianAssetManifest';
import {
  beginPointerGesture,
  CAMERA_DRAG_THRESHOLD_PX,
  createIdleGesture,
  isCleanTapGesture,
  movePointerGesture,
} from '../../src/game/systems/cameraGesture';
import {
  derivePreviewStage,
  GUARDIAN_TOTAL_SPACES,
  GUARDIAN_TOTAL_ZONES,
  isPortraitPhoneViewport,
  MINIGAME_PREVIEW_CARDS,
  PREVIEW_MAX_WATERINGS,
  PREVIEW_PLOTS,
  PREVIEW_SEEDS,
  PREVIEW_SEEDS_BY_ID,
  PREVIEW_WATER_COOLDOWN_MS,
  RANGER_ALERT_INTERVAL_MS,
  RAPID_RANGER_QUESTIONS,
  RECOVERY_QUESTIONS,
  WOODLAND_ZONES,
} from '../../src/preview/guardianPreviewData';
import {
  GUARDIAN_PREVIEW_STORAGE_KEY,
  loadGuardianPreviewSnapshot,
  type PreviewStorageLike,
} from '../../src/preview/guardianPreviewPersistence';
import {
  derivePreviewMetrics,
  getWaterCooldownRemainingMs,
  getWaterReadySummary,
  isTreeWaterReady,
  useGuardianPreviewStore,
} from '../../src/preview/guardianPreviewStore';

let activeClassicCanvases = 0;
let activePreviewCanvases = 0;

vi.mock('../../src/game/PhaserGame', async () => {
  const React = await import('react');
  return {
    PhaserGame: () => {
      React.useEffect(() => {
        activeClassicCanvases += 1;
        return () => {
          activeClassicCanvases -= 1;
        };
      }, []);
      return <div data-testid="mock-classic-canvas" />;
    },
  };
});

vi.mock('../../src/game/GuardianPreviewCanvas', async () => {
  const React = await import('react');
  return {
    GuardianPreviewCanvas: () => {
      React.useEffect(() => {
        activePreviewCanvases += 1;
        return () => {
          activePreviewCanvases -= 1;
        };
      }, []);
      return <div data-testid="mock-guardian-canvas" />;
    },
  };
});

import { App } from '../../src/app/App';

function createMemoryStorage(): PreviewStorageLike & {
  readonly data: Map<string, string>;
} {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

function setViewportSize(width: number, height: number): void {
  Object.defineProperty(window, 'innerWidth', {
    value: width,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window, 'innerHeight', {
    value: height,
    configurable: true,
    writable: true,
  });
  window.dispatchEvent(new Event('resize'));
}

describe('Canopy Keepers — Landscape Forest Guardian Redesign', () => {
  let mockStorage: ReturnType<typeof createMemoryStorage>;

  beforeEach(() => {
    activeClassicCanvases = 0;
    activePreviewCanvases = 0;
    setViewportSize(1280, 720);
    mockStorage = createMemoryStorage();
    Object.defineProperty(window, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
    useGuardianPreviewStore.getState().resetPreview(false);
  });

  afterEach(() => {
    cleanup();
  });

  it('switches cleanly between Classic MVP and Landscape Preview with single-canvas lifecycle, portrait rotate screen, and isolated persistence', () => {
    const classicKey = 'canopy_keepers_save_v1';
    window.localStorage.setItem(classicKey, '{"marker":"classic_intact"}');

    // Pure viewport orientation classifier
    expect(isPortraitPhoneViewport(390, 844)).toBe(true);
    expect(isPortraitPhoneViewport(844, 390)).toBe(false);
    expect(isPortraitPhoneViewport(1280, 720)).toBe(false);
    expect(isPortraitPhoneViewport(1024, 768)).toBe(false);

    render(<App />);
    expect(activeClassicCanvases).toBe(1);
    expect(activePreviewCanvases).toBe(0);

    // Enter Landscape Preview at 1280x720 -> single preview canvas mounts cleanly
    fireEvent.click(screen.getByTestId('enter-guardian-preview-btn'));
    expect(screen.getByTestId('forest-guardian-preview')).toBeTruthy();
    expect(activeClassicCanvases).toBe(0);
    expect(activePreviewCanvases).toBe(1);

    // Inclusive Ranger Avatar customization works and enters woods cleanly
    expect(screen.getByTestId('gp-avatar-modal')).toBeTruthy();
    fireEvent.click(screen.getByTestId('gp-skin-rich_chestnut'));
    fireEvent.click(screen.getByTestId('gp-hair-curly_puff'));
    fireEvent.click(screen.getByTestId('gp-outfit-brook_tunic'));
    fireEvent.click(screen.getByTestId('gp-hat-sprout_beanie'));
    fireEvent.click(screen.getByTestId('gp-pack-binoculars_pack'));
    fireEvent.click(screen.getByTestId('gp-enter-woods-btn'));

    const avatar = useGuardianPreviewStore.getState().avatar;
    expect(avatar.skinTone).toBe('rich_chestnut');
    expect(avatar.hairstyle).toBe('curly_puff');
    expect(avatar.outfit).toBe('brook_tunic');
    expect(avatar.hat).toBe('sprout_beanie');
    expect(avatar.backpack).toBe('binoculars_pack');

    // Rotating to portrait phone (390x844) shows friendly Rotate screen instead of cramped game
    act(() => {
      setViewportSize(390, 844);
    });
    expect(screen.getByTestId('gp-rotate-prompt')).toBeTruthy();
    expect(screen.getByText(/Rotate to explore Whispering Woods/i)).toBeTruthy();
    expect(activePreviewCanvases).toBe(0);

    // Rotating back to landscape phone (844x390) restores single preview canvas
    act(() => {
      setViewportSize(844, 390);
    });
    expect(screen.queryByTestId('gp-rotate-prompt')).toBeNull();
    expect(activePreviewCanvases).toBe(1);

    // Resetting preview MUST NEVER alter Classic MVP save data
    useGuardianPreviewStore.getState().resetPreview(true);
    expect(window.localStorage.getItem(classicKey)).toBe('{"marker":"classic_intact"}');

    // Return to Classic MVP -> restores classic canvas cleanly
    fireEvent.click(screen.getByTestId('gp-back-to-classic-btn'));
    expect(activeClassicCanvases).toBe(1);
    expect(activePreviewCanvases).toBe(0);
  });

  it('defines 60 organic restoration spaces across 6 named zones and enforces free shovel clearing before planting', () => {
    expect(GUARDIAN_TOTAL_ZONES).toBe(6);
    expect(GUARDIAN_TOTAL_SPACES).toBe(60);
    expect(WOODLAND_ZONES.map((z) => z.name)).toEqual([
      'Forest Edge',
      'Fern Hollow',
      'Creekside Refuge',
      'Wildflower Glade',
      'Oak Ridge',
      'Deep Woodland Sanctuary',
    ]);
    expect(PREVIEW_PLOTS).toHaveLength(60);

    for (const zone of WOODLAND_ZONES) {
      const zoneSpaces = PREVIEW_PLOTS.filter((p) => p.zoneId === zone.id);
      expect(zoneSpaces).toHaveLength(10);
    }

    const store = useGuardianPreviewStore;
    store.getState().resetPreview(true);
    const startTreelings = store.getState().treelings;
    const startSeeds = store.getState().seedInventory.serviceberry;

    // Attempting to plant into an uncleared space MUST fail without spending seeds or Treelings
    store.getState().selectSeed('serviceberry');
    store.getState().tapPlot('gp_01', 1_000);
    expect(store.getState().plantedTrees).toHaveLength(0);
    expect(store.getState().seedInventory.serviceberry).toBe(startSeeds);
    expect(store.getState().treelings).toBe(startTreelings);

    // Free Shovel clears obstacle at 0 Treelings cost and shows exact feedback
    store.getState().selectShovelTool();
    store.getState().tapPlot('gp_01', 1_100);
    expect(store.getState().clearedPlotIds).toContain('gp_01');
    expect(store.getState().treelings).toBe(startTreelings);
    expect(store.getState().statusToast).toContain('New planting space restored!');

    // Planting now succeeds cleanly
    store.getState().selectSeed('serviceberry');
    store.getState().tapPlot('gp_01', 1_200);
    expect(store.getState().plantedTrees).toHaveLength(1);
    expect(store.getState().seedInventory.serviceberry).toBe(startSeeds - 1);
  });

  it('provides all 8 native tree species across normal and conservation/special categories with zero random mechanics', () => {
    expect(PREVIEW_SEEDS).toHaveLength(8);
    expect(
      PREVIEW_SEEDS.filter((s) => s.guideGroup === 'pioneer').map((s) => s.id),
    ).toEqual(['serviceberry', 'paper_birch']);
    expect(
      PREVIEW_SEEDS.filter((s) => s.guideGroup === 'canopy').map((s) => s.id),
    ).toEqual(['white_oak', 'sugar_maple']);
    expect(
      PREVIEW_SEEDS.filter((s) => s.guideGroup === 'wildlife_shelter').map((s) => s.id),
    ).toEqual(['black_cherry', 'eastern_red_cedar']);
    expect(
      PREVIEW_SEEDS.filter((s) => s.guideGroup === 'conservation_special').map(
        (s) => s.id,
      ),
    ).toEqual(['american_chestnut', 'eastern_hemlock']);

    // Normal vs Special classification & visible transparent pricing
    expect(PREVIEW_SEEDS_BY_ID.serviceberry.category).toBe('normal');
    expect(PREVIEW_SEEDS_BY_ID.sugar_maple.category).toBe('normal');
    expect(PREVIEW_SEEDS_BY_ID.black_cherry.category).toBe('normal');
    expect(PREVIEW_SEEDS_BY_ID.eastern_red_cedar.category).toBe('normal');
    expect(PREVIEW_SEEDS_BY_ID.american_chestnut.category).toBe('special');
    expect(PREVIEW_SEEDS_BY_ID.eastern_hemlock.category).toBe('special');

    // Direct transparent purchase of a Conservation/Special tree works deterministically
    const store = useGuardianPreviewStore;
    store.getState().resetPreview(true);
    const bal = store.getState().treelings;
    store.getState().buyPreviewSeed('american_chestnut');
    expect(store.getState().treelings).toBe(
      bal - PREVIEW_SEEDS_BY_ID.american_chestnut.costTreelings,
    );
    expect(store.getState().seedInventory.american_chestnut).toBe(1);
  });

  it('enforces per-tree 30-second watering lockout, rapid-tap prevention, 5 tree stages, and reload persistence', () => {
    // 5 exact tree stages
    expect(derivePreviewStage(0)).toBe(1);
    expect(derivePreviewStage(4)).toBe(1);
    expect(derivePreviewStage(5)).toBe(2);
    expect(derivePreviewStage(9)).toBe(2);
    expect(derivePreviewStage(10)).toBe(3);
    expect(derivePreviewStage(14)).toBe(3);
    expect(derivePreviewStage(15)).toBe(4);
    expect(derivePreviewStage(19)).toBe(4);
    expect(derivePreviewStage(20)).toBe(5);
    expect(derivePreviewStage(25)).toBe(5);
    expect(PREVIEW_MAX_WATERINGS).toBe(25);
    expect(PREVIEW_WATER_COOLDOWN_MS).toBe(30_000);

    const store = useGuardianPreviewStore;
    store.getState().resetPreview(true);
    const T0 = 1_760_000_000_000;

    store.getState().selectShovelTool();
    store.getState().tapPlot('gp_01', T0);
    store.getState().tapPlot('gp_11', T0);
    store.getState().selectSeed('serviceberry');
    store.getState().tapPlot('gp_01', T0);

    const planted = store.getState().plantedTrees[0];
    expect(planted).toBeDefined();
    if (!planted) return;
    expect(isTreeWaterReady(planted, T0)).toBe(true);

    // Water #1 succeeds immediately; rapid repeat taps within 30s are blocked
    store.getState().tapPlot('gp_01', T0);
    store.getState().tapPlot('gp_01', T0 + 250);
    store.getState().tapPlot('gp_01', T0 + 29_999);
    expect(
      store.getState().plantedTrees.find((t) => t.plotId === 'gp_01')?.waterings,
    ).toBe(1);

    // Reload persistence preserves waterReadyAtMs accurately
    const raw = window.localStorage.getItem(GUARDIAN_PREVIEW_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const mem = createMemoryStorage();
    if (raw) mem.setItem(GUARDIAN_PREVIEW_STORAGE_KEY, raw);

    const parsed = loadGuardianPreviewSnapshot(mem);
    expect(parsed?.plantedTrees[0]?.waterReadyAtMs).toBe(T0 + 30_000);

    store.getState().resetPreview(true);
    store.getState().hydrateFromStorage(mem);
    const restored = store.getState().plantedTrees.find((t) => t.plotId === 'gp_01');
    expect(restored?.waterings).toBe(1);
    expect(restored?.waterReadyAtMs).toBe(T0 + 30_000);
    if (restored) {
      expect(getWaterCooldownRemainingMs(restored, T0 + 12_000)).toBe(18_000);
      expect(isTreeWaterReady(restored, T0 + 29_999)).toBe(false);
      expect(isTreeWaterReady(restored, T0 + 30_000)).toBe(true);
    }

    // Water #2 succeeds cleanly at exact 30s mark
    store.getState().tapPlot('gp_01', T0 + 30_000);
    expect(
      store.getState().plantedTrees.find((t) => t.plotId === 'gp_01')?.waterings,
    ).toBe(2);

    // Ignored for hours -> never dies or loses progress, simply stays Water Ready
    const summary = getWaterReadySummary(
      store.getState().plantedTrees,
      T0 + 6 * 60 * 60 * 1000,
    );
    expect(summary.readyCount).toBe(1);
    expect(summary.waitingCount).toBe(0);
  });

  it('prevents camera panning drags from accidentally triggering world actions', () => {
    expect(CAMERA_DRAG_THRESHOLD_PX).toBeGreaterThanOrEqual(8);

    let tap = beginPointerGesture(300, 200);
    tap = movePointerGesture(tap, 303, 202).next;
    expect(isCleanTapGesture(tap)).toBe(true);

    let drag = beginPointerGesture(300, 200);
    const moved = movePointerGesture(drag, 240, 160);
    drag = moved.next;
    expect(drag.isDragging).toBe(true);
    expect(isCleanTapGesture(drag)).toBe(false);
    expect(isCleanTapGesture(createIdleGesture())).toBe(false);
  });

  it('triggers 15-normal and 10-special wildlife milestones, exact 5-minute active-play Ranger Alerts, +50T reward, and 5-question Recovery return', () => {
    expect(RANGER_ALERT_INTERVAL_MS).toBe(5 * 60 * 1000);
    expect(RAPID_RANGER_QUESTIONS).toHaveLength(3);
    expect(RECOVERY_QUESTIONS).toHaveLength(5);

    const store = useGuardianPreviewStore;
    store.getState().resetPreview(true);

    // Before protected assets exist, 5 minutes of active play does NOT trigger a Ranger Alert
    store.getState().tickActivePlayAlert(RANGER_ALERT_INTERVAL_MS, 10_000);
    expect(store.getState().threatPhase).toBe('none');

    // 15 mature normal trees -> Visitors & Residents arrive (Protected species still waiting)
    store.getState().shortcut15MatureNormal(20_000);
    const m15 = derivePreviewMetrics(store.getState());
    expect(m15.matureNormalCount).toBe(15);
    expect(m15.hasWildlifeTrust).toBe(true);
    expect(m15.hasProtectedSpecies).toBe(false);
    expect(m15.activeAnimals).toContain('eastern_bluebird');
    expect(m15.activeAnimals).toContain('cottontail_rabbit');
    expect(m15.activeAnimals).not.toContain('eastern_box_turtle');

    // 10 mature special trees + habitat -> Protected species (Eastern Box Turtle & Red Wolf) arrive!
    store.getState().shortcut10MatureSpecial(30_000);
    const mSpec = derivePreviewMetrics(store.getState());
    expect(mSpec.matureSpecialCount).toBe(10);
    expect(mSpec.hasProtectedSpecies).toBe(true);
    expect(mSpec.hasProtectedAssets).toBe(true);
    expect(mSpec.activeAnimals).toContain('eastern_box_turtle');
    expect(mSpec.activeAnimals).toContain('red_wolf');

    // Exact 5-minute active-play timing: 299,999ms does NOT trigger; +1ms (300,000ms) DOES trigger!
    store.getState().tickActivePlayAlert(RANGER_ALERT_INTERVAL_MS - 1, 40_000);
    expect(store.getState().threatPhase).toBe('none');
    store.getState().tickActivePlayAlert(1, 40_001);
    expect(store.getState().threatPhase).toBe('warning');
    expect(store.getState().threatCountdownSec).toBe(25);
    expect(store.getState().activeAlert?.threatKind).toBe('poacher');

    // Score 2/3 -> protects asset, awards +50 Treelings, logs defense
    const balBefore = store.getState().treelings;
    store.getState().resolveRangerChallenge(2, 41_000);
    expect(store.getState().threatPhase).toBe('defended');
    expect(store.getState().treelings).toBe(balBefore + 50);
    expect(store.getState().rescuedLog).toHaveLength(1);

    // Next 5 minutes of active play alternates to Illegal Logger!
    store.getState().tickActivePlayAlert(RANGER_ALERT_INTERVAL_MS, 50_000);
    expect(store.getState().threatPhase).toBe('warning');
    expect(store.getState().activeAlert?.threatKind).toBe('illegal_logger');

    // Failed defense (< 2/3) creates recoverable Stolen Tree case (zero trees deleted!)
    const treesBefore = store.getState().plantedTrees.length;
    store.getState().resolveRangerChallenge(1, 51_000);
    expect(store.getState().plantedTrees).toHaveLength(treesBefore);
    const openCase = store.getState().stolenCases.find((c) => c.status === 'open');
    expect(openCase).toBeDefined();
    if (!openCase) return;

    // Failing 5-question Recovery (< 3/5) keeps case open for retry with zero permanent loss
    store.getState().resolveRecoveryChallenge(openCase.id, 2, 52_000);
    expect(store.getState().stolenCases.find((c) => c.id === openCase.id)?.status).toBe(
      'open',
    );

    // Scoring >= 3/5 returns the protected asset safely!
    store.getState().resolveRecoveryChallenge(openCase.id, 3, 53_000);
    expect(store.getState().stolenCases.find((c) => c.id === openCase.id)?.status).toBe(
      'recovered',
    );
    expect(store.getState().plantedTrees.every((t) => !t.rescuePending)).toBe(true);

    // All local assets and 4 mini-games remain bundled offline
    expect(MINIGAME_PREVIEW_CARDS).toHaveLength(4);
    for (const asset of GUARDIAN_ASSET_MANIFEST) {
      expect(asset.path.startsWith('/assets/guardian/')).toBe(true);
    }
  });
});
