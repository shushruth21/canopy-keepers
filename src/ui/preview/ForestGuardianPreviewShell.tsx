import { useEffect, useMemo, useRef, useState } from 'react';
import { GuardianPreviewCanvas } from '../../game/GuardianPreviewCanvas';
import {
  derivePreviewStage,
  isPortraitPhoneViewport,
  PREVIEW_MAX_WATERINGS,
  PREVIEW_PLOTS,
  PREVIEW_SEEDS,
  PREVIEW_SEEDS_BY_ID,
  PREVIEW_STAGE_NAMES,
  TREE_GROUP_LABELS,
  WOODLAND_ZONES,
  WOODLAND_ZONES_BY_ID,
} from '../../preview/guardianPreviewData';
import {
  derivePreviewMetrics,
  getWaterCooldownRemainingMs,
  getWaterReadySummary,
  isTreeWaterReady,
  useGuardianPreviewStore,
} from '../../preview/guardianPreviewStore';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';
import { GuardianAvatarModal } from './GuardianAvatarModal';
import { GuardianFieldGuideModal } from './GuardianFieldGuideModal';
import {
  GuardianAnimalFactModal,
  GuardianMarketModal,
  GuardianMiniGamesModal,
  GuardianMissionsModal,
  GuardianVictoryModal,
} from './GuardianMarketAndHubModals';
import {
  RapidRangerChallengeModal,
  RecoveryChallengeModal,
} from './GuardianThreatModals';

export interface ForestGuardianPreviewShellProps {
  readonly onExitToClassicMvp: () => void;
}

function GuardianSettingsModal({
  isOpen,
  onClose,
  onExitToClassicMvp,
}: {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onExitToClassicMvp: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  const reducedMotionOverride = useGuardianPreviewStore((s) => s.reducedMotionOverride);
  const toggleReducedMotionOverride = useGuardianPreviewStore(
    (s) => s.toggleReducedMotionOverride,
  );
  const soundEnabled = useGuardianPreviewStore((s) => s.soundEnabled);
  const toggleSoundEnabled = useGuardianPreviewStore((s) => s.toggleSoundEnabled);
  const togglePreviewPanel = useGuardianPreviewStore((s) => s.togglePreviewPanel);
  const openModal = useGuardianPreviewStore((s) => s.openModal);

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
        className="modal-card modal-card-narrow gp-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gp-settings-title"
        data-testid="gp-settings-modal"
      >
        <div className="modal-header">
          <div>
            <span className="phase-badge">Forest Guardian Settings</span>
            <h2 id="gp-settings-title" className="modal-title">
              Game Options
            </h2>
          </div>
          <button
            ref={closeRef}
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
          >
            Resume (Esc)
          </button>
        </div>

        <div className="gp-settings-stack">
          <button
            type="button"
            className={`btn ${soundEnabled ? 'btn-primary' : 'btn-ghost'}`}
            onClick={toggleSoundEnabled}
            data-testid="gp-toggle-sound-btn"
          >
            Sound Effects: {soundEnabled ? 'ON (Dig & Water Chimes)' : 'Muted'}
          </button>
          <button
            type="button"
            className={`btn ${reducedMotionOverride ? 'btn-primary' : 'btn-ghost'}`}
            onClick={toggleReducedMotionOverride}
            data-testid="gp-toggle-reduced-motion-btn"
          >
            Reduced Motion:{' '}
            {reducedMotionOverride ? 'ON (Animations Paused)' : 'Auto (Follows OS)'}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => openModal('avatar_intro')}
          >
            Customize Forest Guardian Avatar
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              onClose();
              togglePreviewPanel();
            }}
          >
            Toggle Preview Only Shortcuts
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onExitToClassicMvp}
            data-testid="gp-settings-classic-btn"
          >
            Switch to Classic Whispering Woods MVP
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Landscape-First Forest Guardian Shell:
 * - Friendly "Rotate to explore Whispering Woods" prompt on portrait phones.
 * - Wide 16:9-oriented connected 6-zone woodland canvas as the dominant visual centerpiece.
 * - Compact Top HUD + Floating Selected-Tree Card + Expandable Bottom Action Bar.
 * - Active-play-only 5-minute Ranger Alert timer and live 30-second tree countdowns.
 */
export function ForestGuardianPreviewShell({
  onExitToClassicMvp,
}: ForestGuardianPreviewShellProps) {
  const [isPlotListOpen, setIsPlotListOpen] = useState(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isPortraitPhone, setIsPortraitPhone] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? isPortraitPhoneViewport(window.innerWidth, window.innerHeight)
      : false,
  );

  const state = useGuardianPreviewStore();

  // Monitor viewport orientation for portrait phone guard
  useEffect(() => {
    const checkViewport = () => {
      setIsPortraitPhone(isPortraitPhoneViewport(window.innerWidth, window.innerHeight));
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    window.addEventListener('orientationchange', checkViewport);
    return () => {
      window.removeEventListener('resize', checkViewport);
      window.removeEventListener('orientationchange', checkViewport);
    };
  }, []);

  // Hydrate isolated Forest Guardian Preview v2 save once on mount (never touches Classic MVP!)
  useEffect(() => {
    useGuardianPreviewStore.getState().hydrateFromStorage();
    setNowMs(Date.now());
  }, []);

  const metrics = useMemo(
    () =>
      derivePreviewMetrics({
        plantedTrees: state.plantedTrees,
        clearedPlotIds: state.clearedPlotIds,
        bonusMatureNormalTrees: state.bonusMatureNormalTrees,
        bonusMatureSpecialTrees: state.bonusMatureSpecialTrees,
        stolenCases: state.stolenCases,
      }),
    [
      state.plantedTrees,
      state.clearedPlotIds,
      state.bonusMatureNormalTrees,
      state.bonusMatureSpecialTrees,
      state.stolenCases,
    ],
  );

  // Lightweight 1-second UI clock ONLY when at least one planted tree is waiting on its 30s timer
  const hasCoolingTree = useMemo(
    () =>
      state.plantedTrees.some(
        (t) =>
          t.waterings < PREVIEW_MAX_WATERINGS &&
          !t.rescuePending &&
          t.waterReadyAtMs > nowMs,
      ),
    [state.plantedTrees, nowMs],
  );

  useEffect(() => {
    if (!hasCoolingTree) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasCoolingTree]);

  useEffect(() => {
    setNowMs(Date.now());
  }, [state.plantedTrees]);

  // Active-play-only 5-minute Ranger Alert timer (pauses automatically when tab hidden, modal open, or portrait rotated)
  useEffect(() => {
    if (
      !metrics.hasProtectedAssets ||
      state.activeModal !== 'none' ||
      state.threatPhase === 'warning' ||
      state.threatPhase === 'challenge' ||
      isPortraitPhone
    ) {
      return;
    }
    const id = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      useGuardianPreviewStore.getState().tickActivePlayAlert(1000);
    }, 1000);
    return () => window.clearInterval(id);
  }, [metrics.hasProtectedAssets, state.activeModal, state.threatPhase, isPortraitPhone]);

  // Live 25-second Ranger Alert warning countdown
  useEffect(() => {
    if (state.threatPhase !== 'warning') return;
    const id = window.setInterval(() => {
      useGuardianPreviewStore.getState().tickThreatCountdown();
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.threatPhase]);

  const waterSummary = useMemo(
    () => getWaterReadySummary(state.plantedTrees, nowMs),
    [state.plantedTrees, nowMs],
  );

  const selectedTree = useMemo(
    () =>
      state.selectedPlotId
        ? (state.plantedTrees.find((t) => t.plotId === state.selectedPlotId) ?? null)
        : null,
    [state.selectedPlotId, state.plantedTrees],
  );

  const selectedTreeRemainingSec = useMemo(() => {
    if (!selectedTree) return 0;
    return Math.ceil(getWaterCooldownRemainingMs(selectedTree, nowMs) / 1000);
  }, [selectedTree, nowMs]);

  const selectedTreeReady = selectedTree ? isTreeWaterReady(selectedTree, nowMs) : false;

  // Portrait phone friendly rotate prompt (never renders a cramped canvas!)
  if (isPortraitPhone) {
    return (
      <div
        className="gp-rotate-screen"
        role="region"
        aria-label="Rotate device to landscape orientation"
        data-testid="gp-rotate-prompt"
      >
        <div className="gp-rotate-card">
          <div className="gp-rotate-icon" aria-hidden="true">
            <svg viewBox="0 0 96 72" width="88" height="66">
              <rect
                x="10"
                y="14"
                width="30"
                height="48"
                rx="6"
                fill="#2d6a4f"
                stroke="#f5ecd9"
                strokeWidth="2.5"
              />
              <path
                d="M46 22 Q62 12 70 28"
                fill="none"
                stroke="#ffd166"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <polygon points="73,31 64,27 72,21" fill="#ffd166" />
              <rect
                x="44"
                y="34"
                width="44"
                height="28"
                rx="6"
                fill="#52b788"
                stroke="#f5ecd9"
                strokeWidth="2.5"
              />
            </svg>
          </div>
          <span className="phase-badge">Whispering Woods • Landscape View</span>
          <h1 className="gp-rotate-title">Rotate to explore Whispering Woods</h1>
          <p className="gp-rotate-body">
            Turn your phone sideways to explore all six woodland zones, care for native
            trees, and spot wildlife in full wide landscape view.
          </p>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onExitToClassicMvp}
            data-testid="gp-rotate-classic-btn"
          >
            Back to Classic MVP
          </button>
        </div>
      </div>
    );
  }

  const isAnyModalOpen = state.activeModal !== 'none';
  const activeZone = WOODLAND_ZONES_BY_ID[state.activeZoneId];
  const waterBarMeta =
    waterSummary.readyCount > 0
      ? `Ready: ${waterSummary.readyCount}`
      : waterSummary.nextReadyInMs !== null
        ? `Wait ${Math.ceil(waterSummary.nextReadyInMs / 1000)}s`
        : '30s Care';

  return (
    <div className="gp-shell gp-landscape-shell" data-testid="forest-guardian-preview">
      <div className="gp-main-frame gp-landscape-frame" aria-hidden={isAnyModalOpen}>
        {/* Compact Top HUD: Guardian | Treelings | Forest Health + Water Ready | Active Alerts */}
        <header className="gp-top-hud gp-mobile-top-hud gp-compact-hud">
          <div className="gp-hud-left">
            <button
              type="button"
              className="btn gp-avatar-pill"
              onClick={() => state.openModal('avatar_intro')}
              aria-label={`Customize Forest Guardian ${state.avatar.name || 'Rowan'}`}
              data-testid="gp-open-avatar-btn"
            >
              <span aria-hidden="true">🌿</span>
              <span>{state.avatar.name || 'Rowan'}</span>
            </button>

            <div className="gp-wood-counter tabular-nums" data-testid="gp-treelings-chip">
              <span aria-hidden="true">🌱</span>
              <strong>{state.treelings}</strong>
            </div>
          </div>

          <div className="gp-hud-center gp-compact-center">
            <div className="gp-level-row tabular-nums" data-testid="gp-progress-chip">
              <span className="gp-level-star">★ Lv.{metrics.guardianLevel}</span>
              <span className="gp-health-label">
                Health <strong>{metrics.ecosystemHealthPercent}%</strong>
              </span>
              <span
                className={`gp-hud-water-chip ${
                  waterSummary.readyCount > 0 ? 'gp-water-summary-ready' : ''
                }`}
                data-testid="gp-water-ready-badge"
              >
                💧 Water Ready: <strong>{waterSummary.readyCount}</strong>
              </span>
              <span className="gp-zone-tag" data-testid="gp-active-zone-label">
                {activeZone.name}
              </span>
            </div>
            <div
              className="gp-health-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={metrics.ecosystemHealthPercent}
            >
              <div
                className="gp-health-fill"
                style={{ width: `${Math.max(4, metrics.ecosystemHealthPercent)}%` }}
              />
            </div>
          </div>

          <div className="gp-hud-actions">
            {(state.threatPhase === 'warning' || metrics.openStolenCasesCount > 0) && (
              <button
                type="button"
                className="btn gp-hud-alert-btn tabular-nums"
                onClick={state.tapWarningAlert}
                data-testid="gp-hud-alert-btn"
              >
                {state.threatPhase === 'warning'
                  ? `⚠ Alert ${state.threatCountdownSec}s`
                  : `⚠ Recover (${metrics.openStolenCasesCount})`}
              </button>
            )}

            <button
              type="button"
              className={`btn gp-preview-toggle ${
                state.isPreviewPanelOpen ? 'gp-preview-toggle-active' : ''
              }`}
              aria-expanded={state.isPreviewPanelOpen}
              onClick={state.togglePreviewPanel}
              data-testid="gp-preview-controls-toggle"
            >
              Preview Only
            </button>

            <button
              type="button"
              className="btn gp-hud-btn"
              onClick={() => state.openModal('settings')}
              aria-label="Open Settings"
              data-testid="gp-open-settings-btn"
            >
              ⚙
            </button>

            <button
              type="button"
              className="btn gp-hud-btn"
              onClick={onExitToClassicMvp}
              data-testid="gp-back-to-classic-btn"
            >
              Classic MVP
            </button>
          </div>
        </header>

        {/* Preview Only Jump-Ahead Controls Drawer */}
        {state.isPreviewPanelOpen && (
          <section
            className="gp-preview-controls"
            aria-label="Preview Only jump-ahead controls"
            data-testid="gp-preview-controls-panel"
          >
            <div className="gp-preview-controls-header">
              <div>
                <strong>Preview Only — Demo &amp; Jump-Ahead Shortcuts</strong>
                <span className="gp-shortcut-disclaimer">
                  Preview Only shortcuts — normal play uses real 30s per-tree care timers
                  and 5-minute active-play Ranger Alerts.
                </span>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={state.togglePreviewPanel}
              >
                Hide
              </button>
            </div>
            <div className="gp-shortcut-grid">
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.resetPreview(false)}
                data-testid="gp-shortcut-reset"
              >
                Reset Preview Only
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcutReadyAllTimers()}
                data-testid="gp-shortcut-ready-timers"
              >
                Preview Only: Ready All Timers
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcutNextGrowthStage()}
                data-testid="gp-shortcut-next-stage"
              >
                Preview Only: Next Stage (+5)
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcut15MatureNormal()}
                data-testid="gp-shortcut-15-normal"
              >
                Preview Only: 15 Mature Normal
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcut10MatureSpecial()}
                data-testid="gp-shortcut-10-special"
              >
                Preview Only: 10 Mature Special
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn gp-shortcut-warn"
                onClick={() => state.shortcutTriggerRangerAlert()}
                data-testid="gp-shortcut-poacher"
              >
                Preview Only: Trigger Ranger Alert
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcutShowSuccessfulDefense()}
                data-testid="gp-shortcut-defend-win"
              >
                Preview Only: Defense Win (+50T)
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn"
                onClick={() => state.shortcutShowFailedRecoveryCase()}
                data-testid="gp-shortcut-recovery"
              >
                Preview Only: Stolen Asset Recovery
              </button>
              <button
                type="button"
                className="btn gp-shortcut-btn gp-shortcut-gold"
                onClick={() => state.shortcutJumpToVictory()}
                data-testid="gp-shortcut-victory"
              >
                Preview Only: Restored Sanctuary
              </button>
            </div>
          </section>
        )}

        {/* Cinematic Wide 16:9-Oriented Forest World Stage */}
        <main className="gp-world-stage gp-landscape-stage">
          <div className="gp-canvas-wrapper gp-landscape-canvas-wrapper">
            <GuardianPreviewCanvas />

            {/* Quick Zone Jump Ribbon (top-left inside canvas) */}
            <nav
              className="gp-zone-quick-bar"
              aria-label="Explore woodland zones"
              data-testid="gp-zone-quick-bar"
            >
              {WOODLAND_ZONES.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  className={`gp-zone-pill ${
                    state.activeZoneId === zone.id ? 'gp-zone-pill-active' : ''
                  }`}
                  onClick={() => {
                    state.setActiveZone(zone.id);
                    state.issueCameraCommand('pan_to_point', zone.centerX, zone.centerY);
                  }}
                  data-testid={`gp-zone-btn-${zone.id}`}
                >
                  {zone.name}
                </button>
              ))}
            </nav>

            {/* Urgent Floating Ranger Alert Warning Overlay */}
            {state.threatPhase === 'warning' && state.activeAlert && (
              <div
                className="gp-floating-alert"
                role="alert"
                data-testid="gp-threat-warning-banner"
              >
                <div>
                  <strong>
                    ⚠ Ranger Alert ({state.threatCountdownSec}s) —{' '}
                    {WOODLAND_ZONES_BY_ID[state.activeAlert.zoneId].name}!
                  </strong>{' '}
                  <span>
                    {state.activeAlert.threatKind === 'illegal_logger'
                      ? 'Illegal logger near'
                      : 'Poacher near'}{' '}
                    <strong>{state.activeAlert.targetName}</strong>!
                  </span>
                </div>
                <div className="gp-floating-alert-actions">
                  <button
                    type="button"
                    className="btn btn-ghost gp-alert-sm-btn"
                    onClick={state.locateActiveAlert}
                    data-testid="gp-locate-alert-btn"
                  >
                    📍 Locate
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary gp-alert-sm-btn"
                    onClick={state.tapWarningAlert}
                    data-testid="gp-start-ranger-btn"
                  >
                    🛡 Rapid Ranger Challenge
                  </button>
                </div>
              </div>
            )}

            {/* Floating Camera Controls (+, −, Return to Guardian, Accessible 60 Spaces) */}
            <div
              className="gp-camera-controls"
              role="group"
              aria-label="Forest camera navigation controls"
            >
              <button
                type="button"
                className="btn gp-cam-btn"
                onClick={() => state.issueCameraCommand('zoom_in')}
                aria-label="Zoom in"
                title="Zoom In"
                data-testid="gp-cam-zoom-in"
              >
                ＋
              </button>
              <button
                type="button"
                className="btn gp-cam-btn"
                onClick={() => state.issueCameraCommand('zoom_out')}
                aria-label="Zoom out"
                title="Zoom Out"
                data-testid="gp-cam-zoom-out"
              >
                −
              </button>
              <button
                type="button"
                className="btn gp-cam-btn gp-cam-guardian-btn"
                onClick={() => state.issueCameraCommand('return_to_guardian')}
                aria-label="Return to Guardian"
                title="Return to Guardian"
                data-testid="gp-cam-return-guardian"
              >
                🧭 <span className="gp-cam-label">Guardian</span>
              </button>
              <button
                type="button"
                className="btn gp-cam-btn gp-cam-guardian-btn"
                onClick={() => setIsPlotListOpen((prev) => !prev)}
                aria-label="Toggle keyboard-accessible 60 spaces panel"
                title="60 Spaces List"
                data-testid="gp-toggle-plots-btn"
              >
                ⌨ <span className="gp-cam-label">60</span>
              </button>
            </div>

            {/* Selected-Tree Floating Care Card (remaining seconds, stage, progress & direct Water button) */}
            {selectedTree && (
              <aside
                className="gp-selected-tree-card"
                aria-label="Selected tree care details"
                data-testid="gp-selected-tree-card"
              >
                <div className="gp-tree-card-head">
                  <strong>{PREVIEW_SEEDS_BY_ID[selectedTree.speciesId].name}</strong>
                  <button
                    type="button"
                    className="gp-tree-card-close"
                    onClick={() => state.selectPlotOnly(null)}
                    aria-label="Close tree card"
                  >
                    ✕
                  </button>
                </div>
                <span className="gp-tree-card-sub">
                  {
                    TREE_GROUP_LABELS[
                      PREVIEW_SEEDS_BY_ID[selectedTree.speciesId].guideGroup
                    ].title
                  }{' '}
                  • Stage {derivePreviewStage(selectedTree.waterings)}:{' '}
                  {PREVIEW_STAGE_NAMES[derivePreviewStage(selectedTree.waterings)]}
                </span>
                <div
                  className="gp-tree-card-progress tabular-nums"
                  data-testid="gp-care-counter"
                >
                  <span>
                    Care:{' '}
                    <strong>
                      {selectedTree.waterings} / {PREVIEW_MAX_WATERINGS}
                    </strong>
                  </span>
                  <span>
                    {selectedTree.waterings >= PREVIEW_MAX_WATERINGS
                      ? '★ Mature Tree'
                      : selectedTreeReady
                        ? '💧 Ready to water!'
                        : `⏳ Next water in ${selectedTreeRemainingSec}s`}
                  </span>
                </div>
                <div className="gp-health-track">
                  <div
                    className="gp-health-fill"
                    style={{
                      width: `${Math.max(4, (selectedTree.waterings / PREVIEW_MAX_WATERINGS) * 100)}%`,
                    }}
                  />
                </div>
                {selectedTree.waterings < PREVIEW_MAX_WATERINGS &&
                  !selectedTree.rescuePending && (
                    <button
                      type="button"
                      className={`btn ${selectedTreeReady ? 'btn-primary' : 'btn-ghost'} gp-tree-water-btn`}
                      disabled={!selectedTreeReady}
                      onClick={() => state.waterSelectedTree(selectedTree.plotId)}
                      data-testid="gp-selected-tree-water-btn"
                    >
                      {selectedTreeReady
                        ? '💧 Water Tree Now'
                        : `Waiting (${selectedTreeRemainingSec}s)`}
                    </button>
                  )}
              </aside>
            )}

            {/* Non-Blocking Cozy Status Toast Pill at bottom of canvas */}
            <p
              className="gp-canvas-toast"
              role="status"
              aria-live="polite"
              aria-atomic="true"
              data-testid="gp-status-toast"
            >
              {state.statusToast}
            </p>
          </div>
        </main>

        {/* Keyboard-Accessible 60-Space Drawer Grouped by the 6 Named Zones */}
        {isPlotListOpen && (
          <section
            className="gp-accessible-plots"
            aria-label="Keyboard-accessible 60 woodland restoration spaces"
            data-testid="gp-accessible-plots"
          >
            <div className="gp-preview-controls-header">
              <strong>
                Accessible Woodland Spaces (60 Spaces across 6 Connected Zones)
              </strong>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setIsPlotListOpen(false)}
              >
                Close Spaces
              </button>
            </div>
            <div className="gp-row-list">
              {WOODLAND_ZONES.map((zone, zIdx) => {
                const summary = metrics.zoneSummaries[zIdx];
                const zonePlots = PREVIEW_PLOTS.filter((p) => p.zoneId === zone.id);
                return (
                  <div
                    key={zone.id}
                    className="gp-row-group"
                    data-testid={`gp-zone-group-${zone.id}`}
                  >
                    <div className="gp-row-group-head">
                      <span>
                        <strong>
                          Zone {zone.order}: {zone.name}
                        </strong>{' '}
                        <span className="tabular-nums">
                          ({summary?.plantedCount ?? 0}/10 planted •{' '}
                          {summary?.clearedCount ?? 0}/10 cleared)
                        </span>
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost gp-row-pan-btn"
                        onClick={() => {
                          state.setActiveZone(zone.id);
                          state.issueCameraCommand(
                            'pan_to_point',
                            zone.centerX,
                            zone.centerY,
                          );
                        }}
                      >
                        Pan to Zone
                      </button>
                    </div>
                    <div className="gp-plot-chip-grid">
                      {zonePlots.map((plot) => {
                        const tree = state.plantedTrees.find((t) => t.plotId === plot.id);
                        const isCleared =
                          state.clearedPlotIds.includes(plot.id) || Boolean(tree);
                        const remSec = tree
                          ? Math.ceil(getWaterCooldownRemainingMs(tree, nowMs) / 1000)
                          : 0;
                        let label: string;
                        if (!isCleared) {
                          label = `#${plot.index}: Clear ${plot.obstacle.replace('_', ' ')} (Free)`;
                        } else if (tree) {
                          const name = PREVIEW_SEEDS_BY_ID[tree.speciesId].name;
                          const careStatus =
                            tree.waterings >= PREVIEW_MAX_WATERINGS
                              ? 'Mature'
                              : remSec > 0
                                ? `Wait ${remSec}s`
                                : 'Water Ready';
                          label = `#${plot.index} ${name} (${tree.waterings}/25 • ${careStatus})`;
                        } else {
                          label = `#${plot.index}: Cleared Empty Space`;
                        }
                        return (
                          <button
                            key={plot.id}
                            type="button"
                            className={`btn gp-plot-chip ${
                              state.selectedPlotId === plot.id
                                ? 'gp-choice-chip-active'
                                : ''
                            }`}
                            onClick={() => state.tapPlot(plot.id)}
                            data-testid={`gp-plot-btn-${plot.id}`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Expandable Seed Selection Tray (opens cleanly above Bottom Action Bar when Plant is active) */}
        {state.isPlantTrayOpen && (
          <section
            className="gp-plant-tray"
            aria-label="Choose a native tree seed to plant"
            data-testid="gp-plant-tray"
          >
            <div className="gp-dock-scroll">
              {PREVIEW_SEEDS.map((seed) => {
                const count = state.seedInventory[seed.id] ?? 0;
                const isSelected =
                  state.selectedTool.kind === 'seed' &&
                  state.selectedTool.speciesId === seed.id;
                return (
                  <button
                    key={seed.id}
                    type="button"
                    className={`btn gp-seed-tray-card ${
                      isSelected ? 'gp-dock-card-active' : ''
                    } ${seed.category === 'special' ? 'gp-dock-card-special' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => state.selectSeed(seed.id)}
                    data-testid={`gp-dock-seed-${seed.id}`}
                  >
                    <span className="gp-dock-title">
                      {seed.category === 'special' ? '★ ' : ''}
                      {seed.name}
                    </span>
                    <span className="gp-dock-meta tabular-nums">
                      ×{count} • {TREE_GROUP_LABELS[seed.guideGroup].title.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Touch-First Expandable Bottom Action Bar: Plant | Water | Shovel | Field Guide | Missions | Market */}
        <footer
          className="gp-action-bar"
          aria-label="Forest Guardian primary actions"
          data-testid="gp-bottom-action-bar"
        >
          <button
            type="button"
            className={`btn gp-bar-btn ${
              state.isPlantTrayOpen || state.selectedTool.kind === 'seed'
                ? 'gp-dock-card-active'
                : ''
            }`}
            aria-expanded={state.isPlantTrayOpen}
            onClick={() => state.togglePlantTray()}
            data-testid="gp-bar-plant"
          >
            <span className="gp-bar-title">🌱 Plant</span>
            <span className="gp-bar-meta">
              {state.selectedTool.kind === 'seed'
                ? PREVIEW_SEEDS_BY_ID[state.selectedTool.speciesId].name
                : '8 Tree Species'}
            </span>
          </button>

          <button
            type="button"
            className={`btn gp-bar-btn gp-dock-water ${
              state.selectedTool.kind === 'water' ? 'gp-dock-card-active' : ''
            } ${waterSummary.readyCount > 0 ? 'gp-dock-water-ready' : ''}`}
            aria-pressed={state.selectedTool.kind === 'water'}
            onClick={state.selectWaterTool}
            data-testid="gp-dock-water"
          >
            <span className="gp-bar-title">💧 Water</span>
            <span className="gp-bar-meta tabular-nums">{waterBarMeta}</span>
          </button>

          <button
            type="button"
            className={`btn gp-bar-btn gp-dock-shovel ${
              state.selectedTool.kind === 'shovel' ? 'gp-dock-card-active' : ''
            }`}
            aria-pressed={state.selectedTool.kind === 'shovel'}
            onClick={state.selectShovelTool}
            data-testid="gp-dock-shovel"
          >
            <span className="gp-bar-title">🪏 Shovel</span>
            <span className="gp-bar-meta">Always Free</span>
          </button>

          <button
            type="button"
            className="btn gp-bar-btn gp-dock-nav"
            onClick={() => state.openModal('field_guide', 'trees')}
            data-testid="gp-open-field-guide-btn"
          >
            <span className="gp-bar-title">📖 Field Guide</span>
            <span className="gp-bar-meta">Trees • Wildlife</span>
          </button>

          <button
            type="button"
            className={`btn gp-bar-btn ${
              metrics.openStolenCasesCount > 0 || state.threatPhase === 'warning'
                ? 'gp-dock-alert-active'
                : 'gp-dock-nav'
            }`}
            onClick={() => state.openModal('missions')}
            data-testid="gp-open-missions-btn"
          >
            <span className="gp-bar-title">🛡 Missions</span>
            <span className="gp-bar-meta tabular-nums">
              {metrics.openStolenCasesCount > 0
                ? `${metrics.openStolenCasesCount} Recovery Case`
                : 'Goals & Alerts'}
            </span>
          </button>

          <button
            type="button"
            className="btn gp-bar-btn gp-dock-nav"
            onClick={() => state.openModal('market')}
            data-testid="gp-open-market-btn"
          >
            <span className="gp-bar-title">🏪 Market</span>
            <span className="gp-bar-meta">Seeds &amp; Packs</span>
          </button>
        </footer>
      </div>

      {/* All Touch-Friendly Modals */}
      <GuardianAvatarModal
        isOpen={state.activeModal === 'avatar_intro'}
        onClose={state.closeModal}
      />

      <GuardianFieldGuideModal
        isOpen={state.activeModal === 'field_guide'}
        onClose={state.closeModal}
      />

      <GuardianMarketModal
        isOpen={state.activeModal === 'market'}
        onClose={state.closeModal}
      />

      <GuardianMissionsModal
        isOpen={state.activeModal === 'missions'}
        onClose={state.closeModal}
      />

      <GuardianMiniGamesModal
        isOpen={state.activeModal === 'minigames'}
        onClose={state.closeModal}
      />

      <GuardianAnimalFactModal
        isOpen={state.activeModal === 'animal_fact'}
        inspectedAnimalId={state.inspectedAnimalId}
        onClose={state.closeModal}
      />

      <GuardianVictoryModal
        isOpen={state.activeModal === 'victory'}
        onClose={state.closeModal}
        onResetPreview={() => state.resetPreview(false)}
      />

      <RapidRangerChallengeModal
        isOpen={state.activeModal === 'ranger_challenge'}
        onClose={state.closeModal}
      />

      <RecoveryChallengeModal
        isOpen={state.activeModal === 'recovery'}
        onClose={state.closeModal}
      />

      <GuardianSettingsModal
        isOpen={state.activeModal === 'settings'}
        onClose={state.closeModal}
        onExitToClassicMvp={onExitToClassicMvp}
      />
    </div>
  );
}
