import type { MvpContentBundle } from '../content/schemas/mvpContentValidator';
import type { MvpGameState } from '../simulation';
import type {
  PersistenceResult,
  SaveEnvelope,
  SaveRepository,
} from './interfaces/SaveRepository';
import { validateSaveEnvelope } from './schemas/savePayloadSchema';

/**
 * Minimal Storage adapter contract enabling deterministic unit tests
 * without coupling to window.localStorage.
 */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEFAULT_LOCAL_SAVE_KEY = 'canopy_keepers_save_v1';

function resolveBrowserLocalStorage(): StorageLike | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage;
    }
    return null;
  } catch {
    return null;
  }
}

export interface LocalStorageSaveRepositoryOptions {
  readonly content: MvpContentBundle;
  readonly storageKey?: string;
  readonly storage?: StorageLike | null;
}

/**
 * Versioned local-first SaveRepository for normal play.
 * Validates all loaded and written payloads via Zod and fails safely on
 * missing, corrupted, incompatible, or unavailable storage.
 */
export class LocalStorageSaveRepository implements SaveRepository<MvpGameState> {
  private readonly content: MvpContentBundle;
  private readonly storageKey: string;
  private readonly storage: StorageLike | null;

  public constructor(options: LocalStorageSaveRepositoryOptions) {
    this.content = options.content;
    this.storageKey = options.storageKey ?? DEFAULT_LOCAL_SAVE_KEY;
    this.storage =
      options.storage === undefined ? resolveBrowserLocalStorage() : options.storage;
  }

  public load(): PersistenceResult<SaveEnvelope<MvpGameState>> {
    if (!this.storage) {
      return {
        ok: false,
        error: 'STORAGE_UNAVAILABLE',
        message: 'Browser localStorage is not available.',
      };
    }

    let raw: string | null;
    try {
      raw = this.storage.getItem(this.storageKey);
    } catch {
      return {
        ok: false,
        error: 'STORAGE_UNAVAILABLE',
        message: 'Failed to read from localStorage.',
      };
    }

    if (raw === null) {
      return {
        ok: false,
        error: 'NOT_FOUND',
        message: 'No existing save data found.',
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      return {
        ok: false,
        error: 'CORRUPTED_DATA',
        message: 'Saved JSON data is malformed and could not be parsed.',
      };
    }

    const validation = validateSaveEnvelope(parsedJson, this.content);
    if (!validation.ok) {
      return {
        ok: false,
        error: validation.error,
        message: validation.errors.join('; '),
      };
    }

    return {
      ok: true,
      value: validation.envelope,
    };
  }

  public save(envelope: SaveEnvelope<MvpGameState>): PersistenceResult<void> {
    if (!this.storage) {
      return {
        ok: false,
        error: 'STORAGE_UNAVAILABLE',
        message: 'Browser localStorage is not available.',
      };
    }

    const validation = validateSaveEnvelope(envelope, this.content);
    if (!validation.ok) {
      return {
        ok: false,
        error: 'WRITE_FAILED',
        message: `Refused to persist invalid save envelope: ${validation.errors.join('; ')}`,
      };
    }

    try {
      this.storage.setItem(this.storageKey, JSON.stringify(validation.envelope));
      return { ok: true, value: undefined };
    } catch {
      return {
        ok: false,
        error: 'WRITE_FAILED',
        message: 'Failed to write save data to localStorage (quota or permission error).',
      };
    }
  }

  public clear(): PersistenceResult<void> {
    if (!this.storage) {
      return {
        ok: false,
        error: 'STORAGE_UNAVAILABLE',
        message: 'Browser localStorage is not available.',
      };
    }

    try {
      this.storage.removeItem(this.storageKey);
      return { ok: true, value: undefined };
    } catch {
      return {
        ok: false,
        error: 'WRITE_FAILED',
        message: 'Failed to clear save data from localStorage.',
      };
    }
  }
}
