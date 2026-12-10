import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import {
  CONSERVATION_MISSIONS,
  derivePreviewStage,
  DISCOVERY_COLLECTIBLES,
  PREVIEW_ANIMALS,
  PREVIEW_BUNDLES,
  PREVIEW_MAX_WATERINGS,
  PREVIEW_PLOTS,
  PREVIEW_PLOTS_BY_ID,
  PREVIEW_SEEDS_BY_ID,
  PREVIEW_STAGE_NAMES,
  PREVIEW_WATER_COOLDOWN_MS,
  PREVIEW_WATERINGS_PER_STAGE,
  RANGER_ALERT_INTERVAL_MS,
  RANGER_ALERT_WARNING_SEC,
  WOODLAND_ZONES,
  WOODLAND_ZONES_BY_ID,
  type GuardianAvatarConfig,
  type PreviewSpeciesId,
  type WoodlandZoneId,
} from './guardianPreviewData';
import {
  clearGuardianPreviewSnapshot,
  loadGuardianPreviewSnapshot,
  saveGuardianPreviewSnapshot,
  type PersistedGuardianPreviewSnapshot,
  type PreviewStorageLike,
  type RescuedAssetRecord,
} from './guardianPreviewPersistence';

export interface PreviewPlantedTree {
  readonly plotId: string;
  readonly speciesId: PreviewSpeciesId;
  readonly waterings: number; // 0..25 (5 stages × 5 waterings)
  readonly plantedAtMs: number;
  readonly lastWateredAtMs: number | null;
  /** Epoch timestamp when the next watering unlocks (immediate on plant, then +30,000ms per watering). */
  readonly waterReadyAtMs: number;
  readonly rescuePending: boolean;
}

export type PreviewSelectedTool =
  | { readonly kind: 'shovel' }
  | { readonly kind: 'seed'; readonly speciesId: PreviewSpeciesId }
  | { readonly kind: 'water' };

export type RangerThreatKind = 'poacher' | 'illegal_logger';

export type PreviewThreatPhase = 'none' | 'warning' | 'challenge' | 'defended';

export interface ActiveRangerAlert {
  readonly id: string;
  readonly threatKind: RangerThreatKind;
  readonly targetKind: 'animal' | 'special_tree';
  readonly targetName: string;
  readonly targetPlotId?: string;
  readonly targetAnimalId?: string;
  readonly zoneId: WoodlandZoneId;
  readonly worldX: number;
  readonly worldY: number;
}

export interface StolenAssetCase {
  readonly id: string;
  readonly threatKind: RangerThreatKind;
  readonly assetKind: 'animal' | 'special_tree';
  readonly assetName: string;
  readonly plotId?: string;
  readonly animalId?: string;
  readonly zoneId: WoodlandZoneId;
  readonly createdAtMs: number;
  readonly status: 'open' | 'recovered';
}

export type GuardianReactionKind =
  'idle' | 'walking' | 'digging' | 'watering' | 'celebrating' | 'alert';

export type PreviewActiveModal =
  | 'none'
  | 'avatar_intro'
  | 'field_guide'
  | 'market'
  | 'missions'
  | 'minigames'
  | 'animal_fact'
  | 'ranger_challenge'
  | 'recovery'
  | 'victory'
  | 'settings';

export type FieldGuideTab = 'trees' | 'wildlife' | 'discoveries';

export interface PreviewTapEffect {
  readonly id: number;
  readonly plotId?: string;
  readonly worldX: number;
  readonly worldY: number;
  readonly kind: 'dig' | 'plant' | 'water' | 'grow' | 'sparkle' | 'protect' | 'alert';
  readonly label: string;
}

export interface PreviewCameraCommand {
  readonly id: number;
  readonly action: 'zoom_in' | 'zoom_out' | 'return_to_guardian' | 'pan_to_point';
  readonly worldX?: number;
  readonly worldY?: number;
}

export interface WaterReadySummary {
  readonly readyCount: number;
  readonly waitingCount: number;
  readonly nextReadyInMs: number | null;
}

export interface ZoneProgressSummary {
  readonly zoneId: WoodlandZoneId;
  readonly clearedCount: number;
  readonly plantedCount: number;
  readonly matureCount: number;
  readonly totalSpaces: number;
  readonly badgeEarned: boolean;
}

export interface PreviewDerivedMetrics {
  readonly lushness: number;
  readonly ecosystemHealthPercent: number;
  readonly guardianLevel: number;
  readonly matureNormalCount: number;
  readonly matureSpecialCount: number;
  readonly hasWildlifeTrust: boolean;
  readonly hasProtectedSpecies: boolean;
  readonly hasProtectedAssets: boolean;
  readonly isVictoryReady: boolean;
  readonly activeAnimals: readonly string[];
  readonly zoneSummaries: readonly ZoneProgressSummary[];
  readonly unlockedCollectibleIds: readonly string[];
  readonly openStolenCasesCount: number;
}

/** Pure deterministic check: remaining cooldown milliseconds before this tree can be watered again. */
export function getWaterCooldownRemainingMs(
  tree: PreviewPlantedTree,
  nowMs: number,
): number {
  if (tree.waterings >= PREVIEW_MAX_WATERINGS || tree.rescuePending) {
    return 0;
  }
  return Math.max(0, tree.waterReadyAtMs - nowMs);
}

/** Pure deterministic check: true strictly when a tree is not mature, not stolen/pending, and 30s lockout has elapsed. */
export function isTreeWaterReady(tree: PreviewPlantedTree, nowMs: number): boolean {
  if (tree.waterings >= PREVIEW_MAX_WATERINGS || tree.rescuePending) {
    return false;
  }
  return nowMs >= tree.waterReadyAtMs;
}

/** Summarizes how many planted trees are ready to water now and the shortest remaining wait. */
export function getWaterReadySummary(
  plantedTrees: readonly PreviewPlantedTree[],
  nowMs: number,
): WaterReadySummary {
  let readyCount = 0;
  let waitingCount = 0;
  let nextReadyInMs: number | null = null;

  for (const tree of plantedTrees) {
    if (tree.waterings >= PREVIEW_MAX_WATERINGS || tree.rescuePending) {
      continue;
    }
    const remaining = getWaterCooldownRemainingMs(tree, nowMs);
    if (remaining <= 0) {
      readyCount += 1;
    } else {
      waitingCount += 1;
      if (nextReadyInMs === null || remaining < nextReadyInMs) {
        nextReadyInMs = remaining;
      }
    }
  }

  return { readyCount, waitingCount, nextReadyInMs };
}

export function derivePreviewMetrics(state: {
  readonly plantedTrees: readonly PreviewPlantedTree[];
  readonly clearedPlotIds: readonly string[];
  readonly bonusMatureNormalTrees: number;
  readonly bonusMatureSpecialTrees: number;
  readonly stolenCases: readonly StolenAssetCase[];
}): PreviewDerivedMetrics {
  let directMatureNormal = 0;
  let directMatureSpecial = 0;
  let growthPoints = 0;

  const zoneCleared = new Map<WoodlandZoneId, number>();
  const zonePlanted = new Map<WoodlandZoneId, number>();
  const zoneMature = new Map<WoodlandZoneId, number>();

  for (const plotId of state.clearedPlotIds) {
    const plot = PREVIEW_PLOTS_BY_ID[plotId];
    if (plot) {
      zoneCleared.set(plot.zoneId, (zoneCleared.get(plot.zoneId) ?? 0) + 1);
    }
  }

  for (const tree of state.plantedTrees) {
    const spec = PREVIEW_SEEDS_BY_ID[tree.speciesId];
    const plot = PREVIEW_PLOTS_BY_ID[tree.plotId];
    const stage = derivePreviewStage(tree.waterings);
    growthPoints += stage * 2;
    if (plot) {
      zonePlanted.set(plot.zoneId, (zonePlanted.get(plot.zoneId) ?? 0) + 1);
      if (stage >= 5 && !tree.rescuePending) {
        zoneMature.set(plot.zoneId, (zoneMature.get(plot.zoneId) ?? 0) + 1);
      }
    }
    if (stage >= 5 && !tree.rescuePending) {
      if (spec.category === 'special') {
        directMatureSpecial += 1;
      } else {
        directMatureNormal += 1;
      }
    }
  }

  const matureNormalCount = directMatureNormal + state.bonusMatureNormalTrees;
  const matureSpecialCount = directMatureSpecial + state.bonusMatureSpecialTrees;

  // 15 mature normal trees -> Visitors & Residents arrive
  const hasWildlifeTrust = matureNormalCount >= 15;
  // 10 mature special trees + habitat conditions (at least 4 cleared spaces or mature normal diversity) -> Protected species eligible
  const hasHabitatConditions = state.clearedPlotIds.length >= 4 || matureNormalCount >= 4;
  const hasProtectedSpecies = matureSpecialCount >= 10 && hasHabitatConditions;

  // Protected assets exist once at least one mature special tree OR protected species is present
  const hasProtectedAssets = matureSpecialCount >= 1 || hasProtectedSpecies;
  const isVictoryReady = hasWildlifeTrust && hasProtectedSpecies;

  const openStolenCases = state.stolenCases.filter((c) => c.status === 'open');
  const stolenAnimalIds = new Set(
    openStolenCases.map((c) => c.animalId).filter((id): id is string => Boolean(id)),
  );

  const activeAnimals: string[] = [];
  if (hasWildlifeTrust) {
    for (const animal of PREVIEW_ANIMALS) {
      if (
        (animal.guideCategory === 'visitors' || animal.guideCategory === 'residents') &&
        !stolenAnimalIds.has(animal.id)
      ) {
        activeAnimals.push(animal.id);
      }
    }
  }
  if (hasProtectedSpecies) {
    for (const animal of PREVIEW_ANIMALS) {
      if (animal.guideCategory === 'protected' && !stolenAnimalIds.has(animal.id)) {
        activeAnimals.push(animal.id);
      }
    }
  }

  const rawLushness =
    state.clearedPlotIds.length * 0.012 +
    growthPoints * 0.014 +
    Math.min(15, matureNormalCount) * 0.03 +
    Math.min(10, matureSpecialCount) * 0.04;
  const lushness = Math.max(0, Math.min(1, rawLushness));
  const ecosystemHealthPercent = Math.round(lushness * 100);
  const guardianLevel = Math.min(
    6,
    1 +
      Math.floor(
        (state.clearedPlotIds.length +
          state.plantedTrees.length * 2 +
          matureNormalCount +
          matureSpecialCount * 2) /
          8,
      ),
  );

  const zoneSummaries: ZoneProgressSummary[] = WOODLAND_ZONES.map((zone) => {
    const plantedCount = zonePlanted.get(zone.id) ?? 0;
    const clearedCount = zoneCleared.get(zone.id) ?? 0;
    const matureCount = zoneMature.get(zone.id) ?? 0;
    return {
      zoneId: zone.id,
      clearedCount,
      plantedCount,
      matureCount,
      totalSpaces: 10,
      badgeEarned: plantedCount >= 4 || matureCount >= 2,
    };
  });

  const unlockedCollectibleIds = DISCOVERY_COLLECTIBLES.filter((c) => {
    const summary = zoneSummaries.find((z) => z.zoneId === c.zoneId);
    return (summary?.plantedCount ?? 0) >= c.unlockTreesInZone;
  }).map((c) => c.id);

  return {
    lushness,
    ecosystemHealthPercent,
    guardianLevel,
    matureNormalCount,
    matureSpecialCount,
    hasWildlifeTrust,
    hasProtectedSpecies,
    hasProtectedAssets,
    isVictoryReady,
    activeAnimals,
    zoneSummaries,
    unlockedCollectibleIds,
    openStolenCasesCount: openStolenCases.length,
  };
}

export interface GuardianPreviewStore {
  // Persistent preview domain state
  readonly avatar: GuardianAvatarConfig;
  readonly hasCompletedIntro: boolean;
  readonly outpostRestored: boolean;
  readonly treelings: number;
  readonly seedInventory: Readonly<Record<PreviewSpeciesId, number>>;
  readonly clearedPlotIds: readonly string[];
  readonly plantedTrees: readonly PreviewPlantedTree[];
  readonly bonusMatureNormalTrees: number;
  readonly bonusMatureSpecialTrees: number;
  readonly claimedMissionIds: readonly string[];

  // 5-Minute Active-Play Ranger Alert & Recoverable Stolen Cases
  readonly activePlayAlertMs: number;
  readonly nextThreatKind: RangerThreatKind;
  readonly threatPhase: PreviewThreatPhase;
  readonly threatCountdownSec: number;
  readonly activeAlert: ActiveRangerAlert | null;
  readonly stolenCases: readonly StolenAssetCase[];
  readonly activeRecoveryCaseId: string | null;
  readonly rescuedLog: readonly RescuedAssetRecord[];

  // Session-only UI & interactive world state
  readonly selectedTool: PreviewSelectedTool;
  readonly selectedPlotId: string | null;
  readonly activeZoneId: WoodlandZoneId;
  readonly activeModal: PreviewActiveModal;
  readonly fieldGuideTab: FieldGuideTab;
  readonly inspectedAnimalId: string | null;
  readonly isPlantTrayOpen: boolean;
  readonly isPreviewPanelOpen: boolean;
  readonly reducedMotionOverride: boolean;
  readonly soundEnabled: boolean;
  readonly statusToast: string;
  readonly lastTapEffect: PreviewTapEffect | null;
  readonly lastCameraCommand: PreviewCameraCommand | null;

  // Expressive Guardian world presence (session-only)
  readonly guardianWorldX: number;
  readonly guardianWorldY: number;
  readonly guardianReaction: GuardianReactionKind;
  readonly guardianReactionNonce: number;

  // Actions
  readonly hydrateFromStorage: (storage?: PreviewStorageLike | null) => void;
  readonly updateAvatar: (patch: Partial<GuardianAvatarConfig>) => void;
  readonly completeIntro: () => void;
  readonly selectShovelTool: () => void;
  readonly selectSeed: (speciesId: PreviewSpeciesId) => void;
  readonly selectWaterTool: () => void;
  readonly togglePlantTray: (force?: boolean) => void;
  readonly setActiveZone: (zoneId: WoodlandZoneId) => void;
  readonly selectPlotOnly: (plotId: string | null) => void;
  readonly tapPlot: (plotId: string, nowMs?: number) => void;
  readonly waterSelectedTree: (plotId: string, nowMs?: number) => void;
  readonly restoreOutpost: () => void;
  readonly tapAnimal: (animalId: string) => void;
  readonly tapWarningAlert: () => void;
  readonly locateActiveAlert: () => void;
  readonly openModal: (modal: PreviewActiveModal, fieldGuideTab?: FieldGuideTab) => void;
  readonly closeModal: () => void;
  readonly setFieldGuideTab: (tab: FieldGuideTab) => void;
  readonly togglePreviewPanel: () => void;
  readonly toggleReducedMotionOverride: () => void;
  readonly toggleSoundEnabled: () => void;
  readonly issueCameraCommand: (
    action: PreviewCameraCommand['action'],
    worldX?: number,
    worldY?: number,
  ) => void;

  // Economy & Missions
  readonly buyPreviewSeed: (speciesId: PreviewSpeciesId) => void;
  readonly buyPreviewBundle: (bundleId: string) => void;
  readonly claimMission: (missionId: string) => void;

  // Ranger Alert & 5-Question Recovery
  readonly tickActivePlayAlert: (deltaMs: number, nowMs?: number) => void;
  readonly tickThreatCountdown: (nowMs?: number) => void;
  readonly resolveRangerChallenge: (correctCount: number, nowMs?: number) => void;
  readonly openRecoveryCase: (caseId: string) => void;
  readonly resolveRecoveryChallenge: (
    caseId: string,
    correctCount: number,
    nowMs?: number,
  ) => void;

  // Preview Only Shortcuts (never mutate Classic MVP!)
  readonly resetPreview: (skipIntro?: boolean) => void;
  readonly shortcutReadyAllTimers: (nowMs?: number) => void;
  readonly shortcutNextGrowthStage: (nowMs?: number) => void;
  readonly shortcut15MatureNormal: (nowMs?: number) => void;
  readonly shortcut10MatureSpecial: (nowMs?: number) => void;
  readonly shortcutTriggerRangerAlert: (
    forcedThreatKind?: RangerThreatKind,
    nowMs?: number,
  ) => void;
  readonly shortcutShowSuccessfulDefense: (nowMs?: number) => void;
  readonly shortcutShowFailedRecoveryCase: (nowMs?: number) => void;
  readonly shortcutJumpToVictory: (nowMs?: number) => void;
}

let tapEffectCounter = 1;
let cameraCommandCounter = 1;
let alertIdCounter = 1;

export const INITIAL_GUARDIAN_WORLD_X = 435;
export const INITIAL_GUARDIAN_WORLD_Y = 415;

const DEFAULT_AVATAR: GuardianAvatarConfig = {
  name: 'Rowan',
  skinTone: 'golden_tan',
  hairstyle: 'wavy_bob',
  hairColor: 'chestnut',
  outfit: 'moss_vest',
  hat: 'ranger_brim',
  backpack: 'field_pack',
};

function createInitialSeedInventory(): Record<PreviewSpeciesId, number> {
  return {
    serviceberry: 3,
    paper_birch: 2,
    white_oak: 1,
    sugar_maple: 1,
    black_cherry: 1,
    eastern_red_cedar: 1,
    american_chestnut: 0,
    eastern_hemlock: 0,
  };
}

function createInitialState(skipIntro = false) {
  return {
    avatar: DEFAULT_AVATAR,
    hasCompletedIntro: skipIntro,
    outpostRestored: false,
    treelings: 200,
    seedInventory: createInitialSeedInventory(),
    clearedPlotIds: [] as string[],
    plantedTrees: [] as PreviewPlantedTree[],
    bonusMatureNormalTrees: 0,
    bonusMatureSpecialTrees: 0,
    claimedMissionIds: [] as string[],
    activePlayAlertMs: 0,
    nextThreatKind: 'poacher' as RangerThreatKind,
    threatPhase: 'none' as PreviewThreatPhase,
    threatCountdownSec: 0,
    activeAlert: null as ActiveRangerAlert | null,
    stolenCases: [] as StolenAssetCase[],
    activeRecoveryCaseId: null as string | null,
    rescuedLog: [] as RescuedAssetRecord[],
    selectedTool: { kind: 'shovel' } as PreviewSelectedTool,
    selectedPlotId: null as string | null,
    activeZoneId: 'forest_edge' as WoodlandZoneId,
    activeModal: (skipIntro ? 'none' : 'avatar_intro') as PreviewActiveModal,
    fieldGuideTab: 'trees' as FieldGuideTab,
    inspectedAnimalId: null as string | null,
    isPlantTrayOpen: false,
    isPreviewPanelOpen: false,
    reducedMotionOverride: false,
    soundEnabled: true,
    statusToast:
      'Welcome to Whispering Woods! Drag to explore all 6 zones, or tap a natural obstacle with your free Shovel.',
    lastTapEffect: null as PreviewTapEffect | null,
    lastCameraCommand: null as PreviewCameraCommand | null,
    guardianWorldX: INITIAL_GUARDIAN_WORLD_X,
    guardianWorldY: INITIAL_GUARDIAN_WORLD_Y,
    guardianReaction: 'idle' as GuardianReactionKind,
    guardianReactionNonce: 0,
  };
}

function persistState(
  state: GuardianPreviewStore,
  storage?: PreviewStorageLike | null,
): void {
  const snapshot: PersistedGuardianPreviewSnapshot = {
    schemaVersion: 2,
    savedAtMs: Date.now(),
    avatar: state.avatar,
    hasCompletedIntro: state.hasCompletedIntro,
    outpostRestored: state.outpostRestored,
    treelings: state.treelings,
    seedInventory: state.seedInventory,
    clearedPlotIds: state.clearedPlotIds,
    plantedTrees: state.plantedTrees,
    bonusMatureNormalTrees: state.bonusMatureNormalTrees,
    bonusMatureSpecialTrees: state.bonusMatureSpecialTrees,
    claimedMissionIds: state.claimedMissionIds,
    activePlayAlertMs: state.activePlayAlertMs,
    nextThreatKind: state.nextThreatKind,
    stolenCases: state.stolenCases,
    rescuedLog: state.rescuedLog,
  };
  saveGuardianPreviewSnapshot(snapshot, storage);
}

function createRangerAlertPayload(
  state: GuardianPreviewStore,
  threatKind: RangerThreatKind,
): ActiveRangerAlert {
  alertIdCounter += 1;
  const id = `alert_${alertIdCounter}`;

  if (threatKind === 'illegal_logger') {
    const specialTree = state.plantedTrees.find(
      (t) => PREVIEW_SEEDS_BY_ID[t.speciesId].category === 'special' && !t.rescuePending,
    );
    const plot = specialTree ? PREVIEW_PLOTS_BY_ID[specialTree.plotId] : null;
    const zone = plot
      ? WOODLAND_ZONES_BY_ID[plot.zoneId]
      : WOODLAND_ZONES_BY_ID.deep_woodland_sanctuary;
    return {
      id,
      threatKind: 'illegal_logger',
      targetKind: 'special_tree',
      targetName: specialTree
        ? PREVIEW_SEEDS_BY_ID[specialTree.speciesId].name
        : 'American Chestnut',
      targetPlotId: specialTree?.plotId,
      zoneId: zone.id,
      worldX: plot ? plot.worldX + 46 : zone.centerX + 80,
      worldY: plot ? plot.worldY - 12 : zone.centerY - 20,
    };
  }

  // Poacher targets a protected animal (Eastern Box Turtle or Red Wolf)
  const boxTurtle = PREVIEW_ANIMALS.find((a) => a.id === 'eastern_box_turtle');
  const redWolf = PREVIEW_ANIMALS.find((a) => a.id === 'red_wolf');
  const openIds = new Set(
    state.stolenCases.filter((c) => c.status === 'open').map((c) => c.animalId),
  );
  const chosen =
    boxTurtle && !openIds.has(boxTurtle.id)
      ? boxTurtle
      : redWolf && !openIds.has(redWolf.id)
        ? redWolf
        : boxTurtle;
  const zoneId = chosen?.zoneId ?? 'creekside_refuge';
  return {
    id,
    threatKind: 'poacher',
    targetKind: 'animal',
    targetName: chosen?.name ?? 'Eastern Box Turtle',
    targetAnimalId: chosen?.id ?? 'eastern_box_turtle',
    zoneId,
    worldX: chosen ? chosen.homeWorldX + 52 : 1420,
    worldY: chosen ? chosen.homeWorldY - 16 : 1265,
  };
}

function createStolenCaseFromAlert(
  alert: ActiveRangerAlert,
  nowMs: number,
): StolenAssetCase {
  return {
    id: `case_${alert.id}_${nowMs}`,
    threatKind: alert.threatKind,
    assetKind: alert.targetKind,
    assetName: alert.targetName,
    plotId: alert.targetPlotId,
    animalId: alert.targetAnimalId,
    zoneId: alert.zoneId,
    createdAtMs: nowMs,
    status: 'open',
  };
}

export const useGuardianPreviewStore = create<GuardianPreviewStore>()(
  subscribeWithSelector((set, get) => ({
    ...createInitialState(false),

    hydrateFromStorage: (storage) => {
      const saved = loadGuardianPreviewSnapshot(storage);
      if (!saved) return;
      const mergedSeeds: Record<PreviewSpeciesId, number> = {
        ...createInitialSeedInventory(),
        ...saved.seedInventory,
      };
      set({
        avatar: {
          ...DEFAULT_AVATAR,
          ...saved.avatar,
        },
        hasCompletedIntro: saved.hasCompletedIntro,
        outpostRestored: saved.outpostRestored,
        treelings: saved.treelings,
        seedInventory: mergedSeeds,
        clearedPlotIds: saved.clearedPlotIds,
        plantedTrees: saved.plantedTrees,
        bonusMatureNormalTrees: saved.bonusMatureNormalTrees,
        bonusMatureSpecialTrees: saved.bonusMatureSpecialTrees,
        claimedMissionIds: saved.claimedMissionIds ?? [],
        activePlayAlertMs: saved.activePlayAlertMs ?? 0,
        nextThreatKind: saved.nextThreatKind ?? 'poacher',
        stolenCases: saved.stolenCases ?? [],
        rescuedLog: saved.rescuedLog ?? [],
        activeModal: saved.hasCompletedIntro ? 'none' : 'avatar_intro',
        statusToast: 'Welcome back to Whispering Woods! Your trees and timers are safe.',
      });
    },

    updateAvatar: (patch) => {
      set((state) => ({
        avatar: { ...state.avatar, ...patch },
      }));
      persistState(get());
    },

    completeIntro: () => {
      set((state) => ({
        hasCompletedIntro: true,
        activeModal: 'none',
        guardianReaction: 'celebrating',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `Guardian ${state.avatar.name.trim() || 'Rowan'} arrived at Forest Edge! Clear obstacles with your free Shovel and drag to explore all 6 zones.`,
      }));
      persistState(get());
    },

    selectShovelTool: () =>
      set({
        selectedTool: { kind: 'shovel' },
        isPlantTrayOpen: false,
        statusToast:
          'Free Shovel ready — tap any brush, stump, rocks, or fallen wood to clear a space (0 Treelings).',
      }),

    selectSeed: (speciesId) => {
      const spec = PREVIEW_SEEDS_BY_ID[speciesId];
      const count = get().seedInventory[speciesId] ?? 0;
      set({
        selectedTool: { kind: 'seed', speciesId },
        isPlantTrayOpen: true,
        statusToast:
          count > 0
            ? `Selected ${spec.name} (×${count}). Tap any cleared space to plant!`
            : `No ${spec.name} seeds in your pack—open Market or complete a Mission to get more.`,
      });
    },

    selectWaterTool: () => {
      const summary = getWaterReadySummary(get().plantedTrees, Date.now());
      set({
        selectedTool: { kind: 'water' },
        isPlantTrayOpen: false,
        statusToast:
          summary.readyCount > 0
            ? `Watering Can ready — ${summary.readyCount} tree${summary.readyCount === 1 ? '' : 's'} ready to water!`
            : summary.nextReadyInMs !== null
              ? `Trees are absorbing moisture. Next watering ready in ${Math.ceil(summary.nextReadyInMs / 1000)}s.`
              : 'Watering Can selected. Plant a seed, then water it right away!',
      });
    },

    togglePlantTray: (force) =>
      set((state) => ({
        isPlantTrayOpen: force !== undefined ? force : !state.isPlantTrayOpen,
      })),

    setActiveZone: (zoneId) => set({ activeZoneId: zoneId }),

    selectPlotOnly: (plotId) => set({ selectedPlotId: plotId }),

    waterSelectedTree: (plotId, nowMs = Date.now()) => {
      const prevTool = get().selectedTool;
      set({ selectedTool: { kind: 'water' } });
      get().tapPlot(plotId, nowMs);
      if (prevTool.kind !== 'water') {
        set({ selectedTool: prevTool });
      }
    },

    tapPlot: (plotId, nowMs = Date.now()) => {
      const state = get();
      const plot = PREVIEW_PLOTS_BY_ID[plotId];
      if (!plot) return;

      const existingTree = state.plantedTrees.find((t) => t.plotId === plotId);
      const isCleared = state.clearedPlotIds.includes(plotId) || Boolean(existingTree);

      // 1. Existing planted tree -> Timed watering care (0..25 with exact 30-second per-tree lockout)
      if (existingTree) {
        const spec = PREVIEW_SEEDS_BY_ID[existingTree.speciesId];

        if (existingTree.rescuePending) {
          const openCase = state.stolenCases.find(
            (c) => c.status === 'open' && c.plotId === plotId,
          );
          set({
            selectedPlotId: plotId,
            activeZoneId: plot.zoneId,
            activeRecoveryCaseId: openCase?.id ?? state.activeRecoveryCaseId,
            activeModal: 'recovery',
            statusToast: `${spec.name} is in a Recovery Case—complete the 5-question Recovery Challenge to return it safely!`,
          });
          return;
        }

        if (existingTree.waterings >= PREVIEW_MAX_WATERINGS) {
          set({
            selectedPlotId: plotId,
            activeZoneId: plot.zoneId,
            statusToast: `${spec.name} is a thriving Mature Tree (${PREVIEW_MAX_WATERINGS}/${PREVIEW_MAX_WATERINGS})!`,
          });
          return;
        }

        // Strict per-tree 30-second lockout (prevents rapid repeat taps!)
        if (!isTreeWaterReady(existingTree, nowMs)) {
          const remainingSec = Math.ceil(
            getWaterCooldownRemainingMs(existingTree, nowMs) / 1000,
          );
          set({
            selectedPlotId: plotId,
            activeZoneId: plot.zoneId,
            statusToast: `${spec.name} is absorbing water (${existingTree.waterings}/${PREVIEW_MAX_WATERINGS}). Next watering ready in ${remainingSec}s!`,
          });
          return;
        }

        const nextWaterings = Math.min(PREVIEW_MAX_WATERINGS, existingTree.waterings + 1);
        const prevStage = derivePreviewStage(existingTree.waterings);
        const nextStage = derivePreviewStage(nextWaterings);
        const stageUp = nextStage > prevStage;
        const treelingBonus = stageUp ? 12 : 3;

        const updatedTrees = state.plantedTrees.map((t) =>
          t.plotId === plotId
            ? {
                ...t,
                waterings: nextWaterings,
                lastWateredAtMs: nowMs,
                waterReadyAtMs:
                  nextWaterings >= PREVIEW_MAX_WATERINGS
                    ? nowMs
                    : nowMs + PREVIEW_WATER_COOLDOWN_MS,
              }
            : t,
        );

        tapEffectCounter += 1;
        set({
          plantedTrees: updatedTrees,
          treelings: state.treelings + treelingBonus,
          selectedPlotId: plotId,
          activeZoneId: plot.zoneId,
          outpostRestored: state.outpostRestored || stageUp,
          guardianWorldX: plot.worldX - 42,
          guardianWorldY: plot.worldY + 14,
          guardianReaction: stageUp ? 'celebrating' : 'watering',
          guardianReactionNonce: state.guardianReactionNonce + 1,
          statusToast:
            nextWaterings >= PREVIEW_MAX_WATERINGS
              ? `✨ ${spec.name} reached Mature Tree (${PREVIEW_MAX_WATERINGS}/${PREVIEW_MAX_WATERINGS})! +${treelingBonus} Treelings!`
              : stageUp
                ? `🌱 ${spec.name} grew to Stage ${nextStage}: ${PREVIEW_STAGE_NAMES[nextStage]} (${nextWaterings}/${PREVIEW_MAX_WATERINGS})! Next water in 30s.`
                : `Watered ${spec.name} (${nextWaterings}/${PREVIEW_MAX_WATERINGS} • ${PREVIEW_STAGE_NAMES[nextStage]}). Next water in 30s.`,
          lastTapEffect: {
            id: tapEffectCounter,
            plotId,
            worldX: plot.worldX,
            worldY: plot.worldY,
            kind: stageUp ? 'grow' : 'water',
            label: stageUp
              ? `Stage ${nextStage}! (${nextWaterings}/25)`
              : `💧 ${nextWaterings} / 25`,
          },
        });
        persistState(get());
        return;
      }

      // 2. Obstructed space -> MUST be cleared with the free Shovel first (0 Treelings!)
      if (!isCleared) {
        if (state.selectedTool.kind !== 'shovel') {
          set({
            selectedPlotId: plotId,
            activeZoneId: plot.zoneId,
            statusToast: `This space has ${plot.obstacle.replace('_', ' ')}! Select the free Shovel first to clear it before planting.`,
          });
          return;
        }

        tapEffectCounter += 1;
        set({
          clearedPlotIds: [...state.clearedPlotIds, plotId],
          selectedPlotId: plotId,
          activeZoneId: plot.zoneId,
          guardianWorldX: plot.worldX - 42,
          guardianWorldY: plot.worldY + 14,
          guardianReaction: 'digging',
          guardianReactionNonce: state.guardianReactionNonce + 1,
          statusToast: `New planting space restored! (${plot.zoneName}) Pick a seed from Plant to grow a tree here.`,
          lastTapEffect: {
            id: tapEffectCounter,
            plotId,
            worldX: plot.worldX,
            worldY: plot.worldY,
            kind: 'dig',
            label: 'New planting space restored!',
          },
        });
        persistState(get());
        return;
      }

      // 3. Cleared empty space -> Plant selected seed (first watering immediately available!)
      if (state.selectedTool.kind === 'shovel') {
        set({
          selectedPlotId: plotId,
          activeZoneId: plot.zoneId,
          isPlantTrayOpen: true,
          statusToast: `${plot.label} is cleared and ready! Tap a seed in the Plant tray to plant here.`,
        });
        return;
      }

      if (state.selectedTool.kind === 'water') {
        set({
          selectedPlotId: plotId,
          activeZoneId: plot.zoneId,
          statusToast: 'Cleared space is empty! Select a seed to plant before watering.',
        });
        return;
      }

      const speciesId = state.selectedTool.speciesId;
      const spec = PREVIEW_SEEDS_BY_ID[speciesId];
      const owned = state.seedInventory[speciesId] ?? 0;

      if (owned <= 0) {
        set({
          selectedPlotId: plotId,
          activeZoneId: plot.zoneId,
          statusToast: `Out of ${spec.name} seeds! Open Market or Missions to earn more.`,
        });
        return;
      }

      const newTree: PreviewPlantedTree = {
        plotId,
        speciesId,
        waterings: 0,
        plantedAtMs: nowMs,
        lastWateredAtMs: null,
        waterReadyAtMs: nowMs, // First watering immediately ready!
        rescuePending: false,
      };

      tapEffectCounter += 1;
      set({
        plantedTrees: [...state.plantedTrees, newTree],
        seedInventory: {
          ...state.seedInventory,
          [speciesId]: owned - 1,
        },
        selectedPlotId: plotId,
        activeZoneId: plot.zoneId,
        guardianWorldX: plot.worldX - 42,
        guardianWorldY: plot.worldY + 14,
        guardianReaction: 'celebrating',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `Planted ${spec.name} in ${plot.zoneName}! Tap its bright water-drop icon for its immediate first watering.`,
        lastTapEffect: {
          id: tapEffectCounter,
          plotId,
          worldX: plot.worldX,
          worldY: plot.worldY,
          kind: 'plant',
          label: `Planted ${spec.name}!`,
        },
      });
      persistState(get());
    },

    restoreOutpost: () => {
      const state = get();
      if (state.outpostRestored) return;
      tapEffectCounter += 1;
      set({
        outpostRestored: true,
        treelings: state.treelings + 25,
        guardianWorldX: 465,
        guardianWorldY: 365,
        guardianReaction: 'celebrating',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: 'Ranger Outpost restored! +25 Treelings awarded.',
        lastTapEffect: {
          id: tapEffectCounter,
          worldX: 420,
          worldY: 300,
          kind: 'sparkle',
          label: 'Outpost Restored! +25T',
        },
      });
      persistState(get());
    },

    tapAnimal: (animalId) => {
      const animal = PREVIEW_ANIMALS.find((a) => a.id === animalId);
      if (!animal) return;
      set({
        inspectedAnimalId: animalId,
        activeZoneId: animal.zoneId,
        activeModal: 'animal_fact',
        statusToast: `Spotted ${animal.name} (${animal.scientificName}) in ${WOODLAND_ZONES_BY_ID[animal.zoneId].name}!`,
      });
    },

    tapWarningAlert: () => {
      const state = get();
      if (state.threatPhase === 'warning' && state.activeAlert) {
        set({
          threatPhase: 'challenge',
          activeModal: 'ranger_challenge',
          statusToast: `Rapid Ranger Challenge started! Score 2/3 or higher to protect ${state.activeAlert.targetName}.`,
        });
        return;
      }

      const openCase = state.stolenCases.find((c) => c.status === 'open');
      if (openCase) {
        set({
          activeRecoveryCaseId: openCase.id,
          activeModal: 'recovery',
          statusToast: `Recovery Challenge opened for ${openCase.assetName}! Score 3/5 or higher to return it safely.`,
        });
      }
    },

    locateActiveAlert: () => {
      const state = get();
      if (!state.activeAlert) return;
      cameraCommandCounter += 1;
      set({
        activeZoneId: state.activeAlert.zoneId,
        lastCameraCommand: {
          id: cameraCommandCounter,
          action: 'pan_to_point',
          worldX: state.activeAlert.worldX,
          worldY: state.activeAlert.worldY,
        },
      });
    },

    openModal: (modal, fieldGuideTab) =>
      set((state) => ({
        activeModal: modal,
        fieldGuideTab: fieldGuideTab ?? state.fieldGuideTab,
        isPlantTrayOpen: false,
        inspectedAnimalId: modal === 'animal_fact' ? state.inspectedAnimalId : null,
      })),

    closeModal: () =>
      set((state) => ({
        activeModal: 'none',
        inspectedAnimalId: null,
        threatPhase: state.threatPhase === 'challenge' ? 'warning' : state.threatPhase,
      })),

    setFieldGuideTab: (tab) => set({ fieldGuideTab: tab }),

    togglePreviewPanel: () =>
      set((state) => ({ isPreviewPanelOpen: !state.isPreviewPanelOpen })),

    toggleReducedMotionOverride: () =>
      set((state) => ({ reducedMotionOverride: !state.reducedMotionOverride })),

    toggleSoundEnabled: () => set((state) => ({ soundEnabled: !state.soundEnabled })),

    issueCameraCommand: (action, worldX, worldY) => {
      cameraCommandCounter += 1;
      set({
        lastCameraCommand: {
          id: cameraCommandCounter,
          action,
          worldX,
          worldY,
        },
      });
    },

    buyPreviewSeed: (speciesId) => {
      const state = get();
      const spec = PREVIEW_SEEDS_BY_ID[speciesId];
      if (state.treelings < spec.costTreelings) {
        set({
          statusToast: `Need ${spec.costTreelings - state.treelings} more Treelings for ${spec.name}.`,
        });
        return;
      }

      set({
        treelings: state.treelings - spec.costTreelings,
        seedInventory: {
          ...state.seedInventory,
          [speciesId]: (state.seedInventory[speciesId] ?? 0) + 1,
        },
        selectedTool: { kind: 'seed', speciesId },
        statusToast: `Purchased 1× ${spec.name} for ${spec.costTreelings} Treelings!`,
      });
      persistState(get());
    },

    buyPreviewBundle: (bundleId) => {
      const state = get();
      const bundle = PREVIEW_BUNDLES.find((b) => b.id === bundleId);
      if (!bundle) return;
      if (state.treelings < bundle.costTreelings) {
        set({
          statusToast: `Need ${bundle.costTreelings - state.treelings} more Treelings for ${bundle.name}.`,
        });
        return;
      }

      const nextInv: Record<PreviewSpeciesId, number> = { ...state.seedInventory };
      for (const entry of bundle.contents) {
        nextInv[entry.speciesId] = (nextInv[entry.speciesId] ?? 0) + entry.quantity;
      }

      set({
        treelings: state.treelings - bundle.costTreelings,
        seedInventory: nextInv,
        statusToast: `Purchased ${bundle.name} (${bundle.costTreelings}T) — 100% transparent guaranteed seeds added!`,
      });
      persistState(get());
    },

    claimMission: (missionId) => {
      const state = get();
      if (state.claimedMissionIds.includes(missionId)) return;
      const mission = CONSERVATION_MISSIONS.find((m) => m.id === missionId);
      if (!mission) return;

      const metrics = derivePreviewMetrics(state);
      const plantedGroups = new Set(
        state.plantedTrees.map((t) => PREVIEW_SEEDS_BY_ID[t.speciesId].guideGroup),
      );
      const isComplete =
        (missionId === 'mission_clear_5' && state.clearedPlotIds.length >= 5) ||
        (missionId === 'mission_plant_3_groups' &&
          plantedGroups.has('pioneer') &&
          plantedGroups.has('canopy') &&
          plantedGroups.has('wildlife_shelter')) ||
        (missionId === 'mission_reach_15_normal' && metrics.matureNormalCount >= 15) ||
        (missionId === 'mission_protect_sanctuary' &&
          state.rescuedLog.some((r) => r.outcome === 'defended'));

      if (!isComplete) {
        set({
          statusToast: `Mission "${mission.title}" is still in progress—keep restoring Whispering Woods!`,
        });
        return;
      }

      const nextInv: Record<PreviewSpeciesId, number> = { ...state.seedInventory };
      let seedText = '';
      if (mission.rewardSpecialSeed) {
        nextInv[mission.rewardSpecialSeed] =
          (nextInv[mission.rewardSpecialSeed] ?? 0) + 1;
        seedText = ` + 1× ${PREVIEW_SEEDS_BY_ID[mission.rewardSpecialSeed].name} seed`;
      }

      set({
        treelings: state.treelings + mission.rewardTreelings,
        seedInventory: nextInv,
        claimedMissionIds: [...state.claimedMissionIds, missionId],
        guardianReaction: 'celebrating',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `Mission complete: "${mission.title}"! Awarded +${mission.rewardTreelings} Treelings${seedText}!`,
      });
      persistState(get());
    },

    /**
     * Active-play-only 5-minute (300,000 ms) Ranger Alert cadence.
     * ONLY accumulates when protected assets exist and gameplay is active (never offline!).
     */
    tickActivePlayAlert: (deltaMs, nowMs = Date.now()) => {
      if (deltaMs <= 0 || !Number.isFinite(deltaMs)) return;
      const state = get();
      if (state.threatPhase === 'warning' || state.threatPhase === 'challenge') return;

      const metrics = derivePreviewMetrics(state);
      if (!metrics.hasProtectedAssets) return;

      const accumulated = state.activePlayAlertMs + deltaMs;
      if (accumulated < RANGER_ALERT_INTERVAL_MS) {
        set({ activePlayAlertMs: accumulated });
        return;
      }

      // Exactly 5 minutes reached -> trigger alternating Ranger Alert!
      const threatKind = state.nextThreatKind;
      const nextKind: RangerThreatKind =
        threatKind === 'poacher' ? 'illegal_logger' : 'poacher';
      const alert = createRangerAlertPayload(state, threatKind);
      const zoneName = WOODLAND_ZONES_BY_ID[alert.zoneId].name;

      tapEffectCounter += 1;
      set({
        activePlayAlertMs: 0,
        nextThreatKind: nextKind,
        threatPhase: 'warning',
        threatCountdownSec: RANGER_ALERT_WARNING_SEC,
        activeAlert: alert,
        guardianReaction: 'alert',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `⚠ Ranger Alert in ${zoneName}! ${
          threatKind === 'poacher'
            ? 'Poacher spotted near'
            : 'Illegal logger spotted near'
        } ${alert.targetName}! Tap Alert within 25s!`,
        lastTapEffect: {
          id: tapEffectCounter,
          worldX: alert.worldX,
          worldY: alert.worldY,
          kind: 'alert',
          label: `⚠ Alert: ${zoneName}!`,
        },
      });
      persistState(get());
      void nowMs;
    },

    tickThreatCountdown: (nowMs = Date.now()) => {
      const state = get();
      if (state.threatPhase !== 'warning' || !state.activeAlert) return;

      if (state.threatCountdownSec <= 1) {
        // Ignored warning -> creates recoverable Stolen Animal or Stolen Tree case (NEVER deletes progress!)
        const newCase = createStolenCaseFromAlert(state.activeAlert, nowMs);
        const updatedTrees = state.activeAlert.targetPlotId
          ? state.plantedTrees.map((t) =>
              t.plotId === state.activeAlert?.targetPlotId
                ? { ...t, rescuePending: true }
                : t,
            )
          : state.plantedTrees;

        set({
          threatPhase: 'none',
          threatCountdownSec: 0,
          activeAlert: null,
          plantedTrees: updatedTrees,
          stolenCases: [...state.stolenCases, newCase],
          activeRecoveryCaseId: newCase.id,
          guardianReaction: 'alert',
          guardianReactionNonce: state.guardianReactionNonce + 1,
          statusToast: `Alert missed—${newCase.assetName} needs recovery! Nothing is permanently lost: open Missions to start the 5-question Recovery Challenge.`,
        });
        persistState(get());
        return;
      }

      set({ threatCountdownSec: state.threatCountdownSec - 1 });
    },

    resolveRangerChallenge: (correctCount, nowMs = Date.now()) => {
      const state = get();
      const alert =
        state.activeAlert ?? createRangerAlertPayload(state, state.nextThreatKind);
      const zoneName = WOODLAND_ZONES_BY_ID[alert.zoneId].name;

      if (correctCount >= 2) {
        tapEffectCounter += 1;
        const record: RescuedAssetRecord = {
          id: `def_${alert.id}_${nowMs}`,
          assetName: alert.targetName,
          assetKind: alert.targetKind,
          zoneId: alert.zoneId,
          outcome: 'defended',
          timestampMs: nowMs,
        };
        set({
          threatPhase: 'defended',
          threatCountdownSec: 0,
          activeAlert: null,
          activeModal: 'none',
          treelings: state.treelings + 50,
          rescuedLog: [record, ...state.rescuedLog],
          guardianReaction: 'celebrating',
          guardianReactionNonce: state.guardianReactionNonce + 1,
          statusToast: `🛡 Protected ${alert.targetName} in ${zoneName} (${correctCount}/3)! Intruder departed & +50 Treelings awarded!`,
          lastTapEffect: {
            id: tapEffectCounter,
            worldX: alert.worldX,
            worldY: alert.worldY,
            kind: 'protect',
            label: 'Sanctuary Protected! +50T',
          },
        });
        persistState(get());
        return;
      }

      // Failed defense (< 2/3) -> creates recoverable Stolen Animal or Stolen Tree case (zero permanent loss!)
      const newCase = createStolenCaseFromAlert(alert, nowMs);
      const updatedTrees = alert.targetPlotId
        ? state.plantedTrees.map((t) =>
            t.plotId === alert.targetPlotId ? { ...t, rescuePending: true } : t,
          )
        : state.plantedTrees;

      set({
        threatPhase: 'none',
        threatCountdownSec: 0,
        activeAlert: null,
        plantedTrees: updatedTrees,
        stolenCases: [...state.stolenCases, newCase],
        activeRecoveryCaseId: newCase.id,
        activeModal: 'recovery',
        guardianReaction: 'alert',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `${newCase.assetName} was taken (${correctCount}/3)—zero progress is lost! Score 3/5 on the Recovery Challenge to bring it home.`,
      });
      persistState(get());
    },

    openRecoveryCase: (caseId) =>
      set({
        activeRecoveryCaseId: caseId,
        activeModal: 'recovery',
      }),

    resolveRecoveryChallenge: (caseId, correctCount, nowMs = Date.now()) => {
      const state = get();
      const targetCase = state.stolenCases.find((c) => c.id === caseId);
      if (!targetCase) {
        set({ activeModal: 'none', activeRecoveryCaseId: null });
        return;
      }

      if (correctCount >= 3) {
        const updatedCases = state.stolenCases.map((c) =>
          c.id === caseId ? { ...c, status: 'recovered' as const } : c,
        );
        const updatedTrees = targetCase.plotId
          ? state.plantedTrees.map((t) =>
              t.plotId === targetCase.plotId ? { ...t, rescuePending: false } : t,
            )
          : state.plantedTrees;
        const zone = WOODLAND_ZONES_BY_ID[targetCase.zoneId];
        const record: RescuedAssetRecord = {
          id: `rec_${caseId}_${nowMs}`,
          assetName: targetCase.assetName,
          assetKind: targetCase.assetKind,
          zoneId: targetCase.zoneId,
          outcome: 'recovered',
          timestampMs: nowMs,
        };

        tapEffectCounter += 1;
        set({
          stolenCases: updatedCases,
          plantedTrees: updatedTrees,
          rescuedLog: [record, ...state.rescuedLog],
          activeRecoveryCaseId: null,
          activeModal: 'none',
          guardianReaction: 'celebrating',
          guardianReactionNonce: state.guardianReactionNonce + 1,
          statusToast: `🎉 Recovery succeeded (${correctCount}/5)! ${targetCase.assetName} returned safely to ${zone.name}!`,
          lastTapEffect: {
            id: tapEffectCounter,
            worldX: zone.centerX,
            worldY: zone.centerY,
            kind: 'sparkle',
            label: `${targetCase.assetName} Returned!`,
          },
        });
        persistState(get());
        return;
      }

      set({
        activeModal: 'none',
        statusToast: `Good effort (${correctCount}/5)! Score at least 3/5 anytime from Missions to return ${targetCase.assetName} safely.`,
      });
    },

    // ======================== PREVIEW ONLY SHORTCUTS ========================

    resetPreview: (skipIntro = false) => {
      clearGuardianPreviewSnapshot();
      cameraCommandCounter += 1;
      set({
        ...createInitialState(skipIntro),
        lastCameraCommand: {
          id: cameraCommandCounter,
          action: 'return_to_guardian',
        },
      });
    },

    shortcutReadyAllTimers: (nowMs = Date.now()) => {
      const state = get();
      if (state.plantedTrees.length === 0) {
        set({
          statusToast: 'Preview Only — Plant a tree first to ready its 30s timer.',
        });
        return;
      }
      set({
        plantedTrees: state.plantedTrees.map((t) => ({
          ...t,
          waterReadyAtMs: nowMs,
        })),
        statusToast: 'Preview Only — All planted tree timers are now Water Ready!',
      });
      persistState(get());
    },

    shortcutNextGrowthStage: (nowMs = Date.now()) => {
      const state = get();
      if (state.plantedTrees.length === 0) {
        const plot = PREVIEW_PLOTS[0];
        if (!plot) return;
        const seeded: PreviewPlantedTree = {
          plotId: plot.id,
          speciesId: 'serviceberry',
          waterings: 5,
          plantedAtMs: nowMs,
          lastWateredAtMs: nowMs,
          waterReadyAtMs: nowMs,
          rescuePending: false,
        };
        tapEffectCounter += 1;
        set({
          clearedPlotIds: Array.from(new Set([...state.clearedPlotIds, plot.id])),
          plantedTrees: [seeded],
          selectedPlotId: plot.id,
          outpostRestored: true,
          statusToast:
            'Preview Only — Planted & grew Serviceberry to Stage 2: Sprout (5/25).',
          lastTapEffect: {
            id: tapEffectCounter,
            plotId: plot.id,
            worldX: plot.worldX,
            worldY: plot.worldY,
            kind: 'grow',
            label: 'Preview Only: Stage 2',
          },
        });
        persistState(get());
        return;
      }

      const targetId =
        state.selectedPlotId &&
        state.plantedTrees.some((t) => t.plotId === state.selectedPlotId)
          ? state.selectedPlotId
          : state.plantedTrees[0]?.plotId;
      if (!targetId) return;

      const updated = state.plantedTrees.map((t) => {
        if (t.plotId !== targetId) return t;
        const nextW = Math.min(
          PREVIEW_MAX_WATERINGS,
          Math.floor(t.waterings / PREVIEW_WATERINGS_PER_STAGE) *
            PREVIEW_WATERINGS_PER_STAGE +
            PREVIEW_WATERINGS_PER_STAGE,
        );
        return {
          ...t,
          waterings: nextW,
          lastWateredAtMs: nowMs,
          waterReadyAtMs: nowMs,
        };
      });

      const changed = updated.find((t) => t.plotId === targetId);
      const plot = PREVIEW_PLOTS_BY_ID[targetId];
      const stage = changed ? derivePreviewStage(changed.waterings) : 1;
      tapEffectCounter += 1;

      set({
        plantedTrees: updated,
        selectedPlotId: targetId,
        outpostRestored: true,
        statusToast: `Preview Only — Advanced to Stage ${stage}: ${PREVIEW_STAGE_NAMES[stage]} (${changed?.waterings ?? 0}/25).`,
        lastTapEffect: plot
          ? {
              id: tapEffectCounter,
              plotId: targetId,
              worldX: plot.worldX,
              worldY: plot.worldY,
              kind: 'grow',
              label: `Preview Only: Stage ${stage}`,
            }
          : state.lastTapEffect,
      });
      persistState(get());
    },

    shortcut15MatureNormal: (nowMs = Date.now()) => {
      const normalSpecies: readonly PreviewSpeciesId[] = [
        'serviceberry',
        'paper_birch',
        'white_oak',
        'sugar_maple',
        'black_cherry',
        'eastern_red_cedar',
      ];
      // Spread 15 mature normal trees organically across the first 4 zones!
      const chosenPlots = [
        'gp_01',
        'gp_02',
        'gp_03',
        'gp_05',
        'gp_11',
        'gp_12',
        'gp_15',
        'gp_21',
        'gp_22',
        'gp_25',
        'gp_31',
        'gp_32',
        'gp_34',
        'gp_36',
        'gp_41',
      ];
      const trees: PreviewPlantedTree[] = chosenPlots.map((plotId, idx) => ({
        plotId,
        speciesId: normalSpecies[idx % normalSpecies.length] ?? 'serviceberry',
        waterings: PREVIEW_MAX_WATERINGS,
        plantedAtMs: nowMs - 900_000,
        lastWateredAtMs: nowMs - 60_000,
        waterReadyAtMs: nowMs,
        rescuePending: false,
      }));

      set((state) => ({
        clearedPlotIds: Array.from(new Set([...state.clearedPlotIds, ...chosenPlots])),
        plantedTrees: trees,
        bonusMatureNormalTrees: 0,
        bonusMatureSpecialTrees: 0,
        outpostRestored: true,
        treelings: Math.max(state.treelings, 360),
        guardianReaction: 'celebrating',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast:
          'Preview Only — 15 Mature Normal Trees grown! Woodland Visitors & Residents arrived across the forest!',
      }));
      persistState(get());
    },

    shortcut10MatureSpecial: (nowMs = Date.now()) => {
      get().shortcut15MatureNormal(nowMs);
      const specialPlotIds = [
        'gp_23',
        'gp_26',
        'gp_28',
        'gp_43',
        'gp_46',
        'gp_51',
        'gp_52',
        'gp_54',
        'gp_56',
        'gp_58',
      ];
      const specialSpecies: readonly PreviewSpeciesId[] = [
        'american_chestnut',
        'eastern_hemlock',
      ];

      set((state) => {
        const existingById = new Map(state.plantedTrees.map((t) => [t.plotId, t]));
        specialPlotIds.forEach((plotId, idx) => {
          existingById.set(plotId, {
            plotId,
            speciesId: specialSpecies[idx % specialSpecies.length] ?? 'american_chestnut',
            waterings: PREVIEW_MAX_WATERINGS,
            plantedAtMs: nowMs - 900_000,
            lastWateredAtMs: nowMs - 60_000,
            waterReadyAtMs: nowMs,
            rescuePending: false,
          });
        });

        return {
          clearedPlotIds: Array.from(
            new Set([...state.clearedPlotIds, ...specialPlotIds]),
          ),
          plantedTrees: Array.from(existingById.values()),
          bonusMatureNormalTrees: 0,
          bonusMatureSpecialTrees: 0,
          treelings: Math.max(state.treelings, 540),
          statusToast:
            'Preview Only — 10 Mature Conservation/Special Trees grown! Eastern Box Turtle (VU) & Red Wolf (CR) now thrive in Whispering Woods!',
        };
      });
      persistState(get());
    },

    shortcutTriggerRangerAlert: (forcedThreatKind, nowMs = Date.now()) => {
      const current = get();
      const metrics = derivePreviewMetrics(current);
      if (!metrics.hasProtectedAssets) {
        get().shortcut10MatureSpecial(nowMs);
      }
      const state = get();
      const threatKind = forcedThreatKind ?? state.nextThreatKind;
      const nextKind: RangerThreatKind =
        threatKind === 'poacher' ? 'illegal_logger' : 'poacher';
      const alert = createRangerAlertPayload(state, threatKind);
      const zoneName = WOODLAND_ZONES_BY_ID[alert.zoneId].name;

      tapEffectCounter += 1;
      cameraCommandCounter += 1;
      set({
        activePlayAlertMs: 0,
        nextThreatKind: nextKind,
        threatPhase: 'warning',
        threatCountdownSec: RANGER_ALERT_WARNING_SEC,
        activeAlert: alert,
        activeZoneId: alert.zoneId,
        activeModal: 'none',
        guardianReaction: 'alert',
        guardianReactionNonce: state.guardianReactionNonce + 1,
        statusToast: `Preview Only — Ranger Alert in ${zoneName}! ${
          threatKind === 'poacher' ? 'Poacher' : 'Illegal logger'
        } spotted near ${alert.targetName} (25s countdown)!`,
        lastTapEffect: {
          id: tapEffectCounter,
          worldX: alert.worldX,
          worldY: alert.worldY,
          kind: 'alert',
          label: `⚠ Ranger Alert: ${zoneName}!`,
        },
        lastCameraCommand: {
          id: cameraCommandCounter,
          action: 'pan_to_point',
          worldX: alert.worldX,
          worldY: alert.worldY,
        },
      });
      persistState(get());
    },

    shortcutShowSuccessfulDefense: (nowMs = Date.now()) => {
      get().shortcutTriggerRangerAlert('poacher', nowMs);
      get().resolveRangerChallenge(3, nowMs);
    },

    shortcutShowFailedRecoveryCase: (nowMs = Date.now()) => {
      get().shortcutTriggerRangerAlert('illegal_logger', nowMs);
      get().resolveRangerChallenge(1, nowMs);
    },

    shortcutJumpToVictory: (nowMs = Date.now()) => {
      get().shortcut10MatureSpecial(nowMs);
      set({
        threatPhase: 'none',
        activeAlert: null,
        activeModal: 'victory',
        statusToast: 'Preview Only — Whispering Woods Sanctuary Fully Restored!',
      });
      persistState(get());
    },
  })),
);
