import Phaser from 'phaser';
import {
  derivePreviewStage,
  GUARDIAN_WORLD_HEIGHT,
  GUARDIAN_WORLD_WIDTH,
  PREVIEW_MAX_WATERINGS,
  PREVIEW_PLOTS,
  PREVIEW_PLOTS_BY_ID,
  PREVIEW_SEEDS_BY_ID,
  WOODLAND_ZONES,
  type PreviewSpeciesId,
} from '../../preview/guardianPreviewData';
import {
  derivePreviewMetrics,
  getWaterCooldownRemainingMs,
  INITIAL_GUARDIAN_WORLD_X,
  INITIAL_GUARDIAN_WORLD_Y,
  isTreeWaterReady,
  useGuardianPreviewStore,
  type GuardianReactionKind,
  type PreviewCameraCommand,
  type PreviewTapEffect,
} from '../../preview/guardianPreviewStore';
import { GUARDIAN_ASSET_MANIFEST } from '../assets/guardianAssetManifest';
import {
  computeAnimalPositions,
  renderAnimals,
  type RenderedAnimalPosition,
} from '../rendering/guardian/AnimalRenderer';
import { renderForestGuardian } from '../rendering/guardian/GuardianRenderer';
import {
  drawLandscapeRestorationSpaces,
  drawLandscapeWoodlandWorld,
  drawTreeCareOverlaysAndSunbeams,
} from '../rendering/guardian/IsometricWorldDecor';
import {
  renderAmbientForestParticles,
  spawnActionBurstParticles,
} from '../rendering/guardian/ParticleEffects';
import { renderThreatOverlay } from '../rendering/guardian/ThreatRenderer';
import { spawnTapFeedback } from '../rendering/guardian/TouchFeedback';
import {
  beginPointerGesture,
  createIdleGesture,
  isCleanTapGesture,
  movePointerGesture,
  type PointerGestureState,
} from '../systems/cameraGesture';
import { playPreviewSoundEffect } from '../systems/previewAudio';

function systemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const NURSERY_POS = { x: 195, y: 365 } as const;
const OUTPOST_POS = { x: 425, y: 315 } as const;
const WELL_POS = { x: 640, y: 355 } as const;
const MAX_CAMERA_ZOOM = 1.45;

/**
 * Wide Landscape 2.5D/Isometric Forest Guardian Scene (2800 × 1760, 6 Connected Zones, 60 Spaces).
 *
 * - Purely non-authoritative visual world; Zustand owns timed care, alerts, and persistence.
 * - Drag-panning uses `cameraGesture.ts` so panning NEVER triggers accidental plot clicks.
 * - Expressive young Forest Guardian visibly walks toward and reacts to player actions.
 * - Full teardown of timers, subscriptions, sprites, labels, and listeners on SHUTDOWN/DESTROY.
 */
export class ForestGuardianPreviewScene extends Phaser.Scene {
  private terrainRestoredTiles: Phaser.GameObjects.Image[] = [];
  private nurseryImg?: Phaser.GameObjects.Image;
  private outpostDamagedImg?: Phaser.GameObjects.Image;
  private outpostRestoredImg?: Phaser.GameObjects.Image;
  private wellImg?: Phaser.GameObjects.Image;
  private turtleImg?: Phaser.GameObjects.Image;
  private wolfImg?: Phaser.GameObjects.Image;

  private trailGraphics?: Phaser.GameObjects.Graphics;
  private shadowGraphics?: Phaser.GameObjects.Graphics;
  private plotGraphics?: Phaser.GameObjects.Graphics;
  private actorGraphics?: Phaser.GameObjects.Graphics;
  private overlayGraphics?: Phaser.GameObjects.Graphics;
  private fxGraphics?: Phaser.GameObjects.Graphics;

  private zonePlaques: Phaser.GameObjects.Text[] = [];
  private treeSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private countdownLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private careCountLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private treeBounceScales: Map<string, number> = new Map();

  private currentAnimalPositions: RenderedAnimalPosition[] = [];
  private gesture: PointerGestureState = createIdleGesture();
  private activePointerId: number | null = null;

  // Local purely-visual Guardian walk & reaction pose state (never persisted in Zustand!)
  private guardianVisualX = INITIAL_GUARDIAN_WORLD_X;
  private guardianVisualY = INITIAL_GUARDIAN_WORLD_Y;
  private guardianFacingDir: 1 | -1 = 1;
  private activeReaction: GuardianReactionKind = 'idle';
  private reactionHoldSec = 0;
  private lastReactionNonce = 0;

  private animTimer: Phaser.Time.TimerEvent | null = null;
  private unsubscribers: Array<() => void> = [];
  private hoveredPlotId: string | null = null;
  private lastTapEffectId = 0;
  private lastCameraCommandId = 0;
  private timeSec = 0;
  private reducedTickAccumMs = 0;
  private isCleanedUp = false;

  public constructor() {
    super({ key: 'ForestGuardianPreviewScene' });
  }

  public preload(): void {
    for (const asset of GUARDIAN_ASSET_MANIFEST) {
      if (asset.category === 'ui') continue;
      if (!this.textures.exists(asset.key)) {
        this.load.image(asset.key, asset.path);
      }
    }
  }

  public create(): void {
    this.isCleanedUp = false;
    this.gesture = createIdleGesture();
    this.activePointerId = null;

    const initialState = useGuardianPreviewStore.getState();
    this.guardianVisualX = initialState.guardianWorldX;
    this.guardianVisualY = initialState.guardianWorldY;
    this.lastReactionNonce = initialState.guardianReactionNonce;

    const cam = this.cameras.main;
    cam.setBounds(0, 0, GUARDIAN_WORLD_WIDTH, GUARDIAN_WORLD_HEIGHT);
    const startZoom = Math.max(this.getMinZoom(), this.scale.width < 820 ? 0.78 : 0.94);
    cam.setZoom(startZoom);
    cam.centerOn(540, 480);
    this.clampCameraScroll();

    // 1. Seamless 2×2 Mirrored Hand-Painted Isometric Terrain across 2800 × 1760
    const tileW = GUARDIAN_WORLD_WIDTH / 2;
    const tileH = GUARDIAN_WORLD_HEIGHT / 2;
    const scaleX = (tileW + 8) / 1280;
    const scaleY = (tileH + 8) / 720;
    this.terrainRestoredTiles = [];

    for (let row = 0; row < 2; row += 1) {
      for (let col = 0; col < 2; col += 1) {
        const cx = col * tileW + tileW / 2;
        const cy = row * tileH + tileH / 2;
        const flipX = col === 1;
        const flipY = row === 1;

        this.add
          .image(cx, cy, 'terrain_damaged')
          .setOrigin(0.5)
          .setScale(scaleX, scaleY)
          .setFlip(flipX, flipY)
          .setDepth(1);

        const restored = this.add
          .image(cx, cy, 'terrain_restored')
          .setOrigin(0.5)
          .setScale(scaleX, scaleY)
          .setFlip(flipX, flipY)
          .setDepth(2);
        this.terrainRestoredTiles.push(restored);
      }
    }

    // 2. Layered Woodland World Graphics
    this.trailGraphics = this.add.graphics().setDepth(4);
    this.shadowGraphics = this.add.graphics().setDepth(6);
    this.plotGraphics = this.add.graphics().setDepth(9);

    // 3. Static Woodland Buildings & Props in Forest Edge
    this.nurseryImg = this.add
      .image(NURSERY_POS.x, NURSERY_POS.y, 'nursery_stand')
      .setOrigin(0.5, 0.85)
      .setScale(0.45)
      .setDepth(Math.round(NURSERY_POS.y));
    this.outpostDamagedImg = this.add
      .image(OUTPOST_POS.x, OUTPOST_POS.y, 'outpost_damaged')
      .setOrigin(0.5, 0.86)
      .setScale(0.55)
      .setDepth(Math.round(OUTPOST_POS.y));
    this.outpostRestoredImg = this.add
      .image(OUTPOST_POS.x, OUTPOST_POS.y, 'outpost_restored')
      .setOrigin(0.5, 0.86)
      .setScale(0.55)
      .setDepth(Math.round(OUTPOST_POS.y));
    this.wellImg = this.add
      .image(WELL_POS.x, WELL_POS.y, 'stone_well')
      .setOrigin(0.5, 0.86)
      .setScale(0.38)
      .setDepth(Math.round(WELL_POS.y));

    // Protected wildlife sprites
    this.turtleImg = this.add
      .image(0, 0, 'wildlife_turtle')
      .setOrigin(0.5, 0.8)
      .setScale(0.34)
      .setVisible(false);
    this.wolfImg = this.add
      .image(0, 0, 'wildlife_wolf')
      .setOrigin(0.5, 0.82)
      .setScale(0.4)
      .setVisible(false);

    // Subtle rustic wooden plaques naming all 6 connected woodland zones
    this.zonePlaques = WOODLAND_ZONES.map((zone) =>
      this.add
        .text(zone.centerX, zone.centerY - 255, zone.name, {
          fontFamily: 'system-ui, -apple-system, sans-serif',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#fef9ef',
          backgroundColor: '#254432cc',
          padding: { x: 12, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(2980),
    );

    // 4. Dynamic Actors (Guardian, Small Wildlife, Threats), Care Overlays, and Ambient FX
    this.actorGraphics = this.add.graphics().setDepth(2960);
    this.overlayGraphics = this.add.graphics().setDepth(3010);
    this.fxGraphics = this.add.graphics().setDepth(3050);

    // 5. Unified Touch-First Pointer Input (Drag-to-Pan vs Clean Tap)
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerCancel, this);
    this.input.on('wheel', this.handleWheelZoom, this);

    // 6. Selective Zustand Subscriptions
    this.unsubscribers = [
      useGuardianPreviewStore.subscribe(
        (s) => s.plantedTrees,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.clearedPlotIds,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.selectedTool,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.outpostRestored,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.reducedMotionOverride,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.avatar,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.selectedPlotId,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.threatPhase,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.activeAlert,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.stolenCases,
        () => this.renderFrame(),
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.guardianReactionNonce,
        (nonce) => {
          if (nonce !== this.lastReactionNonce) {
            this.lastReactionNonce = nonce;
            const st = useGuardianPreviewStore.getState();
            this.activeReaction = st.guardianReaction;
            this.reactionHoldSec = 1.6;
            if (this.isReducedMotion(st.reducedMotionOverride)) {
              this.guardianVisualX = st.guardianWorldX;
              this.guardianVisualY = st.guardianWorldY;
            }
            this.renderFrame();
          }
        },
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.activeModal,
        (modal) => {
          const locked = modal !== 'none';
          if (this.input) {
            this.input.enabled = !locked;
          }
          if (locked) {
            this.hoveredPlotId = null;
            this.gesture = createIdleGesture();
            this.activePointerId = null;
          }
          this.renderFrame();
        },
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.lastTapEffect,
        (effect) => {
          if (effect && effect.id !== this.lastTapEffectId) {
            this.lastTapEffectId = effect.id;
            this.playTapEffect(effect);
          }
        },
      ),
      useGuardianPreviewStore.subscribe(
        (s) => s.lastCameraCommand,
        (cmd) => {
          if (cmd && cmd.id !== this.lastCameraCommandId) {
            this.lastCameraCommandId = cmd.id;
            this.executeCameraCommand(cmd);
          }
        },
      ),
    ];

    if (this.input) {
      this.input.enabled = initialState.activeModal === 'none';
    }

    // 7. Local visual update timer (~18fps; pauses while modal open, refreshes 30s countdowns calmly under reduced motion)
    this.animTimer = this.time.addEvent({
      delay: 55,
      loop: true,
      callback: () => {
        if (this.isCleanedUp) return;
        const state = useGuardianPreviewStore.getState();
        if (state.activeModal !== 'none') return;

        if (this.isReducedMotion(state.reducedMotionOverride)) {
          this.reducedTickAccumMs += 55;
          if (this.reducedTickAccumMs >= 500) {
            this.reducedTickAccumMs = 0;
            this.renderFrame();
          }
          return;
        }

        this.timeSec += 0.055;
        this.stepGuardianMovement(state, 0.055);
        this.renderFrame();
      },
    });

    this.scale.on(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.cleanup, this);

    this.renderFrame();
  }

  private getMinZoom(): number {
    const minX = this.scale.width / GUARDIAN_WORLD_WIDTH;
    const minY = this.scale.height / GUARDIAN_WORLD_HEIGHT;
    return Math.max(0.58, minX, minY);
  }

  private isReducedMotion(override: boolean): boolean {
    return override || systemPrefersReducedMotion();
  }

  private handleResize(): void {
    if (this.isCleanedUp) return;
    const cam = this.cameras.main;
    const minZ = this.getMinZoom();
    if (cam.zoom < minZ) {
      cam.setZoom(minZ);
    }
    this.clampCameraScroll();
    this.renderFrame();
  }

  private stepGuardianMovement(
    state: ReturnType<typeof useGuardianPreviewStore.getState>,
    dtSec: number,
  ): void {
    const dx = state.guardianWorldX - this.guardianVisualX;
    const dy = state.guardianWorldY - this.guardianVisualY;
    const dist = Math.hypot(dx, dy);

    if (dist > 6) {
      const speed = Math.min(460, Math.max(210, dist * 2.4));
      const step = Math.min(dist, speed * dtSec);
      this.guardianVisualX += (dx / dist) * step;
      this.guardianVisualY += (dy / dist) * step;
      if (Math.abs(dx) > 4) {
        this.guardianFacingDir = dx >= 0 ? 1 : -1;
      }
      return;
    }

    this.guardianVisualX = state.guardianWorldX;
    this.guardianVisualY = state.guardianWorldY;
    if (this.reactionHoldSec > 0) {
      this.reactionHoldSec = Math.max(0, this.reactionHoldSec - dtSec);
      if (this.reactionHoldSec === 0 && state.threatPhase !== 'warning') {
        this.activeReaction = 'idle';
      }
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.isCleanedUp) return;
    if (useGuardianPreviewStore.getState().activeModal !== 'none') return;
    if (this.activePointerId !== null) return;

    this.activePointerId = pointer.id;
    this.gesture = beginPointerGesture(pointer.x, pointer.y);
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.isCleanedUp) return;
    if (useGuardianPreviewStore.getState().activeModal !== 'none') return;

    if (this.activePointerId === pointer.id && this.gesture.isDown) {
      const moved = movePointerGesture(this.gesture, pointer.x, pointer.y);
      this.gesture = moved.next;

      if (this.gesture.isDragging) {
        const cam = this.cameras.main;
        cam.scrollX -= moved.deltaX / cam.zoom;
        cam.scrollY -= moved.deltaY / cam.zoom;
        this.clampCameraScroll();
        this.hoveredPlotId = null;
        this.updateNearestCameraZone();
        this.renderFrame();
      }
      return;
    }

    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const hovered = this.findPlotAtWorldPoint(worldPt.x, worldPt.y);
    if (hovered !== this.hoveredPlotId) {
      this.hoveredPlotId = hovered;
      this.renderFrame();
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.isCleanedUp) return;
    if (this.activePointerId !== pointer.id) return;

    const cleanTap = isCleanTapGesture(this.gesture);
    this.gesture = createIdleGesture();
    this.activePointerId = null;

    // Panning drag MUST NEVER accidentally shovel, plant, or water!
    if (!cleanTap) return;
    if (useGuardianPreviewStore.getState().activeModal !== 'none') return;

    const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    this.handleWorldTap(worldPt.x, worldPt.y);
  }

  private handlePointerCancel(pointer: Phaser.Input.Pointer): void {
    if (this.activePointerId === pointer.id) {
      this.gesture = createIdleGesture();
      this.activePointerId = null;
    }
  }

  private handleWheelZoom(
    _pointer: Phaser.Input.Pointer,
    _currentlyOver: Phaser.GameObjects.GameObject[],
    _deltaX: number,
    deltaY: number,
  ): void {
    if (this.isCleanedUp) return;
    if (useGuardianPreviewStore.getState().activeModal !== 'none') return;

    const cam = this.cameras.main;
    const zoomStep = deltaY > 0 ? -0.08 : 0.08;
    const nextZoom = Phaser.Math.Clamp(
      cam.zoom + zoomStep,
      this.getMinZoom(),
      MAX_CAMERA_ZOOM,
    );
    cam.setZoom(nextZoom);
    this.clampCameraScroll();
    this.renderFrame();
  }

  private clampCameraScroll(): void {
    const cam = this.cameras.main;
    const viewW = cam.width / cam.zoom;
    const viewH = cam.height / cam.zoom;
    const maxScrollX = Math.max(0, GUARDIAN_WORLD_WIDTH - viewW);
    const maxScrollY = Math.max(0, GUARDIAN_WORLD_HEIGHT - viewH);
    cam.scrollX = Phaser.Math.Clamp(cam.scrollX, 0, maxScrollX);
    cam.scrollY = Phaser.Math.Clamp(cam.scrollY, 0, maxScrollY);
  }

  private updateNearestCameraZone(): void {
    const view = this.cameras.main.worldView;
    const cx = view.centerX;
    const cy = view.centerY;
    let bestZone = WOODLAND_ZONES[0];
    let bestDist = Number.POSITIVE_INFINITY;
    for (const zone of WOODLAND_ZONES) {
      const d = Math.hypot(cx - zone.centerX, cy - zone.centerY);
      if (d < bestDist) {
        bestDist = d;
        bestZone = zone;
      }
    }
    if (bestZone && useGuardianPreviewStore.getState().activeZoneId !== bestZone.id) {
      useGuardianPreviewStore.getState().setActiveZone(bestZone.id);
    }
  }

  private executeCameraCommand(cmd: PreviewCameraCommand): void {
    if (this.isCleanedUp) return;
    const cam = this.cameras.main;
    const reduced = this.isReducedMotion(
      useGuardianPreviewStore.getState().reducedMotionOverride,
    );

    switch (cmd.action) {
      case 'zoom_in':
        cam.setZoom(
          Phaser.Math.Clamp(cam.zoom + 0.16, this.getMinZoom(), MAX_CAMERA_ZOOM),
        );
        this.clampCameraScroll();
        this.renderFrame();
        break;
      case 'zoom_out':
        cam.setZoom(
          Phaser.Math.Clamp(cam.zoom - 0.16, this.getMinZoom(), MAX_CAMERA_ZOOM),
        );
        this.clampCameraScroll();
        this.renderFrame();
        break;
      case 'return_to_guardian':
        if (reduced) {
          cam.centerOn(this.guardianVisualX + 55, this.guardianVisualY + 35);
          this.clampCameraScroll();
          this.updateNearestCameraZone();
          this.renderFrame();
        } else {
          cam.pan(
            this.guardianVisualX + 55,
            this.guardianVisualY + 35,
            380,
            'Cubic.easeOut',
            true,
            (_c, progress) => {
              if (progress >= 1) this.updateNearestCameraZone();
            },
          );
        }
        break;
      case 'pan_to_point': {
        const tx = cmd.worldX ?? 540;
        const ty = cmd.worldY ?? 480;
        if (reduced) {
          cam.centerOn(tx, ty);
          this.clampCameraScroll();
          this.updateNearestCameraZone();
          this.renderFrame();
        } else {
          cam.pan(tx, ty, 420, 'Cubic.easeOut', true, (_c, progress) => {
            if (progress >= 1) this.updateNearestCameraZone();
          });
        }
        break;
      }
    }
  }

  private handleWorldTap(wx: number, wy: number): void {
    const store = useGuardianPreviewStore.getState();

    // 1. Active Ranger Alert threat beacon
    if (
      store.threatPhase === 'warning' &&
      store.activeAlert &&
      Math.hypot(wx - store.activeAlert.worldX, wy - (store.activeAlert.worldY - 14)) <=
        64
    ) {
      store.tapWarningAlert();
      return;
    }

    // 2. Active animals
    for (const pos of this.currentAnimalPositions) {
      if (Math.hypot(wx - pos.x, wy - pos.y) <= 44) {
        store.tapAnimal(pos.animal.id);
        return;
      }
    }

    // 3. Woodland Seed Nursery -> Marketplace
    if (Math.abs(wx - NURSERY_POS.x) <= 78 && Math.abs(wy - (NURSERY_POS.y - 40)) <= 65) {
      store.openModal('market');
      return;
    }

    // 4. Ranger Outpost -> Restore or Field Guide
    if (Math.abs(wx - OUTPOST_POS.x) <= 95 && Math.abs(wy - (OUTPOST_POS.y - 48)) <= 76) {
      if (!store.outpostRestored) {
        store.restoreOutpost();
      } else {
        store.openModal('field_guide', 'wildlife');
      }
      return;
    }

    // 5. All 60 organic woodland restoration spaces
    const hitPlotId = this.findPlotAtWorldPoint(wx, wy);
    if (hitPlotId) {
      store.tapPlot(hitPlotId);
    }
  }

  private findPlotAtWorldPoint(wx: number, wy: number): string | null {
    let bestId: string | null = null;
    let bestDist = Number.POSITIVE_INFINITY;

    for (const plot of PREVIEW_PLOTS) {
      const dx = Math.abs(wx - plot.worldX);
      const dy = wy - (plot.worldY - 26);
      if (dx <= 56 && Math.abs(dy) <= 68) {
        const dist = Math.hypot(wx - plot.worldX, wy - (plot.worldY - 12));
        if (dist < bestDist) {
          bestDist = dist;
          bestId = plot.id;
        }
      }
    }

    return bestId;
  }

  private playTapEffect(effect: PreviewTapEffect): void {
    if (this.isCleanedUp) return;
    const state = useGuardianPreviewStore.getState();
    const reduced = this.isReducedMotion(state.reducedMotionOverride);

    spawnTapFeedback(
      this,
      effect.worldX,
      effect.worldY,
      effect.label,
      effect.kind,
      reduced,
    );
    spawnActionBurstParticles(this, effect.worldX, effect.worldY, effect.kind, reduced);

    if (
      effect.kind === 'dig' ||
      effect.kind === 'plant' ||
      effect.kind === 'water' ||
      effect.kind === 'grow'
    ) {
      playPreviewSoundEffect(effect.kind, state.soundEnabled);
    }

    // Soft tree bounce on watering / planting / stage-up
    if (
      !reduced &&
      effect.plotId &&
      (effect.kind === 'water' || effect.kind === 'grow' || effect.kind === 'plant')
    ) {
      const plotId = effect.plotId;
      const bounceState = { scale: effect.kind === 'grow' ? 1.18 : 1.11 };
      this.treeBounceScales.set(plotId, bounceState.scale);
      this.tweens.add({
        targets: bounceState,
        scale: 1,
        duration: 280,
        ease: 'Back.easeOut',
        onUpdate: () => {
          this.treeBounceScales.set(plotId, bounceState.scale);
        },
        onComplete: () => {
          this.treeBounceScales.delete(plotId);
        },
      });
    }
  }

  private getTreeTextureAndTint(speciesId: PreviewSpeciesId): {
    key: 'tree_serviceberry' | 'tree_white_oak';
    tint: number;
    widthMult: number;
    heightMult: number;
  } {
    switch (speciesId) {
      case 'serviceberry':
        return {
          key: 'tree_serviceberry',
          tint: 0xffffff,
          widthMult: 0.94,
          heightMult: 0.92,
        };
      case 'paper_birch':
        return {
          key: 'tree_white_oak',
          tint: 0xeaffc2,
          widthMult: 0.82,
          heightMult: 1.04,
        };
      case 'white_oak':
        return {
          key: 'tree_white_oak',
          tint: 0xffffff,
          widthMult: 1.08,
          heightMult: 1.02,
        };
      case 'sugar_maple':
        return {
          key: 'tree_white_oak',
          tint: 0xffe29c,
          widthMult: 1.04,
          heightMult: 1.0,
        };
      case 'black_cherry':
        return {
          key: 'tree_serviceberry',
          tint: 0xffd6e0,
          widthMult: 0.98,
          heightMult: 0.98,
        };
      case 'eastern_red_cedar':
        return {
          key: 'tree_white_oak',
          tint: 0x9ce2cc,
          widthMult: 0.78,
          heightMult: 1.14,
        };
      case 'american_chestnut':
        return {
          key: 'tree_white_oak',
          tint: 0xfff3b8,
          widthMult: 1.24,
          heightMult: 1.18,
        };
      case 'eastern_hemlock':
        return {
          key: 'tree_serviceberry',
          tint: 0xbefae2,
          widthMult: 1.12,
          heightMult: 1.22,
        };
    }
  }

  private renderFrame(): void {
    if (
      this.isCleanedUp ||
      !this.nurseryImg ||
      !this.outpostDamagedImg ||
      !this.outpostRestoredImg ||
      !this.wellImg ||
      !this.turtleImg ||
      !this.wolfImg ||
      !this.trailGraphics ||
      !this.shadowGraphics ||
      !this.plotGraphics ||
      !this.actorGraphics ||
      !this.overlayGraphics ||
      !this.fxGraphics
    ) {
      return;
    }

    const nowMs = Date.now();
    const state = useGuardianPreviewStore.getState();
    const metrics = derivePreviewMetrics(state);
    const reduced = this.isReducedMotion(state.reducedMotionOverride);
    const view = this.cameras.main.worldView;

    // 1. Cross-fade terrain tiles smoothly from damaged -> restored
    for (const tile of this.terrainRestoredTiles) {
      tile.setAlpha(metrics.lushness);
    }

    // 2. Outpost damaged vs restored
    const showRestoredOutpost = state.outpostRestored || metrics.lushness >= 0.28;
    this.outpostDamagedImg.setVisible(!showRestoredOutpost);
    this.outpostRestoredImg.setVisible(showRestoredOutpost);

    // 3. Connected 6-Zone Woodland Environment
    this.trailGraphics.clear();
    drawLandscapeWoodlandWorld(this.trailGraphics, {
      lushness: metrics.lushness,
      outpostRestored: showRestoredOutpost,
      timeSec: this.timeSec,
      reducedMotion: reduced,
    });

    // Update zone plaque restoration counts
    for (let i = 0; i < this.zonePlaques.length; i += 1) {
      const plaque = this.zonePlaques[i];
      const zone = WOODLAND_ZONES[i];
      const summary = metrics.zoneSummaries[i];
      if (!plaque || !zone || !summary) continue;
      plaque.setText(
        `${zone.name} • ${summary.plantedCount}/10 trees${summary.badgeEarned ? ' ★' : ''}`,
      );
    }

    // 4. Contact shadows beneath buildings & props
    this.shadowGraphics.clear();
    this.shadowGraphics.fillStyle(0x142416, 0.28);
    this.shadowGraphics.fillEllipse(NURSERY_POS.x + 5, NURSERY_POS.y - 4, 140, 48);
    this.shadowGraphics.fillEllipse(OUTPOST_POS.x + 6, OUTPOST_POS.y - 4, 194, 64);
    this.shadowGraphics.fillEllipse(WELL_POS.x + 3, WELL_POS.y - 2, 74, 28);

    // 5. All 60 organic woodland spaces
    this.plotGraphics.clear();
    drawLandscapeRestorationSpaces(this.plotGraphics, {
      plots: PREVIEW_PLOTS,
      clearedPlotIds: state.clearedPlotIds,
      plantedTrees: state.plantedTrees,
      selectedTool: state.selectedTool,
      selectedPlotId: state.selectedPlotId,
      hoveredPlotId: this.hoveredPlotId,
      nowMs,
      timeSec: this.timeSec,
      reducedMotion: reduced,
    });

    // 6. Object-pooled 5-Stage Tree Sprites + Circular Countdown & Care Labels
    const activePlotIds = new Set(state.plantedTrees.map((t) => t.plotId));
    for (const [plotId, sprite] of this.treeSprites.entries()) {
      if (!activePlotIds.has(plotId)) {
        sprite.destroy();
        this.treeSprites.delete(plotId);
      }
    }
    for (const [plotId, txt] of this.countdownLabels.entries()) {
      if (!activePlotIds.has(plotId)) {
        txt.destroy();
        this.countdownLabels.delete(plotId);
      }
    }
    for (const [plotId, txt] of this.careCountLabels.entries()) {
      if (!activePlotIds.has(plotId)) {
        txt.destroy();
        this.careCountLabels.delete(plotId);
      }
    }

    const stageScaleMultipliers: Record<1 | 2 | 3 | 4 | 5, number> = {
      1: 0.16,
      2: 0.24,
      3: 0.32,
      4: 0.4,
      5: 0.49,
    };

    for (const tree of state.plantedTrees) {
      const plot = PREVIEW_PLOTS_BY_ID[tree.plotId];
      const spec = PREVIEW_SEEDS_BY_ID[tree.speciesId];
      if (!plot || !spec) continue;

      const px = plot.worldX;
      const py = plot.worldY;
      const stage = derivePreviewStage(tree.waterings);
      const { key, tint, widthMult, heightMult } = this.getTreeTextureAndTint(
        tree.speciesId,
      );

      const specialBoost = spec.category === 'special' && stage >= 4 ? 1.12 : 1;
      const shadowR = (20 + stage * 12) * plot.scale * specialBoost;

      if (spec.category === 'special' && stage >= 4 && !tree.rescuePending) {
        this.shadowGraphics.fillStyle(0xffd166, 0.34);
        this.shadowGraphics.fillEllipse(px, py + 2, shadowR * 2.5, shadowR * 1.2);
      }
      this.shadowGraphics.fillStyle(0x132215, 0.3);
      this.shadowGraphics.fillEllipse(px + 4, py + 3, shadowR * 2, shadowR * 0.9);

      let sprite = this.treeSprites.get(tree.plotId);
      if (!sprite) {
        sprite = this.add.image(px, py + 3, key).setOrigin(0.5, 0.9);
        this.treeSprites.set(tree.plotId, sprite);
      } else if (sprite.texture.key !== key) {
        sprite.setTexture(key);
      }

      const baseScale = stageScaleMultipliers[stage] * plot.scale * specialBoost;
      const bounce = this.treeBounceScales.get(tree.plotId) ?? 1;
      const windSway = reduced
        ? 0
        : Math.sin(this.timeSec * 1.85 + plot.index * 1.1) * 0.016;

      sprite
        .setPosition(px, py + 3)
        .setScale(
          baseScale * widthMult * (1 + windSway),
          baseScale * heightMult * (1 - windSway * 0.6) * bounce,
        )
        .setTint(tree.rescuePending ? 0xf5d0a9 : tint)
        .setDepth(Math.round(py) + 12);

      // Pooled 30-second countdown label beneath circular countdown medallion
      const remainingMs = getWaterCooldownRemainingMs(tree, nowMs);
      const showCountdown =
        tree.waterings < PREVIEW_MAX_WATERINGS &&
        !tree.rescuePending &&
        !isTreeWaterReady(tree, nowMs) &&
        remainingMs > 0;

      let cdText = this.countdownLabels.get(tree.plotId);
      if (showCountdown) {
        const secs = Math.ceil(remainingMs / 1000);
        const bubbleY = py - (34 + stage * 14) * plot.scale;
        if (!cdText) {
          cdText = this.add
            .text(px, bubbleY + 26, `${secs}s`, {
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: '12px',
              fontStyle: 'bold',
              color: '#0f2d3e',
              backgroundColor: '#faf6eef5',
              padding: { x: 6, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(3025);
          this.countdownLabels.set(tree.plotId, cdText);
        } else {
          cdText
            .setPosition(px, bubbleY + 26)
            .setText(`${secs}s`)
            .setVisible(true);
        }
      } else if (cdText) {
        cdText.setVisible(false);
      }

      // Compact care count pill (`12 / 25`) when selected or freshly watered
      const showCarePill =
        state.selectedPlotId === tree.plotId ||
        (tree.lastWateredAtMs !== null && nowMs - tree.lastWateredAtMs < 5_000);
      let careText = this.careCountLabels.get(tree.plotId);
      if (showCarePill) {
        const labelStr =
          tree.waterings >= PREVIEW_MAX_WATERINGS
            ? '★ Mature (25/25)'
            : `${tree.waterings} / ${PREVIEW_MAX_WATERINGS}`;
        if (!careText) {
          careText = this.add
            .text(px, py + 31 * plot.scale, labelStr, {
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: '11px',
              fontStyle: 'bold',
              color: '#ffffff',
              backgroundColor: '#1f4e37e6',
              padding: { x: 6, y: 2 },
            })
            .setOrigin(0.5)
            .setDepth(3024);
          this.careCountLabels.set(tree.plotId, careText);
        } else {
          careText
            .setPosition(px, py + 31 * plot.scale)
            .setText(labelStr)
            .setVisible(true);
        }
      } else if (careText) {
        careText.setVisible(false);
      }
    }

    // 7. Living Wildlife Placement across Habitat Zones
    const animalPositions = computeAnimalPositions({
      timeSec: this.timeSec,
      reducedMotion: reduced,
      activeAnimalIds: metrics.activeAnimals,
    });
    this.currentAnimalPositions = animalPositions;

    let turtleVisible = false;
    let wolfVisible = false;
    const vectorAnimals: RenderedAnimalPosition[] = [];

    for (const pos of animalPositions) {
      if (pos.animal.id === 'eastern_box_turtle') {
        turtleVisible = true;
        this.shadowGraphics.fillStyle(0x132215, 0.28);
        this.shadowGraphics.fillEllipse(pos.x, pos.y + 4, 44, 17);
        this.turtleImg
          .setPosition(pos.x, pos.y + 6)
          .setDepth(Math.round(pos.y) + 14)
          .setVisible(true);
      } else if (pos.animal.id === 'red_wolf') {
        wolfVisible = true;
        this.shadowGraphics.fillStyle(0x132215, 0.28);
        this.shadowGraphics.fillEllipse(pos.x, pos.y + 6, 58, 22);
        this.wolfImg
          .setPosition(pos.x, pos.y + 8)
          .setDepth(Math.round(pos.y) + 14)
          .setVisible(true);
      } else {
        vectorAnimals.push(pos);
      }
    }
    if (!turtleVisible) this.turtleImg.setVisible(false);
    if (!wolfVisible) this.wolfImg.setVisible(false);

    // 8. Small Wildlife, Expressive Young Forest Guardian & Active Ranger Alert Threat
    this.actorGraphics.clear();
    renderAnimals(this.actorGraphics, vectorAnimals, this.timeSec, reduced);

    const isMoving =
      Math.hypot(
        state.guardianWorldX - this.guardianVisualX,
        state.guardianWorldY - this.guardianVisualY,
      ) > 8;
    const effectiveReaction: GuardianReactionKind =
      state.threatPhase === 'warning'
        ? 'alert'
        : isMoving
          ? 'walking'
          : this.activeReaction;

    renderForestGuardian(this.actorGraphics, {
      x: this.guardianVisualX,
      y: this.guardianVisualY,
      avatar: state.avatar,
      reaction: effectiveReaction,
      facingDir: this.guardianFacingDir,
      timeSec: this.timeSec,
      reducedMotion: reduced,
    });

    if (state.activeAlert) {
      renderThreatOverlay(this.actorGraphics, {
        worldX: state.activeAlert.worldX,
        worldY: state.activeAlert.worldY,
        threatKind: state.activeAlert.threatKind,
        timeSec: this.timeSec,
        reducedMotion: reduced,
        threatPhase: state.threatPhase,
      });
    }

    // 9. Floating Water-Ready Prompts, Circular 30s Countdowns & Sunbeams
    this.overlayGraphics.clear();
    drawTreeCareOverlaysAndSunbeams(this.overlayGraphics, {
      viewLeft: view.x,
      viewTop: view.y,
      viewWidth: view.width,
      viewHeight: view.height,
      lushness: metrics.lushness,
      nowMs,
      timeSec: this.timeSec,
      reducedMotion: reduced,
      plotsById: PREVIEW_PLOTS_BY_ID,
      plantedTrees: state.plantedTrees,
    });

    // 10. Ambient Leaves, Fireflies & Sanctuary Sparkles inside active viewport
    this.fxGraphics.clear();
    renderAmbientForestParticles(this.fxGraphics, {
      viewLeft: view.x,
      viewTop: view.y,
      viewWidth: view.width,
      viewHeight: view.height,
      lushness: metrics.lushness,
      timeSec: this.timeSec,
      reducedMotion: reduced,
    });
  }

  private cleanup(): void {
    if (this.isCleanedUp) return;
    this.isCleanedUp = true;

    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];

    if (this.animTimer) {
      this.animTimer.remove(false);
      this.animTimer = null;
    }

    this.input.off('pointerdown', this.handlePointerDown, this);
    this.input.off('pointermove', this.handlePointerMove, this);
    this.input.off('pointerup', this.handlePointerUp, this);
    this.input.off('pointerupoutside', this.handlePointerCancel, this);
    this.input.off('wheel', this.handleWheelZoom, this);

    this.scale.off(Phaser.Scale.Events.RESIZE, this.handleResize, this);
    this.tweens.killAll();

    for (const sprite of this.treeSprites.values()) sprite.destroy();
    this.treeSprites.clear();

    for (const txt of this.countdownLabels.values()) txt.destroy();
    this.countdownLabels.clear();

    for (const txt of this.careCountLabels.values()) txt.destroy();
    this.careCountLabels.clear();

    for (const plaque of this.zonePlaques) plaque.destroy();
    this.zonePlaques = [];

    this.treeBounceScales.clear();
  }
}
