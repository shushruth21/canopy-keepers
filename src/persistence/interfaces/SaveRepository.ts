/**
 * Versioned local-first persistence boundary.
 *
 * Phase 2 defines the typed contract only. Full localStorage serialization,
 * quota error handling, and schema migrations are intentionally deferred to Phase 3+.
 * The pure simulation layer must NEVER import from this directory.
 */

export const CURRENT_SAVE_SCHEMA_VERSION = 1 as const;

export type SaveMode = 'normal' | 'demo';

/**
 * Versioned wrapper stored by concrete persistence adapters.
 */
export interface SaveEnvelope<TSnapshot> {
  readonly schemaVersion: number;
  readonly savedAtMs: number;
  readonly mode: SaveMode;
  readonly payload: TSnapshot;
}

export type PersistenceErrorCode =
  | 'NOT_FOUND'
  | 'CORRUPTED_DATA'
  | 'UNSUPPORTED_VERSION'
  | 'STORAGE_UNAVAILABLE'
  | 'WRITE_FAILED';

export type PersistenceResult<T> =
  | { readonly ok: true; readonly value: T }
  | {
      readonly ok: false;
      readonly error: PersistenceErrorCode;
      readonly message: string;
    };

/**
 * Pure migration step upgrading a saved snapshot from schemaVersion N to N+1.
 */
export interface SaveMigration<TFrom = unknown, TTo = unknown> {
  readonly fromVersion: number;
  readonly toVersion: number;
  migrate(previous: TFrom): TTo;
}

/**
 * Storage adapter boundary (e.g., LocalStorageRepository in Phase 3,
 * InMemoryDemoRepository for Judge Demo Mode).
 */
export interface SaveRepository<TSnapshot> {
  load(): PersistenceResult<SaveEnvelope<TSnapshot>>;
  save(envelope: SaveEnvelope<TSnapshot>): PersistenceResult<void>;
  clear(): PersistenceResult<void>;
}
