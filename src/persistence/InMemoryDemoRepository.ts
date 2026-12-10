import type { MvpContentBundle } from '../content/schemas/mvpContentValidator';
import type { MvpGameState } from '../simulation';
import type {
  PersistenceResult,
  SaveEnvelope,
  SaveRepository,
} from './interfaces/SaveRepository';
import { validateSaveEnvelope } from './schemas/savePayloadSchema';

/**
 * Strictly isolated in-memory repository for Judge Demo Mode.
 *
 * Guarantees:
 * - Zero localStorage or sessionStorage reads/writes.
 * - Never touches, overwrites, or clears the normal player save.
 * - Enforces the exact same Zod save envelope validation as LocalStorageSaveRepository.
 * - Reloading the browser cleanly drops demo state and restores the normal player save.
 */
export class InMemoryDemoRepository implements SaveRepository<MvpGameState> {
  private readonly content: MvpContentBundle;
  private serializedEnvelope: string | null = null;

  public constructor(content: MvpContentBundle) {
    this.content = content;
  }

  public load(): PersistenceResult<SaveEnvelope<MvpGameState>> {
    if (this.serializedEnvelope === null) {
      return {
        ok: false,
        error: 'NOT_FOUND',
        message: 'No active Judge Demo Mode snapshot in memory.',
      };
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(this.serializedEnvelope);
    } catch {
      return {
        ok: false,
        error: 'CORRUPTED_DATA',
        message: 'Demo snapshot JSON could not be parsed.',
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

    return { ok: true, value: validation.envelope };
  }

  public save(envelope: SaveEnvelope<MvpGameState>): PersistenceResult<void> {
    const validation = validateSaveEnvelope(envelope, this.content);
    if (!validation.ok) {
      return {
        ok: false,
        error: 'WRITE_FAILED',
        message: `Refused to store invalid demo envelope: ${validation.errors.join('; ')}`,
      };
    }

    this.serializedEnvelope = JSON.stringify(validation.envelope);
    return { ok: true, value: undefined };
  }

  public clear(): PersistenceResult<void> {
    this.serializedEnvelope = null;
    return { ok: true, value: undefined };
  }
}
