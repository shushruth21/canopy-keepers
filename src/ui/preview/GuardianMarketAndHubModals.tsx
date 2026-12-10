import { useRef, useState } from 'react';
import {
  CONSERVATION_MISSIONS,
  MINIGAME_PREVIEW_CARDS,
  PREVIEW_ANIMALS,
  PREVIEW_BUNDLES,
  PREVIEW_SEEDS,
  PREVIEW_SEEDS_BY_ID,
  TREE_GROUP_LABELS,
  WOODLAND_ZONES_BY_ID,
  WORLD_MAP_BIOMES,
} from '../../preview/guardianPreviewData';
import {
  derivePreviewMetrics,
  useGuardianPreviewStore,
} from '../../preview/guardianPreviewStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

/**
 * Transparent Nursery & Conservation Marketplace.
 * Normal trees bought with Treelings; Conservation/Special trees bought directly at visible prices
 * or earned from Conservation Missions. Zero random seeds, zero loot boxes.
 */
export function GuardianMarketModal({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [tab, setTab] = useState<'seeds' | 'bundles'>('seeds');

  const treelings = useGuardianPreviewStore((s) => s.treelings);
  const seedInventory = useGuardianPreviewStore((s) => s.seedInventory);
  const statusToast = useGuardianPreviewStore((s) => s.statusToast);
  const buyPreviewSeed = useGuardianPreviewStore((s) => s.buyPreviewSeed);
  const buyPreviewBundle = useGuardianPreviewStore((s) => s.buyPreviewBundle);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-market-title"
        data-testid="gp-market-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Woodland Nursery • 100% Transparent Prices
            </span>
            <h2 id="gp-market-title" className="modal-title">
              Forest Marketplace
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            data-testid="gp-market-close-btn"
          >
            Close (Esc)
          </button>
        </div>

        <div className="modal-summary-strip">
          <div>
            <strong>Balance:</strong>{' '}
            <span className="tabular-nums" data-testid="gp-market-treelings">
              {treelings} Treelings
            </span>
          </div>
          <span className="gp-fairness-pill">
            ✓ Zero Loot Boxes • Shovel Is Always Free
          </span>
        </div>

        <div className="gp-tab-bar" role="tablist" aria-label="Marketplace sections">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'seeds'}
            className={`btn gp-choice-chip ${tab === 'seeds' ? 'gp-choice-chip-active' : ''}`}
            onClick={() => setTab('seeds')}
            data-testid="gp-market-tab-seeds"
          >
            Native &amp; Special Seeds (8)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'bundles'}
            className={`btn gp-choice-chip ${tab === 'bundles' ? 'gp-choice-chip-active' : ''}`}
            onClick={() => setTab('bundles')}
            data-testid="gp-market-tab-bundles"
          >
            Transparent Seed Packs (3)
          </button>
        </div>

        <p className="status-banner" role="status" aria-live="polite">
          {statusToast}
        </p>

        {tab === 'seeds' && (
          <div className="market-grid">
            {PREVIEW_SEEDS.map((seed) => {
              const owned = seedInventory[seed.id] ?? 0;
              const canAfford = treelings >= seed.costTreelings;
              return (
                <article
                  key={seed.id}
                  className={`market-card ${
                    seed.category === 'special' ? 'market-card-bundle' : ''
                  }`}
                  data-testid={`gp-market-seed-${seed.id}`}
                >
                  <div className="market-card-head">
                    <h3 className="market-card-title">{seed.name}</h3>
                    <span className="price-badge tabular-nums">
                      {seed.costTreelings}T
                    </span>
                  </div>
                  <span className="gp-role-tag">
                    {seed.category === 'special' ? '★ ' : ''}
                    {TREE_GROUP_LABELS[seed.guideGroup].title} • {seed.role}
                  </span>
                  <p className="market-card-desc">{seed.description}</p>
                  <p className="gp-unlock-note">{seed.unlockNote}</p>
                  <p className="market-owned-line tabular-nums">
                    In Seed Pack: <strong>×{owned}</strong>
                  </p>
                  <div className="market-card-footer">
                    <button
                      type="button"
                      className={`btn ${
                        canAfford ? 'btn-primary' : 'btn-ghost btn-unaffordable'
                      }`}
                      onClick={() => buyPreviewSeed(seed.id)}
                      data-testid={`gp-buy-seed-${seed.id}`}
                    >
                      {canAfford
                        ? `Buy ${seed.name} (${seed.costTreelings}T)`
                        : `Need ${seed.costTreelings - treelings} more Treelings`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'bundles' && (
          <div className="market-grid">
            {PREVIEW_BUNDLES.map((bundle) => {
              const canAfford = treelings >= bundle.costTreelings;
              return (
                <article
                  key={bundle.id}
                  className="market-card market-card-bundle"
                  data-testid={`gp-market-bundle-${bundle.id}`}
                >
                  <div className="market-card-head">
                    <h3 className="market-card-title">{bundle.name}</h3>
                    <span className="price-badge tabular-nums">
                      {bundle.costTreelings}T
                    </span>
                  </div>
                  <span className="gp-role-tag">{bundle.savingsText}</span>
                  <p className="market-card-desc">{bundle.description}</p>
                  <div className="bundle-contents">
                    <span className="bundle-contents-label">Guaranteed Contents:</span>
                    <ul className="bundle-contents-list">
                      {bundle.contents.map((entry) => (
                        <li key={entry.speciesId}>
                          <strong>{entry.quantity}×</strong>{' '}
                          {PREVIEW_SEEDS_BY_ID[entry.speciesId].name}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="market-card-footer">
                    <button
                      type="button"
                      className={`btn ${
                        canAfford ? 'btn-primary' : 'btn-ghost btn-unaffordable'
                      }`}
                      onClick={() => buyPreviewBundle(bundle.id)}
                      data-testid={`gp-buy-bundle-${bundle.id}`}
                    >
                      {canAfford
                        ? `Buy Pack (${bundle.costTreelings}T)`
                        : `Need ${bundle.costTreelings - treelings} more Treelings`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Conservation Missions, Open Recovery Cases & Mini-Games Hub Entry Modal.
 */
export function GuardianMissionsModal({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const state = useGuardianPreviewStore();
  const metrics = derivePreviewMetrics(state);
  const openCases = state.stolenCases.filter((c) => c.status === 'open');

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  const plantedGroups = new Set(
    state.plantedTrees.map((t) => PREVIEW_SEEDS_BY_ID[t.speciesId].guideGroup),
  );

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-missions-title"
        data-testid="gp-missions-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Ranger Dispatch • Missions, Alerts &amp; Mini-Games
            </span>
            <h2 id="gp-missions-title" className="modal-title">
              Conservation Missions &amp; Recovery
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            data-testid="gp-missions-close-btn"
          >
            Close (Esc)
          </button>
        </div>

        {/* Open Recoverable Stolen Animal / Tree Cases */}
        {openCases.length > 0 && (
          <section className="gp-fg-group" data-testid="gp-open-recovery-cases">
            <div className="gp-fg-group-head">
              <h3>⚠ Open Recovery Cases ({openCases.length})</h3>
              <p>
                Zero progress is permanently lost! Score 3/5 on the Recovery Challenge to
                bring each protected friend or tree back home.
              </p>
            </div>
            <div className="market-grid">
              {openCases.map((c) => (
                <article key={c.id} className="market-card market-card-bundle">
                  <div className="market-card-head">
                    <h4 className="market-card-title">{c.assetName}</h4>
                    <span className="meta-pill">
                      {c.assetKind === 'animal'
                        ? 'Stolen Animal Case'
                        : 'Stolen Tree Case'}
                    </span>
                  </div>
                  <p className="market-card-desc">
                    Zone: <strong>{WOODLAND_ZONES_BY_ID[c.zoneId].name}</strong>
                  </p>
                  <div className="market-card-footer">
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => state.openRecoveryCase(c.id)}
                      data-testid={`gp-open-case-${c.id}`}
                    >
                      Start 5-Question Recovery
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Conservation Missions that transparently award Treelings + Special Tree seeds */}
        <section className="gp-fg-group">
          <div className="gp-fg-group-head">
            <h3>Conservation Missions (Earn Special Tree Seeds!)</h3>
            <p>
              Complete stewardship milestones to earn Treelings and Conservation/Special
              seeds transparently.
            </p>
          </div>
          <div className="market-grid">
            {CONSERVATION_MISSIONS.map((mission) => {
              const claimed = state.claimedMissionIds.includes(mission.id);
              const ready =
                (mission.id === 'mission_clear_5' && state.clearedPlotIds.length >= 5) ||
                (mission.id === 'mission_plant_3_groups' &&
                  plantedGroups.has('pioneer') &&
                  plantedGroups.has('canopy') &&
                  plantedGroups.has('wildlife_shelter')) ||
                (mission.id === 'mission_reach_15_normal' &&
                  metrics.matureNormalCount >= 15) ||
                (mission.id === 'mission_protect_sanctuary' &&
                  state.rescuedLog.some((r) => r.outcome === 'defended'));

              const rewardSeedName = mission.rewardSpecialSeed
                ? PREVIEW_SEEDS_BY_ID[mission.rewardSpecialSeed].name
                : null;

              return (
                <article
                  key={mission.id}
                  className={`market-card ${ready && !claimed ? 'market-card-bundle' : ''}`}
                >
                  <div className="market-card-head">
                    <h4 className="market-card-title">{mission.title}</h4>
                    <span className="price-badge">+{mission.rewardTreelings}T</span>
                  </div>
                  <p className="market-card-desc">{mission.description}</p>
                  {rewardSeedName && (
                    <p className="gp-unlock-note">
                      Bonus Seed Reward: <strong>1× {rewardSeedName} (Special)</strong>
                    </p>
                  )}
                  <div className="market-card-footer">
                    <button
                      type="button"
                      disabled={claimed || !ready}
                      className={`btn ${
                        claimed
                          ? 'btn-ghost'
                          : ready
                            ? 'btn-primary'
                            : 'btn-ghost btn-unaffordable'
                      }`}
                      onClick={() => state.claimMission(mission.id)}
                      data-testid={`gp-claim-${mission.id}`}
                    >
                      {claimed
                        ? '✓ Completed & Claimed'
                        : ready
                          ? 'Claim Mission Reward'
                          : 'In Progress'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <div className="victory-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => state.openModal('minigames')}
            data-testid="gp-open-minigames-btn"
          >
            🎮 Open Nature Mini-Games Hub (4 Preview Cards)
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Interactive Mini-Game Hub Preview Modal.
 */
export function GuardianMiniGamesModal({
  isOpen,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [selectedCardId, setSelectedCardId] = useState<string>('canopy_climb');

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  const selectedCard =
    MINIGAME_PREVIEW_CARDS.find((c) => c.id === selectedCardId) ??
    MINIGAME_PREVIEW_CARDS[0];

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-minigames-title"
        data-testid="gp-minigames-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Nature Academy • Offline Mini-Games</span>
            <h2 id="gp-minigames-title" className="modal-title">
              Nature Academy Mini-Games
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            data-testid="gp-minigames-close-btn"
          >
            Close (Esc)
          </button>
        </div>

        <div className="gp-minigame-grid">
          {MINIGAME_PREVIEW_CARDS.map((card) => {
            const isSelected = card.id === selectedCardId;
            return (
              <button
                key={card.id}
                type="button"
                className={`gp-minigame-card ${isSelected ? 'gp-minigame-card-active' : ''}`}
                style={{ borderTopColor: card.accentColor }}
                aria-pressed={isSelected}
                data-testid={`gp-minigame-card-${card.id}`}
                onClick={() => setSelectedCardId(card.id)}
              >
                <span className="meta-pill">{card.badge}</span>
                <strong className="gp-minigame-title">{card.title}</strong>
                <span className="gp-minigame-tagline">{card.tagline}</span>
                <span className="gp-unlock-note">{card.rewardNote}</span>
              </button>
            );
          })}
        </div>

        {selectedCard && (
          <div className="wildlife-info-box" data-testid="gp-minigame-detail">
            <strong>
              {selectedCard.title} ({selectedCard.badge})
            </strong>
            <p className="wildlife-fact">{selectedCard.howItWorks}</p>
            <p className="explanation-source">
              All four mini-games run 100% offline with curated deterministic validation.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Single Animal Tap Inspection Fact Modal.
 */
export function GuardianAnimalFactModal({
  isOpen,
  inspectedAnimalId,
  onClose,
}: {
  readonly isOpen: boolean;
  readonly inspectedAnimalId: string | null;
  readonly onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen || !inspectedAnimalId) return null;

  const animal = PREVIEW_ANIMALS.find((a) => a.id === inspectedAnimalId);
  if (!animal) return null;

  const zone = WOODLAND_ZONES_BY_ID[animal.zoneId];

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-animal-fact-title"
        data-testid="gp-animal-fact-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Wildlife Sighting • {zone.name}</span>
            <h2 id="gp-animal-fact-title" className="modal-title">
              {animal.name}
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close (Esc)
          </button>
        </div>

        <div className="wildlife-info-box" data-testid="gp-animal-fact-card">
          <div className="conservation-badges">
            <span className="iucn-badge iucn-vu">{animal.conservationBadge}</span>
            <span className="role-badge">
              <em>{animal.scientificName}</em> • {animal.role}
            </span>
          </div>
          <p className="wildlife-fact">
            <strong>Habitat Fact:</strong> {animal.habitatFact}
          </p>
          <p className="wildlife-detail">
            <strong>Why it trusts Whispering Woods:</strong> {animal.trustReason}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Sanctuary Restored Victory & Future Biomes Modal.
 */
export function GuardianVictoryModal({
  isOpen,
  onClose,
  onResetPreview,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onResetPreview: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const state = useGuardianPreviewStore();
  const metrics = derivePreviewMetrics(state);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop gp-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card modal-card-wide gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-victory-title"
        data-testid="gp-victory-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Sanctuary Milestone Achieved</span>
            <h2 id="gp-victory-title" className="modal-title">
              Whispering Woods Restored!
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Close (Esc)
          </button>
        </div>

        <div className="victory-takeaway">
          <strong>
            Ranger {state.avatar.name || 'Rowan'} built a thriving six-zone woodland
            sanctuary!
          </strong>{' '}
          {metrics.matureNormalCount} mature native trees and {metrics.matureSpecialCount}{' '}
          Conservation/Special trees now shelter Eastern Box Turtles, Red Wolves,
          pollinators, and songbirds across Whispering Woods.
        </div>

        <div className="gp-biome-grid">
          {WORLD_MAP_BIOMES.map((biome) => (
            <article
              key={biome.id}
              className="gp-biome-card"
              style={{ background: biome.gradientCss }}
            >
              <div className="gp-biome-top">
                <span className="gp-biome-status">
                  {biome.status === 'active' ? '✓ Active Sanctuary' : '🔒 Future Biome'}
                </span>
              </div>
              <h3 className="gp-biome-name">{biome.name}</h3>
              <span className="gp-biome-sub">{biome.subtitle}</span>
              <p className="gp-biome-fact">{biome.teaserFact}</p>
            </article>
          ))}
        </div>

        <div className="victory-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={onClose}
            data-testid="gp-victory-explore-btn"
          >
            Continue Exploring Woodland
          </button>
          <button type="button" className="btn btn-ghost" onClick={onResetPreview}>
            Reset Preview Only
          </button>
        </div>
      </div>
    </div>
  );
}
