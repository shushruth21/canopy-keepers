import { useRef } from 'react';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export interface DemoModeConfirmModalProps {
  readonly isOpen: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * Deliberate confirmation dialog before entering isolated 2× Judge Demo Mode.
 */
export function DemoModeConfirmModal({
  isOpen,
  onConfirm,
  onCancel,
}: DemoModeConfirmModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  useDialogAccessibility(isOpen, dialogRef, confirmButtonRef, onCancel);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      data-testid="demo-confirm-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onCancel();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-narrow"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-confirm-title"
        aria-describedby="demo-confirm-details"
        data-testid="demo-confirm-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">FLL Presentation Sandbox</span>
            <h2 id="demo-confirm-title" className="modal-title">
              Enter Judge Demo Mode?
            </h2>
          </div>
        </div>

        <ul id="demo-confirm-details" className="demo-info-list">
          <li>
            <strong>Completely isolated:</strong> Runs in temporary in-memory storage and{' '}
            <strong>never overwrites or clears</strong> your normal saved forest.
          </li>
          <li>
            <strong>Fresh MVP starting state:</strong> Starts with 150 Treelings, 1
            Serviceberry seed, 1 Paper Birch seed, 0 planted trees, and 2 litter piles.
          </li>
          <li>
            <strong>2× Growth Speed:</strong> Trees grow twice as fast so judges can watch
            full restoration live in minutes.
          </li>
          <li>
            <strong>Safe exit &amp; reload:</strong> Pressing <em>Exit Demo Mode</em> (or
            reloading the browser) cleanly returns to your untouched normal save.
          </li>
        </ul>

        <div className="victory-actions">
          <button
            ref={confirmButtonRef}
            type="button"
            className="btn btn-primary"
            onClick={onConfirm}
            data-testid="confirm-enter-demo-btn"
          >
            Start Judge Demo Mode (2×)
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onCancel}
            data-testid="cancel-enter-demo-btn"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
