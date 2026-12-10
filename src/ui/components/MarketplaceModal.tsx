import { useRef } from 'react';
import type { MvpMarketplaceCatalog } from '../../content/schemas/marketplaceSchema';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import { useGameStore } from '../../store/gameStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export interface MarketplaceModalProps {
  readonly isOpen: boolean;
  readonly content: MvpContentBundle;
  readonly marketplace: MvpMarketplaceCatalog;
  readonly onClose: () => void;
}

/**
 * Compact accessible React Marketplace modal (Phase 3C.1 / ADR-11).
 * Displays strictly the 3 native MVP seeds + 1 guaranteed Woodland Diversity Bundle (75T).
 * Never touches localStorage directly; delegates atomic purchases to Zustand + pure simulation.
 */
export function MarketplaceModal({
  isOpen,
  content,
  marketplace,
  onClose,
}: MarketplaceModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const treelings = useGameStore((state) => state.gameState.treelings);
  const seedInventory = useGameStore((state) => state.gameState.seedInventory);
  const lastStatusMessage = useGameStore((state) => state.lastStatusMessage);
  const buyMarketplaceItem = useGameStore((state) => state.buyMarketplaceItem);

  useDialogAccessibility(isOpen, dialogRef, closeButtonRef, onClose);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      data-testid="marketplace-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="marketplace-title"
        aria-describedby="marketplace-summary-strip"
        data-testid="marketplace-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Whispering Woods Seed Nursery</span>
            <h2 id="marketplace-title" className="modal-title">
              Seed Marketplace
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close Seed Marketplace"
            data-testid="close-marketplace-btn"
          >
            Close (Esc)
          </button>
        </div>

        <div id="marketplace-summary-strip" className="modal-summary-strip">
          <div className="summary-chip">
            <span>Your Balance:</span>{' '}
            <strong className="tabular-nums" data-testid="marketplace-balance">
              {treelings} Treelings
            </strong>
          </div>
          <div className="summary-inventory" aria-label="Owned seeds">
            {content.trees.map((species) => (
              <span
                key={species.speciesId}
                className="inventory-chip tabular-nums"
                data-testid={`marketplace-owned-${species.speciesId}`}
              >
                {species.commonName}: ×{seedInventory[species.speciesId] ?? 0}
              </span>
            ))}
          </div>
        </div>

        <p
          className="status-banner"
          role="status"
          aria-live="polite"
          data-testid="marketplace-status"
        >
          {lastStatusMessage}
        </p>

        <div className="market-grid">
          {marketplace.items.map((item) => {
            const canAfford = treelings >= item.costTreelings;
            const shortfall = Math.max(0, item.costTreelings - treelings);

            return (
              <article
                key={item.itemId}
                className={`market-card ${
                  item.kind === 'seed_bundle' ? 'market-card-bundle' : ''
                }`}
                data-testid={`market-card-${item.itemId}`}
              >
                <div className="market-card-head">
                  <h3 className="market-card-title">{item.name}</h3>
                  <span className="price-badge tabular-nums">
                    {item.costTreelings} Treelings
                  </span>
                </div>

                <p className="market-card-desc">{item.description}</p>

                {item.kind === 'seed_bundle' ? (
                  <div className="bundle-contents">
                    <span className="bundle-contents-label">
                      Guaranteed Contents (No Randomness):
                    </span>
                    <ul className="bundle-contents-list">
                      {item.guaranteedContents.map((entry) => {
                        const speciesName =
                          content.treesById[entry.speciesId]?.commonName ??
                          entry.speciesId;
                        return (
                          <li key={entry.speciesId}>
                            <strong>{entry.quantity}×</strong> {speciesName} Seed
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ) : (
                  <p className="market-owned-line tabular-nums">
                    Owned: <strong>{seedInventory[item.speciesId] ?? 0}</strong>
                  </p>
                )}

                <div className="market-card-footer">
                  <button
                    type="button"
                    className={`btn ${
                      canAfford ? 'btn-primary' : 'btn-ghost btn-unaffordable'
                    }`}
                    aria-disabled={!canAfford}
                    data-testid={`buy-btn-${item.itemId}`}
                    onClick={() => buyMarketplaceItem(item.itemId)}
                  >
                    {canAfford
                      ? `Buy for ${item.costTreelings} Treelings`
                      : `Need ${shortfall} more Treelings`}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
