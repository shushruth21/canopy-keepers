import type Phaser from 'phaser';
import {
  derivePreviewStage,
  PREVIEW_MAX_WATERINGS,
  PREVIEW_SEEDS_BY_ID,
  type PreviewPlotNode,
} from '../../../preview/guardianPreviewData';
import {
  isTreeWaterReady,
  type PreviewPlantedTree,
} from '../../../preview/guardianPreviewStore';
import { renderTreeGrowthStage } from './GrowthStageRenderer';

export interface TreeLayerContext {
  readonly nowMs: number;
  readonly timeSec: number;
  readonly reducedMotion: boolean;
  readonly plotsById: Readonly<Record<string, PreviewPlotNode>>;
  readonly plantedTrees: readonly PreviewPlantedTree[];
}

/**
 * Renders all planted trees sorted back-to-front by Y for true 2.5D overlap depth,
 * plus visible tap-ready water-drop bubbles (💧) on thirsty trees and calm Rescue Pending badges.
 */
export function renderPlantedTrees(
  g: Phaser.GameObjects.Graphics,
  ctx: TreeLayerContext,
): void {
  const { nowMs, timeSec, reducedMotion, plotsById, plantedTrees } = ctx;

  // Depth-sort by plot worldY so foreground trees overlap background trunks naturally
  const sorted = [...plantedTrees].sort((a, b) => {
    const pa = plotsById[a.plotId];
    const pb = plotsById[b.plotId];
    return (pa?.worldY ?? 0) - (pb?.worldY ?? 0);
  });

  for (const tree of sorted) {
    const plot = plotsById[tree.plotId];
    const spec = PREVIEW_SEEDS_BY_ID[tree.speciesId];
    if (!plot || !spec) continue;

    const px = plot.worldX;
    const py = plot.worldY;
    const stage = derivePreviewStage(tree.waterings);
    const swayPx = reducedMotion
      ? 0
      : Math.sin(timeSec * 1.9 + plot.index * 0.9) * (1.5 + stage * 0.45);

    renderTreeGrowthStage(g, {
      px,
      py,
      scale: plot.scale,
      spec,
      stage,
      swayPx,
      rescuePending: tree.rescuePending,
    });

    // Calm non-punitive Rescue Pending ribbon aura
    if (tree.rescuePending) {
      const pulse = reducedMotion ? 0.85 : 0.65 + Math.sin(timeSec * 4) * 0.25;
      g.lineStyle(3, 0xf59e0b, pulse);
      g.strokeCircle(px, py - 24 * plot.scale, 28 * plot.scale);
      // Small amber shield badge above crown
      g.fillStyle(0xfef3c7, 0.96);
      g.fillRoundedRect(px - 14, py - 74 * plot.scale, 28, 22, 7);
      g.lineStyle(2, 0xd97706, 1);
      g.strokeRoundedRect(px - 14, py - 74 * plot.scale, 28, 22, 7);
      g.fillStyle(0xd97706, 1);
      g.fillCircle(px, py - 63 * plot.scale, 5);
      continue;
    }

    // Visible floating Water-Drop Prompt Bubble for thirsty trees (< 25 waterings)
    if (tree.waterings < PREVIEW_MAX_WATERINGS && isTreeWaterReady(tree, nowMs)) {
      const bob = reducedMotion ? 0 : Math.sin(timeSec * 3.5 + plot.index) * 3.5;
      const bubbleY = py - (28 + stage * 11) * plot.scale + bob;

      // Soft pill shadow + crisp cream touch bubble
      g.fillStyle(0x16271d, 0.2);
      g.fillCircle(px + 1, bubbleY + 2, 15);
      g.fillStyle(0xfaf6ee, 0.96);
      g.fillCircle(px, bubbleY, 14);
      g.lineStyle(2.2, 0x2a8ab8, 1);
      g.strokeCircle(px, bubbleY, 14);

      // Stylized bright turquoise water droplet icon inside bubble
      g.fillStyle(0x2a8ab8, 1);
      g.fillCircle(px, bubbleY + 2.5, 5.5);
      g.fillTriangle(px, bubbleY - 7, px - 5.2, bubbleY + 2, px + 5.2, bubbleY + 2);
      g.fillStyle(0xa8e6ff, 0.85);
      g.fillCircle(px - 1.8, bubbleY + 1.5, 1.8);

      // Compact care progress bar directly beneath plot
      const barW = 42 * plot.scale;
      const barX = px - barW / 2;
      const barY = py + 15 * plot.scale;
      const progress = Math.min(1, tree.waterings / PREVIEW_MAX_WATERINGS);

      g.fillStyle(0x1f2d24, 0.55);
      g.fillRoundedRect(barX, barY, barW, 5.5, 3);
      g.fillStyle(0x52b788, 1);
      g.fillRoundedRect(barX, barY, Math.max(4, barW * progress), 5.5, 3);
    }
  }
}
