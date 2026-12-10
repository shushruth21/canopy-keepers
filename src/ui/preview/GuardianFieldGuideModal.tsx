import { useRef } from 'react';
import {
  DISCOVERY_COLLECTIBLES,
  GUARDIAN_BACKPACKS,
  GUARDIAN_HATS,
  GUARDIAN_OUTFITS,
  PREVIEW_ANIMALS,
  PREVIEW_SEEDS,
  TREE_GROUP_LABELS,
  WILDLIFE_CATEGORY_LABELS,
  WOODLAND_ZONES,
  WOODLAND_ZONES_BY_ID,
  type FieldGuideTreeGroup,
  type WildlifeGuideCategory,
} from '../../preview/guardianPreviewData';
import {
  derivePreviewMetrics,
  useGuardianPreviewStore,
} from '../../preview/guardianPreviewStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

const TREE_GROUPS: readonly FieldGuideTreeGroup[] = [
  'pioneer',
  'canopy',
  'wildlife_shelter',
  'conservation_special',
];

const WILDLIFE_GROUPS: readonly WildlifeGuideCategory[] = [
  'visitors',
  'residents',
  'protected',
];

/**
 * Visual Forest Field Guide with three kid-friendly tabs:
 * - Trees (Pioneer, Canopy, Wildlife Food & Shelter, Conservation/Special)
 * - Wildlife (Visitors, Residents, Protected Species)
 * - Discoveries (Habitat badges, rescued assets, collectibles, Guardian cosmetics)
 */
export function GuardianFieldGuideModal({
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
  const activeAnimalSet = new Set(metrics.activeAnimals);
  const unlockedCollectibleSet = new Set(metrics.unlockedCollectibleIds);

  useDialogAccessibility(isOpen, dialogRef, closeRef, onClose);
  if (!isOpen) return null;

  const outfitSpec = GUARDIAN_OUTFITS.find((o) => o.id === state.avatar.outfit);
  const hatSpec = GUARDIAN_HATS.find((h) => h.id === state.avatar.hat);
  const packSpec = GUARDIAN_BACKPACKS.find((p) => p.id === state.avatar.backpack);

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
        aria-labelledby="gp-field-guide-title"
        data-testid="gp-field-guide-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Whispering Woods • Conservation Handbook</span>
            <h2 id="gp-field-guide-title" className="modal-title">
              Forest Field Guide
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            data-testid="gp-field-guide-close-btn"
          >
            Close (Esc)
          </button>
        </div>

        <div className="gp-tab-bar" role="tablist" aria-label="Forest Field Guide tabs">
          <button
            type="button"
            role="tab"
            aria-selected={state.fieldGuideTab === 'trees'}
            className={`btn gp-choice-chip ${
              state.fieldGuideTab === 'trees' ? 'gp-choice-chip-active' : ''
            }`}
            onClick={() => state.setFieldGuideTab('trees')}
            data-testid="gp-fg-tab-trees"
          >
            🌳 Trees (8 Species)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.fieldGuideTab === 'wildlife'}
            className={`btn gp-choice-chip ${
              state.fieldGuideTab === 'wildlife' ? 'gp-choice-chip-active' : ''
            }`}
            onClick={() => state.setFieldGuideTab('wildlife')}
            data-testid="gp-fg-tab-wildlife"
          >
            🐢 Wildlife ({metrics.activeAnimals.length}/{PREVIEW_ANIMALS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.fieldGuideTab === 'discoveries'}
            className={`btn gp-choice-chip ${
              state.fieldGuideTab === 'discoveries' ? 'gp-choice-chip-active' : ''
            }`}
            onClick={() => state.setFieldGuideTab('discoveries')}
            data-testid="gp-fg-tab-discoveries"
          >
            🏅 Discoveries
          </button>
        </div>

        {state.fieldGuideTab === 'trees' && (
          <div className="gp-fg-sections" data-testid="gp-fg-trees-panel">
            {TREE_GROUPS.map((group) => {
              const info = TREE_GROUP_LABELS[group];
              const trees = PREVIEW_SEEDS.filter((s) => s.guideGroup === group);
              return (
                <section
                  key={group}
                  className="gp-fg-group"
                  data-testid={`gp-fg-group-${group}`}
                >
                  <div className="gp-fg-group-head">
                    <h3>{info.title}</h3>
                    <p>{info.subtitle}</p>
                  </div>
                  <div className="market-grid">
                    {trees.map((seed) => {
                      const owned = state.seedInventory[seed.id] ?? 0;
                      const plantedCount = state.plantedTrees.filter(
                        (t) => t.speciesId === seed.id,
                      ).length;
                      return (
                        <article
                          key={seed.id}
                          className={`market-card ${
                            seed.category === 'special' ? 'market-card-bundle' : ''
                          }`}
                          data-testid={`gp-fg-tree-${seed.id}`}
                        >
                          <div className="market-card-head">
                            <h4 className="market-card-title">
                              <span
                                className="gp-swatch"
                                style={{ backgroundColor: seed.cssSwatch }}
                                aria-hidden="true"
                              />{' '}
                              {seed.name}
                            </h4>
                            <span className="price-badge tabular-nums">
                              {seed.costTreelings}T
                            </span>
                          </div>
                          <span className="gp-role-tag">
                            <em>{seed.scientificName}</em> • {seed.role}
                          </span>
                          <p className="market-card-desc">{seed.description}</p>
                          <p className="gp-unlock-note">{seed.unlockNote}</p>
                          <p className="market-owned-line tabular-nums">
                            In Pack: <strong>×{owned}</strong> • Planted:{' '}
                            <strong>{plantedCount}</strong>
                          </p>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {state.fieldGuideTab === 'wildlife' && (
          <div className="gp-fg-sections" data-testid="gp-fg-wildlife-panel">
            <div className="modal-summary-strip tabular-nums">
              <span>
                <strong>Visitors &amp; Residents (15 Mature Normal):</strong>{' '}
                {metrics.matureNormalCount}/15{' '}
                {metrics.hasWildlifeTrust ? '✓ Active' : '• Growing'}
              </span>
              <span>
                <strong>Protected Species (10 Mature Special + Habitat):</strong>{' '}
                {metrics.matureSpecialCount}/10{' '}
                {metrics.hasProtectedSpecies ? '✓ Active' : '• Growing'}
              </span>
            </div>

            {WILDLIFE_GROUPS.map((cat) => {
              const meta = WILDLIFE_CATEGORY_LABELS[cat];
              const animals = PREVIEW_ANIMALS.filter((a) => a.guideCategory === cat);
              return (
                <section
                  key={cat}
                  className="gp-fg-group"
                  data-testid={`gp-fg-wildlife-${cat}`}
                >
                  <div className="gp-fg-group-head">
                    <h3>{meta.title}</h3>
                    <p>{meta.unlockNote}</p>
                  </div>
                  <div className="market-grid">
                    {animals.map((animal) => {
                      const present = activeAnimalSet.has(animal.id);
                      const zone = WOODLAND_ZONES_BY_ID[animal.zoneId];
                      return (
                        <article
                          key={animal.id}
                          className={`market-card ${present ? 'market-card-bundle' : ''}`}
                        >
                          <div className="market-card-head">
                            <h4 className="market-card-title">{animal.name}</h4>
                            <span className="meta-pill">
                              {present ? '✓ In Woodland' : 'Awaiting Habitat'}
                            </span>
                          </div>
                          <span className="gp-role-tag">
                            <em>{animal.scientificName}</em> • {animal.conservationBadge}
                          </span>
                          <p className="market-card-desc">{animal.habitatFact}</p>
                          <p className="gp-unlock-note">
                            Home Zone: <strong>{zone.name}</strong> • {animal.trustReason}
                          </p>
                          <div className="market-card-footer">
                            <button
                              type="button"
                              className="btn btn-ghost"
                              onClick={() => {
                                state.closeModal();
                                state.issueCameraCommand(
                                  'pan_to_point',
                                  animal.homeWorldX,
                                  animal.homeWorldY,
                                );
                              }}
                            >
                              View {zone.name}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {state.fieldGuideTab === 'discoveries' && (
          <div className="gp-fg-sections" data-testid="gp-fg-discoveries-panel">
            {/* 1. Habitat Badges across all 6 Zones */}
            <section className="gp-fg-group">
              <div className="gp-fg-group-head">
                <h3>Zone Habitat Badges</h3>
                <p>Plant 4 trees or grow 2 mature trees in any zone to earn its badge.</p>
              </div>
              <div className="market-grid">
                {WOODLAND_ZONES.map((zone, idx) => {
                  const summary = metrics.zoneSummaries[idx];
                  const earned = summary?.badgeEarned ?? false;
                  return (
                    <article
                      key={zone.id}
                      className={`market-card ${earned ? 'market-card-bundle' : ''}`}
                    >
                      <div className="market-card-head">
                        <h4 className="market-card-title">{zone.badgeTitle}</h4>
                        <span className="meta-pill">
                          {earned ? '★ Earned' : `${summary?.plantedCount ?? 0}/4 Trees`}
                        </span>
                      </div>
                      <span className="gp-role-tag">{zone.name}</span>
                      <p className="market-card-desc">{zone.subtitle}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 2. Rescued & Protected Assets */}
            <section className="gp-fg-group">
              <div className="gp-fg-group-head">
                <h3>Rescued &amp; Protected Assets</h3>
                <p>Every defended or recovered woodland friend and heritage tree.</p>
              </div>
              {state.rescuedLog.length === 0 ? (
                <p className="gp-story-intro">
                  No Ranger Alerts resolved yet. Once you grow Special trees, protect
                  Whispering Woods during Ranger Alerts to build your Rescue Log!
                </p>
              ) : (
                <ul className="checklist-list">
                  {state.rescuedLog.map((rec) => (
                    <li key={rec.id} className="checklist-item check-met">
                      <span className="check-icon" aria-hidden="true">
                        ✓
                      </span>
                      <div>
                        <strong>
                          {rec.assetName} (
                          {rec.outcome === 'defended' ? 'Protected' : 'Recovered'})
                        </strong>
                        <p className="check-reason">
                          Safe in {WOODLAND_ZONES_BY_ID[rec.zoneId].name}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* 3. Woodland Collectibles */}
            <section className="gp-fg-group">
              <div className="gp-fg-group-head">
                <h3>Woodland Collectibles</h3>
                <p>Found naturally as you plant trees across all six zones.</p>
              </div>
              <div className="market-grid">
                {DISCOVERY_COLLECTIBLES.map((item) => {
                  const found = unlockedCollectibleSet.has(item.id);
                  const zone = WOODLAND_ZONES_BY_ID[item.zoneId];
                  return (
                    <article
                      key={item.id}
                      className={`market-card ${found ? 'market-card-bundle' : ''}`}
                    >
                      <div className="market-card-head">
                        <h4 className="market-card-title">
                          {item.icon} {item.name}
                        </h4>
                        <span className="meta-pill">
                          {found ? '✓ Found' : `Plant 2 in ${zone.name}`}
                        </span>
                      </div>
                      <p className="market-card-desc">{item.fact}</p>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* 4. Guardian Cosmetics */}
            <section className="gp-fg-group">
              <div className="gp-fg-group-head">
                <h3>Guardian Ranger Cosmetics</h3>
                <p>
                  Your equipped conservation gear—inclusive and free to customize anytime.
                </p>
              </div>
              <div className="modal-summary-strip">
                <span>
                  <strong>Outfit:</strong> {outfitSpec?.label} • <strong>Hat:</strong>{' '}
                  {hatSpec?.label} • <strong>Pack:</strong> {packSpec?.label}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => state.openModal('avatar_intro')}
                >
                  Customize Guardian
                </button>
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
