import Phaser from 'phaser';
import { loadWhisperingWoodsMvpContent } from '../../content/data/whisperingWoodsMvp';
import { evaluateAnimalEligibility } from '../../simulation';
import { useGameStore, type PlotVisualFeedback } from '../../store/gameStore';
import type { VisualRestorationTier } from '../../types/domain';
import {
  drawBoxTurtle,
  drawEnvironmentTier,
  drawSoilPlot,
  drawSubtleTurtleTracks,
  drawTreeSpeciesStage,
} from '../rendering/whisperingWoodsArt';
import { evaluateAndSyncMaturity } from '../systems/growthSync';

const GROWTH_TICK_MS = 300;
const TURTLE_ROAM_STEP_MS = 1200;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Interactive Phase 3C.2 Whispering Woods forest scene.
 *
 * Architectural guarantees:
 * - Non-authoritative: reads Zustand state and derives visuals via pure simulation helpers.
 * - Never writes per-frame animation data, turtle coordinates, or derived ecology into Zustand.
 * - Never accesses localStorage directly.
 * - Disables canvas pointer input whenever `isModalOpen === true`.
 * - Renders the rescued Eastern Box Turtle purely locally on a non-interactive layer near
 *   understory/mature habitat (still when `prefers-reduced-motion` is active).
 * - Cleans up all subscriptions, timers, hit zones, tweens, and listeners on SHUTDOWN/DESTROY.
 */
export class WhisperingWoodsScene extends Phaser.Scene {
  private readonly content = loadWhisperingWoodsMvpContent();
  private terrainGraphics?: Phaser.GameObjects.Graphics;
  private plotGraphics?: Phaser.GameObjects.Graphics;
  private turtleGraphics?: Phaser.GameObjects.Graphics;
  private statusBadge?: Phaser.GameObjects.Text;
  private hitZones: Phaser.GameObjects.Zone[] = [];
  private growthTimer: Phaser.Time.TimerEvent | null = null;
  private turtleRoamTimer: Phaser.Time.TimerEvent | null = null;
  private unsubscribers: Array<() => void> = [];
  private hoveredPlotId: string | null = null;
  private lastRenderedTier: VisualRestorationTier | null = null;
  private lastFeedbackId = 0;
  private swayPhase = 0;
  private turtleStepIndex = 0;
  private reducedMotion = false;
  private isCleanedUp = false;

  private readonly handleVisibilityChange = (): void => {
    if (this.isCleanedUp || typeof document === 'undefined') {
      return;
    }
    if (document.visibilityState === 'visible') {
      this.handleGrowthTick();
    }
  };

  public constructor() {
    super({ key: 'WhisperingWoodsScene' });
  }

  public create(): void {
    this.isCleanedUp = false;
    this.reducedMotion = prefersReducedMotion();
    this.terrainGraphics = this.add.graphics().setDepth(1);
    this.plotGraphics = this.add.graphics().setDepth(3);
    this.turtleGraphics = this.add.graphics().setDepth(8);
    this.statusBadge = this.add
      .text(14, 12, '', {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        color: '#1f2d24',
        backgroundColor: '#faf6eed9',
        padding: { x: 10, y: 6 },
        wordWrap: { width: Math.max(240, this.scale.width - 28) },
      })
      .setDepth(20);

    // Selective Zustand subscriptions: ignore unrelated tool/balance updates.
    this.unsubscribers = [
      useGameStore.subscribe(
        (state) => state.gameState.plantedTrees,
        () => this.renderScene(Date.now()),
      ),
      useGameStore.subscribe(
        (state) => state.gameState.clearedLitterPlotIds,
        () => this.renderScene(Date.now()),
      ),
      useGameStore.subscribe(
        (state) => state.gameState.rescuedAnimalIds,
        () => {
          this.syncTurtleRoamTimer();
          this.renderScene(Date.now());
        },
      ),
      useGameStore.subscribe(
        (state) => state.growthSpeedMultiplier,
        () => this.renderScene(Date.now()),
      ),
      useGameStore.subscribe(
        (state) => state.focusedPlotId,
        () => this.renderScene(Date.now()),
      ),
      useGameStore.subscribe(
        (state) => state.lastPlotFeedback,
        (feedback) => {
          if (feedback && feedback.id !== this.lastFeedbackId) {
            this.lastFeedbackId = feedback.id;
            this.playPlotFeedbackFx(feedback);
          }
        },
      ),
      useGameStore.subscribe(
        (state) => state.isModalOpen,
        (isModalOpen) => {
          if (this.input) {
            this.input.enabled = !isModalOpen;
          }
          if (isModalOpen && this.hoveredPlotId !== null) {
            this.hoveredPlotId = null;
            this.renderScene(Date.now());
          }
        },
      ),
    ];

    if (this.input) {
      this.input.enabled = !useGameStore.getState().isModalOpen;
    }

    this.growthTimer = this.time.addEvent({
      delay: GROWTH_TICK_MS,
      loop: true,
      callback: this.handleGrowthTick,
      callbackScope: this,
    });

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    this.buildPlotHitZones();
    this.syncTurtleRoamTimer();
    this.renderScene(Date.now());
  }

  private syncTurtleRoamTimer(): void {
    if (this.isCleanedUp) {
      return;
    }

    const isTurtleRescued = useGameStore
      .getState()
      .gameState.rescuedAnimalIds.includes('eastern_box_turtle');

    if (!isTurtleRescued || this.reducedMotion) {
      if (this.turtleRoamTimer) {
        this.turtleRoamTimer.remove(false);
        this.turtleRoamTimer = null;
      }
      return;
    }

    if (!this.turtleRoamTimer) {
      this.turtleRoamTimer = this.time.addEvent({
        delay: TURTLE_ROAM_STEP_MS,
        loop: true,
        callback: () => {
          if (this.isCleanedUp) return;
          this.turtleStepIndex = (this.turtleStepIndex + 1) % 6;
          this.renderTurtleLayer(Date.now());
        },
      });
    }
  }

  private handleResize(): void {
    if (this.isCleanedUp) {
      return;
    }
    this.statusBadge?.setWordWrapWidth(Math.max(240, this.scale.width - 28));
    this.buildPlotHitZones();
    this.renderScene(Date.now());
  }

  private handleGrowthTick(): void {
    if (this.isCleanedUp) {
      return;
    }

    const nowMs = Date.now();
    const tick = evaluateAndSyncMaturity(useGameStore, this.content, nowMs);
    const tierChanged = tick.ecology.restorationTier !== this.lastRenderedTier;
    const shouldAnimateSway =
      !this.reducedMotion &&
      tick.ecology.restorationTier === 'restored' &&
      useGameStore.getState().gameState.plantedTrees.length > 0;

    if (shouldAnimateSway) {
      this.swayPhase += 0.35;
    }

    if (
      tick.hasGrowingTrees ||
      tick.triggeredHydration ||
      tierChanged ||
      shouldAnimateSway
    ) {
      this.renderScene(nowMs);
    }
  }

  private clearHitZones(): void {
    for (const zone of this.hitZones) {
      zone.destroy();
    }
    this.hitZones = [];
  }

  private buildPlotHitZones(): void {
    this.clearHitZones();
    const width = Math.max(320, this.scale.width);
    const height = Math.max(240, this.scale.height);

    for (const plot of this.content.biome.plots) {
      const px = width * plot.nx;
      const py = height * plot.ny;

      const zone = this.add
        .zone(px, py - 8, 68, 64)
        .setDepth(15)
        .setInteractive({ useHandCursor: true });

      zone.on('pointerover', () => {
        if (this.isCleanedUp || useGameStore.getState().isModalOpen) return;
        this.hoveredPlotId = plot.plotId;
        this.renderScene(Date.now());
      });

      zone.on('pointerout', () => {
        if (this.isCleanedUp) return;
        if (this.hoveredPlotId === plot.plotId) {
          this.hoveredPlotId = null;
          this.renderScene(Date.now());
        }
      });

      zone.on('pointerdown', () => {
        if (this.isCleanedUp || useGameStore.getState().isModalOpen) return;
        useGameStore.getState().interactWithPlot(plot.plotId, Date.now());
      });

      this.hitZones.push(zone);
    }
  }

  private renderTurtleLayer(nowMs: number): void {
    if (this.isCleanedUp || !this.turtleGraphics) {
      return;
    }

    this.turtleGraphics.clear();

    const width = Math.max(320, this.scale.width);
    const height = Math.max(240, this.scale.height);
    const { gameState, growthSpeedMultiplier } = useGameStore.getState();

    // Anchor near the first planted Serviceberry (preferred understory), or fallback to West Meadow Loam.
    const serviceberryTree = gameState.plantedTrees.find(
      (t) => t.speciesId === 'serviceberry',
    );
    const anchorPlot =
      (serviceberryTree ? this.content.plotsById[serviceberryTree.plotId] : undefined) ??
      this.content.plotsById['ww_plot_04'] ??
      this.content.biome.plots[0];

    if (!anchorPlot) {
      return;
    }

    const anchorX = width * anchorPlot.nx;
    const anchorY = height * anchorPlot.ny + 22;
    const isRescued = gameState.rescuedAnimalIds.includes('eastern_box_turtle');

    if (isRescued) {
      // Purely visual local patrol offsets near understory habitat (never persisted).
      const roamOffsets: ReadonlyArray<readonly [number, number, boolean]> = [
        [-22, 6, true],
        [-6, 10, true],
        [12, 8, true],
        [24, 3, false],
        [10, 12, false],
        [-10, 9, false],
      ];
      const step = this.reducedMotion
        ? ([18, 6, true] as const)
        : (roamOffsets[this.turtleStepIndex] ?? ([0, 8, true] as const));

      drawBoxTurtle(this.turtleGraphics, anchorX + step[0], anchorY + step[1], step[2]);
      return;
    }

    // Before rescue: never draw a full turtle. Show subtle tracks only if partially eligible.
    const boxTurtle = this.content.animalsById['eastern_box_turtle'];
    if (!boxTurtle) {
      return;
    }
    const eligibility = evaluateAnimalEligibility(
      boxTurtle,
      gameState,
      this.content,
      nowMs,
      growthSpeedMultiplier,
    );
    const checksMet =
      (eligibility.ecosystemHealthCheck.met ? 1 : 0) +
      (eligibility.litterClearedCheck.met ? 1 : 0) +
      eligibility.speciesChecks.filter((c) => c.met).length +
      eligibility.layerChecks.filter((c) => c.met).length;

    if (checksMet >= 2) {
      drawSubtleTurtleTracks(this.turtleGraphics, anchorX, anchorY);
    }
  }

  private renderScene(nowMs: number): void {
    if (
      this.isCleanedUp ||
      !this.terrainGraphics ||
      !this.plotGraphics ||
      !this.statusBadge
    ) {
      return;
    }

    const width = Math.max(320, this.scale.width);
    const height = Math.max(240, this.scale.height);
    const { gameState, focusedPlotId, activeMode } = useGameStore.getState();
    const { ecology } = evaluateAndSyncMaturity(useGameStore, this.content, nowMs);

    this.lastRenderedTier = ecology.restorationTier;

    this.terrainGraphics.clear();
    this.plotGraphics.clear();

    drawEnvironmentTier(this.terrainGraphics, width, height, ecology.restorationTier);

    const plantedByPlotId = new Map(
      gameState.plantedTrees.map((tree) => [tree.plotId, tree]),
    );
    const clearedSet = new Set(gameState.clearedLitterPlotIds);

    const sortedPlots = [...this.content.biome.plots].sort((a, b) => a.ny - b.ny);

    for (const plot of sortedPlots) {
      const px = width * plot.nx;
      const py = height * plot.ny;
      const tree = plantedByPlotId.get(plot.plotId);
      const isBlockedByLitter =
        plot.initialThreat === 'litter' && !clearedSet.has(plot.plotId);

      drawSoilPlot(this.plotGraphics, {
        px,
        py,
        soilZone: plot.soilZone,
        isBlockedByLitter,
        isPlanted: Boolean(tree),
        isFocused: focusedPlotId === plot.plotId,
        isHovered: this.hoveredPlotId === plot.plotId,
      });

      if (tree) {
        const growth = ecology.treeGrowthByPlotId[plot.plotId];
        if (growth) {
          const swayPx =
            this.reducedMotion || ecology.restorationTier !== 'restored'
              ? 0
              : Math.sin(this.swayPhase + plot.tabOrder * 0.7) * 2;

          drawTreeSpeciesStage(this.plotGraphics, {
            px,
            py,
            speciesId: tree.speciesId,
            stage: growth.stage,
            progress: growth.progress,
            wateredCount: tree.wateredCount,
            isMature: growth.isMature,
            swayPx,
          });
        }
      }
    }

    this.renderTurtleLayer(nowMs);

    const tierLabel =
      ecology.restorationTier === 'restored'
        ? 'Restored'
        : ecology.restorationTier === 'sprouting'
          ? 'Sprouting'
          : 'Damaged';
    const modeTag = activeMode === 'demo' ? ' • Judge Demo 2×' : '';

    this.statusBadge.setText(
      `Whispering Woods • ${tierLabel} (${ecology.ecosystemHealth}%)${modeTag} • Click any plot to clear, plant, or water`,
    );
  }

  private playPlotFeedbackFx(feedback: PlotVisualFeedback): void {
    if (this.isCleanedUp) {
      return;
    }

    const plot = this.content.plotsById[feedback.plotId];
    if (!plot) {
      return;
    }

    const width = Math.max(320, this.scale.width);
    const height = Math.max(240, this.scale.height);
    const px = width * plot.nx;
    const py = height * plot.ny;

    const colorByKind: Record<PlotVisualFeedback['kind'], string> = {
      litter_cleared: '#1f5c41',
      planted_ideal: '#1f5c41',
      planted_slow: '#92400e',
      watered: '#0369a1',
      matured: '#b45309',
      rejected: '#9a3412',
    };

    const toast = this.add
      .text(px, py - 38, feedback.label, {
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: colorByKind[feedback.kind],
        backgroundColor: '#faf6eeee',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.tweens.add({
      targets: toast,
      y: this.reducedMotion ? py - 38 : py - 60,
      alpha: 0,
      duration: this.reducedMotion ? 900 : 1200,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        toast.destroy();
      },
    });

    if (this.reducedMotion || feedback.kind === 'rejected') {
      return;
    }

    const particleColor =
      feedback.kind === 'litter_cleared'
        ? 0xe9a825
        : feedback.kind === 'watered'
          ? 0x3fa7d6
          : feedback.kind === 'matured'
            ? 0xfbbf24
            : 0x52b788;

    const count = feedback.kind === 'litter_cleared' ? 7 : 5;
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count;
      const particle = this.add
        .circle(px, py - 6, feedback.kind === 'watered' ? 3.5 : 3, particleColor, 0.95)
        .setDepth(22);

      const radius = feedback.kind === 'watered' ? 24 : 30;
      const targetX = px + Math.cos(angle) * radius;
      const targetY =
        feedback.kind === 'watered'
          ? py + 8 + Math.sin(angle) * 10
          : py - 12 + Math.sin(angle) * radius * 0.7;

      this.tweens.add({
        targets: particle,
        x: targetX,
        y: targetY,
        alpha: 0,
        scale: 0.4,
        duration: 420,
        ease: 'Quad.easeOut',
        onComplete: () => {
          particle.destroy();
        },
      });
    }
  }

  private cleanup(): void {
    if (this.isCleanedUp) {
      return;
    }
    this.isCleanedUp = true;

    for (const unsub of this.unsubscribers) {
      unsub();
    }
    this.unsubscribers = [];

    if (this.growthTimer) {
      this.growthTimer.remove(false);
      this.growthTimer = null;
    }

    if (this.turtleRoamTimer) {
      this.turtleRoamTimer.remove(false);
      this.turtleRoamTimer = null;
    }

    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    }

    this.tweens.killAll();
    this.turtleGraphics?.clear();
    this.clearHitZones();
  }
}
