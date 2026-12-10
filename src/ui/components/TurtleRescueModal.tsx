import { useEffect, useRef, useState } from 'react';
import type { AnimalSpeciesRecord } from '../../content/schemas/animalSpeciesSchema';
import type { MvpContentBundle } from '../../content/schemas/mvpContentValidator';
import type { AnimalEligibilityResult } from '../../simulation';
import { useGameStore } from '../../store/gameStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export interface TurtleRescueModalProps {
  readonly isOpen: boolean;
  readonly animal: AnimalSpeciesRecord;
  readonly content: MvpContentBundle;
  readonly eligibility: AnimalEligibilityResult;
  readonly onClose: () => void;
}

const ECOLOGICAL_TIER_LABELS: Record<AnimalSpeciesRecord['ecologicalTier'], string> = {
  indicator: 'Indicator Species',
  keystone: 'Keystone Species',
  flagship: 'Flagship Species',
};

/**
 * Accessible Eastern Box Turtle Rescue modal (Phase 3C.2).
 * - Displays scientific name, IUCN Vulnerable (VU) text badge, ecological role, and cited facts.
 * - Uses non-color-only habitat checklist derived purely from simulation (zero duplicated rules).
 * - Short deterministic rescue interaction: confirm checklist -> click Release Turtle (+75T once).
 */
export function TurtleRescueModal({
  isOpen,
  animal,
  content,
  eligibility,
  onClose,
}: TurtleRescueModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const [checklistConfirmed, setChecklistConfirmed] = useState(false);

  const rescuedAnimalIds = useGameStore((state) => state.gameState.rescuedAnimalIds);
  const lastStatusMessage = useGameStore((state) => state.lastStatusMessage);
  const rescueWildlife = useGameStore((state) => state.rescueWildlife);

  const isRescued = rescuedAnimalIds.includes(animal.animalId);

  useEffect(() => {
    if (!isOpen) {
      setChecklistConfirmed(false);
    }
  }, [isOpen]);

  useDialogAccessibility(isOpen, dialogRef, closeButtonRef, onClose);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      data-testid="rescue-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rescue-modal-title"
        aria-describedby="rescue-wildlife-info"
        data-testid="rescue-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">
              Wildlife Habitat &amp; Rescue •{' '}
              {ECOLOGICAL_TIER_LABELS[animal.ecologicalTier]}
            </span>
            <h2 id="rescue-modal-title" className="modal-title">
              {animal.commonName}{' '}
              <em className="scientific-name">({animal.scientificName})</em>
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Close Eastern Box Turtle Rescue dialog"
            data-testid="close-rescue-btn"
          >
            Close (Esc)
          </button>
        </div>

        <div className="conservation-badges">
          <span className="iucn-badge iucn-vu" data-testid="iucn-status-badge">
            IUCN Red List: Vulnerable ({animal.iucnStatus})
          </span>
          <span className="role-badge">
            Role: {ECOLOGICAL_TIER_LABELS[animal.ecologicalTier]}
          </span>
          {isRescued && (
            <span className="rescued-badge" data-testid="turtle-rescued-badge">
              ✓ Rescued &amp; Living in Whispering Woods
            </span>
          )}
        </div>

        <div id="rescue-wildlife-info" className="wildlife-info-box">
          <p className="wildlife-fact">
            <strong>Ecological Note:</strong> {animal.educationalFact}
          </p>
          <p className="wildlife-detail">
            <strong>Diet:</strong> {animal.diet}
          </p>
          <p className="wildlife-detail">
            <strong>Real-World Threats:</strong> {animal.threats}
          </p>
          <p className="explanation-source">
            Source: {animal.sourceRef} (Reviewed {animal.reviewedDate})
          </p>
        </div>

        <div className="habitat-checklist" aria-label="Habitat restoration prerequisites">
          <h3 className="checklist-heading">Deterministic Habitat Checklist</h3>
          <ul className="checklist-list">
            {eligibility.speciesChecks.map((check) => {
              const name =
                content.treesById[check.speciesId]?.commonName ?? check.speciesId;
              return (
                <li
                  key={`species_${check.speciesId}`}
                  className={`checklist-item ${check.met ? 'check-met' : 'check-needed'}`}
                >
                  <span className="check-icon" aria-hidden="true">
                    {check.met ? '✓' : '○'}
                  </span>
                  <div>
                    <strong>
                      {check.met ? 'Met' : 'Needed'}: Mature {name} ({check.current}/
                      {check.required})
                    </strong>
                    <p className="check-reason">
                      Provides woodland berries and low understory cover on the forest
                      floor.
                    </p>
                  </div>
                </li>
              );
            })}

            {eligibility.layerChecks.map((check, idx) => (
              <li
                key={`layer_${idx}`}
                className={`checklist-item ${check.met ? 'check-met' : 'check-needed'}`}
              >
                <span className="check-icon" aria-hidden="true">
                  {check.met ? '✓' : '○'}
                </span>
                <div>
                  <strong>
                    {check.met ? 'Met' : 'Needed'}: Mature Mid-Story or Canopy Trees (
                    {check.current}/{check.required})
                  </strong>
                  <p className="check-reason">
                    Taller branches filter hot sunlight and keep forest-floor leaf litter
                    cool and moist.
                  </p>
                </div>
              </li>
            ))}

            <li
              className={`checklist-item ${
                eligibility.litterClearedCheck.met ? 'check-met' : 'check-needed'
              }`}
            >
              <span className="check-icon" aria-hidden="true">
                {eligibility.litterClearedCheck.met ? '✓' : '○'}
              </span>
              <div>
                <strong>
                  {eligibility.litterClearedCheck.met ? 'Met' : 'Needed'}: Litter Piles
                  Cleared ({eligibility.litterClearedCheck.cleared}/
                  {eligibility.litterClearedCheck.total})
                </strong>
                <p className="check-reason">
                  Removes plastic entanglement and ingestion hazards along woodland
                  trails.
                </p>
              </div>
            </li>

            <li
              className={`checklist-item ${
                eligibility.ecosystemHealthCheck.met ? 'check-met' : 'check-needed'
              }`}
            >
              <span className="check-icon" aria-hidden="true">
                {eligibility.ecosystemHealthCheck.met ? '✓' : '○'}
              </span>
              <div>
                <strong>
                  {eligibility.ecosystemHealthCheck.met ? 'Met' : 'Needed'}: Ecosystem
                  Health ≥ {eligibility.ecosystemHealthCheck.required}% (Currently{' '}
                  {eligibility.ecosystemHealthCheck.current}%)
                </strong>
                <p className="check-reason">
                  Ensures balanced canopy, biodiversity, clean soil, and healthy trees.
                </p>
              </div>
            </li>

            {eligibility.habitatTagChecks.length > 0 && (
              <li
                className={`checklist-item ${
                  eligibility.habitatTagChecks.every((t) => t.met)
                    ? 'check-met'
                    : 'check-needed'
                }`}
              >
                <span className="check-icon" aria-hidden="true">
                  {eligibility.habitatTagChecks.every((t) => t.met) ? '✓' : '○'}
                </span>
                <div>
                  <strong>
                    {eligibility.habitatTagChecks.every((t) => t.met) ? 'Met' : 'Needed'}:
                    Active Mature Habitat Tags (
                    {eligibility.habitatTagChecks.map((t) => t.tag).join(', ')})
                  </strong>
                  <p className="check-reason">
                    Confirms mature native plants are actively supplying food and shelter.
                  </p>
                </div>
              </li>
            )}
          </ul>
        </div>

        <p
          className="status-banner"
          role="status"
          aria-live="polite"
          data-testid="rescue-status-message"
        >
          {lastStatusMessage}
        </p>

        {isRescued ? (
          <div className="rescue-success-box" data-testid="rescue-success-box">
            <p className="rescue-success-text">
              <strong>✓ Welcome home!</strong> The Eastern Box Turtle is now living safely
              among the restored understory of Whispering Woods.
            </p>
            <button type="button" className="btn btn-primary" onClick={onClose}>
              Return to Whispering Woods
            </button>
          </div>
        ) : eligibility.eligible ? (
          <div className="rescue-action-box">
            <label className="confirm-checkbox-label" htmlFor="confirm-habitat-checkbox">
              <input
                id="confirm-habitat-checkbox"
                type="checkbox"
                checked={checklistConfirmed}
                onChange={(event) => setChecklistConfirmed(event.target.checked)}
                data-testid="confirm-habitat-checkbox"
              />
              <span>
                I confirm Whispering Woods meets every habitat requirement for the{' '}
                {animal.commonName}.
              </span>
            </label>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!checklistConfirmed}
              data-testid="release-turtle-btn"
              onClick={() => rescueWildlife(animal.animalId)}
            >
              Release {animal.commonName} (+{animal.rescuePayout} Treelings)
            </button>
          </div>
        ) : (
          <p className="rescue-locked-note" data-testid="rescue-locked-note">
            Complete the remaining habitat checklist items above to welcome the{' '}
            {animal.commonName} back to Whispering Woods.
          </p>
        )}
      </div>
    </div>
  );
}
