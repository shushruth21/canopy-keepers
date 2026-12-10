import type {
  GuardianAvatarConfig,
  PreviewSpeciesId,
  WoodlandZoneId,
} from './guardianPreviewData';
import type {
  PreviewPlantedTree,
  RangerThreatKind,
  StolenAssetCase,
} from './guardianPreviewStore';

/**
 * Dedicated localStorage key strictly isolated from Classic MVP (`canopy_keepers_save_v1`).
 * Resetting Forest Guardian Preview clears ONLY this key.
 */
export const GUARDIAN_PREVIEW_STORAGE_KEY = 'canopy_keepers_guardian_preview_v2';

export interface RescuedAssetRecord {
  readonly id: string;
  readonly assetName: string;
  readonly assetKind: 'animal' | 'special_tree';
  readonly zoneId: WoodlandZoneId;
  readonly outcome: 'defended' | 'recovered';
  readonly timestampMs: number;
}

export interface PersistedGuardianPreviewSnapshot {
  readonly schemaVersion: 2;
  readonly savedAtMs: number;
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
  readonly activePlayAlertMs: number;
  readonly nextThreatKind: RangerThreatKind;
  readonly stolenCases: readonly StolenAssetCase[];
  readonly rescuedLog: readonly RescuedAssetRecord[];
}

export interface PreviewStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
}

function getDefaultStorage(): PreviewStorageLike | null {
  try {
    if (
      typeof window !== 'undefined' &&
      window.localStorage &&
      typeof window.localStorage.getItem === 'function' &&
      typeof window.localStorage.setItem === 'function' &&
      typeof window.localStorage.removeItem === 'function'
    ) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function saveGuardianPreviewSnapshot(
  snapshot: PersistedGuardianPreviewSnapshot,
  storage: PreviewStorageLike | null = getDefaultStorage(),
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(GUARDIAN_PREVIEW_STORAGE_KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function loadGuardianPreviewSnapshot(
  storage: PreviewStorageLike | null = getDefaultStorage(),
): PersistedGuardianPreviewSnapshot | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(GUARDIAN_PREVIEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Partial<PersistedGuardianPreviewSnapshot>;
    if (obj.schemaVersion !== 2) return null;
    if (!Array.isArray(obj.clearedPlotIds) || !Array.isArray(obj.plantedTrees)) {
      return null;
    }
    if (typeof obj.treelings !== 'number' || !Number.isFinite(obj.treelings)) {
      return null;
    }
    return obj as PersistedGuardianPreviewSnapshot;
  } catch {
    return null;
  }
}

export function clearGuardianPreviewSnapshot(
  storage: PreviewStorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(GUARDIAN_PREVIEW_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}
