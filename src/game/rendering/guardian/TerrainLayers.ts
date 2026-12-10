import type Phaser from 'phaser';
import type { PreviewPlotNode } from '../../../preview/guardianPreviewData';
import { lerpColor } from './colorUtils';

export interface TerrainRenderContext {
  readonly width: number;
  readonly height: number;
  readonly lushness: number;
  readonly timeSec: number;
  readonly reducedMotion: boolean;
  readonly plots: readonly PreviewPlotNode[];
  readonly clearedLitterIds: readonly string[];
  readonly plantedPlotIds: ReadonlySet<string>;
  readonly selectedPlotId: string | null;
  readonly hoveredPlotId: string | null;
}

/**
 * Renders the multi-layer 2.5D terrain:
 * - Rolling sunlit meadow terraces
 * - Winding brook (dull silty gray-brown -> sparkling turquoise stream with foam ripples)
 * - Mossy rocks, foreground grass tufts, bushes, and wildflower patches
 * - Tree stumps, clearable litter piles, and contoured soil plots with depth shadows
 */
export function renderTerrainLayers(
  g: Phaser.GameObjects.Graphics,
  ctx: TerrainRenderContext,
): void {
  const {
    width,
    height,
    lushness,
    timeSec,
    reducedMotion,
    plots,
    clearedLitterIds,
    plantedPlotIds,
    selectedPlotId,
    hoveredPlotId,
  } = ctx;

  const groundTop = height * 0.4;
  const meadowBack = lerpColor(0x9a927e, 0x5ca05f, lushness);
  const meadowMid = lerpColor(0xa89b82, 0x6fb564, lushness);
  const meadowFront = lerpColor(0x8e836e, 0x4f8f4e, lushness);

  // 1. Multi-layered 2.5D Meadow Ground
  g.fillStyle(meadowBack, 1);
  g.fillRect(0, groundTop, width, height - groundTop);

  // Gentle warm sunlight contour patches across midground
  g.fillStyle(meadowMid, 0.92);
  g.fillEllipse(width * 0.25, height * 0.6, width * 0.62, height * 0.36);
  g.fillEllipse(width * 0.78, height * 0.63, width * 0.58, height * 0.34);

  // Foreground lush terrace band
  g.fillStyle(meadowFront, 0.85);
  g.fillEllipse(width * 0.5, height * 0.96, width * 1.25, height * 0.34);

  // 2. Winding 2.5D Stream (two smooth overlapping passes: sandy banks first, then continuous water)
  const bankColor = lerpColor(0x8a7e67, 0xc4b082, lushness);
  const waterDeep = lerpColor(0x6d7066, 0x2689b8, lushness);
  const waterMid = lerpColor(0x7c8075, 0x39a4d1, lushness);
  const waterShine = lerpColor(0x8a8f85, 0x9ce3fa, lushness);

  const streamSteps = 68;
  const streamPts: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (let i = 0; i < streamSteps; i += 1) {
    const t = i / (streamSteps - 1);
    const sy = groundTop + 6 + t * (height - groundTop + 10);
    const sx = width * (0.58 - t * 0.06 + Math.sin(t * Math.PI * 1.8) * 0.042);
    const streamW = 16 + t * 56;
    streamPts.push({ x: sx, y: sy, w: streamW, h: 12 + t * 10 });
  }

  // Pass 1: Continuous warm sandy banks
  g.fillStyle(bankColor, 0.72);
  for (const pt of streamPts) {
    g.fillEllipse(pt.x, pt.y, pt.w + 14, pt.h + 8);
  }

  // Pass 2: Deep continuous brook channel
  g.fillStyle(waterDeep, 1);
  for (const pt of streamPts) {
    g.fillEllipse(pt.x, pt.y, pt.w, pt.h);
  }

  // Pass 3: Brighter sunlit center current
  g.fillStyle(waterMid, 0.75);
  for (const pt of streamPts) {
    g.fillEllipse(pt.x, pt.y, pt.w * 0.62, pt.h * 0.72);
  }

  // Pass 4: Sparse gentle animated water shimmer highlights
  if (lushness > 0.15) {
    for (let i = 4; i < streamPts.length; i += 6) {
      const pt = streamPts[i];
      if (!pt) continue;
      const shimmerShift = reducedMotion ? 0 : Math.sin(timeSec * 2.2 + i * 0.7) * 4;
      g.fillStyle(waterShine, 0.35 + lushness * 0.42);
      g.fillEllipse(pt.x + shimmerShift, pt.y, pt.w * 0.36, 3);
    }
  }

  // Smooth river rocks along banks
  const rockPositions = [
    { nx: 0.54, ny: 0.5, r: 7 },
    { nx: 0.63, ny: 0.63, r: 9 },
    { nx: 0.47, ny: 0.72, r: 10 },
    { nx: 0.61, ny: 0.83, r: 11 },
  ];
  for (const rock of rockPositions) {
    const rx = width * rock.nx;
    const ry = height * rock.ny;
    g.fillStyle(0x203025, 0.22);
    g.fillEllipse(rx + 2, ry + 4, rock.r * 2.1, rock.r * 0.9);
    g.fillStyle(lerpColor(0x888782, 0x9aa49e, lushness), 1);
    g.fillEllipse(rx, ry, rock.r * 1.9, rock.r * 1.15);
    g.fillStyle(0xdbe3de, 0.35);
    g.fillEllipse(rx - 2, ry - 2, rock.r * 0.9, rock.r * 0.45);
  }

  // 3. Decorative Perimeter Bushes, Grass Tufts & Wildflowers (scale with lushness)
  const grassCount = Math.floor(12 + lushness * 34);
  const grassColor = lerpColor(0x7c7b62, 0x2f7d49, lushness);
  g.lineStyle(2, grassColor, 0.85);
  for (let i = 0; i < grassCount; i += 1) {
    const gx = width * (((i * 0.173 + 0.04) % 0.94) + 0.03);
    const gy = height * (0.46 + ((i * 0.29) % 0.44));
    const sway = reducedMotion ? 0 : Math.sin(timeSec * 1.8 + i) * 1.8;
    g.beginPath();
    g.moveTo(gx, gy);
    g.lineTo(gx - 3 + sway, gy - 8);
    g.moveTo(gx + 2, gy);
    g.lineTo(gx + 5 + sway, gy - 9);
    g.strokePath();
  }

  // Lush wildflower clusters bloom once lushness >= 0.25
  if (lushness >= 0.2) {
    const flowerColors = [0xffe066, 0xff9eb5, 0xffffff, 0xa8d8ff, 0xf7b267];
    const flowerCount = Math.floor((lushness - 0.15) * 44);
    for (let i = 0; i < flowerCount; i += 1) {
      const fx = width * (((i * 0.237 + 0.06) % 0.9) + 0.05);
      const fy = height * (0.48 + ((i * 0.31) % 0.42));
      // Keep flowers out of direct stream center
      if (Math.abs(fx - width * 0.56) < 28) continue;
      const color = flowerColors[i % flowerColors.length] ?? 0xffe066;
      g.fillStyle(color, 0.92);
      g.fillCircle(fx, fy, 2.8);
      g.fillStyle(0xf59e0b, 0.85);
      g.fillCircle(fx, fy, 1.1);
    }
  }

  // Cozy foreground corner shrubs for 2.5D vignette framing
  if (lushness > 0.25) {
    const bushAlpha = Math.min(0.95, lushness * 1.1);
    const corners = [
      { x: width * 0.04, y: height * 0.92, s: 1.1 },
      { x: width * 0.95, y: height * 0.91, s: 1.15 },
      { x: width * 0.03, y: height * 0.54, s: 0.78 },
      { x: width * 0.97, y: height * 0.55, s: 0.8 },
    ];
    for (const b of corners) {
      g.fillStyle(0x215c3d, bushAlpha);
      g.fillCircle(b.x, b.y, 24 * b.s);
      g.fillStyle(0x3b8c57, bushAlpha);
      g.fillCircle(b.x - 10 * b.s, b.y - 6 * b.s, 17 * b.s);
      g.fillCircle(b.x + 12 * b.s, b.y - 4 * b.s, 16 * b.s);
    }
  }

  // 4. Interactive 2.5D Soil Plots, Old Stumps & Clearable Litter Piles
  const clearedSet = new Set(clearedLitterIds);

  for (const plot of plots) {
    const px = plot.worldX;
    const py = plot.worldY;
    const s = plot.scale;
    const isPlanted = plantedPlotIds.has(plot.id);
    const isLitter = Boolean(plot.obstacle === 'fallen_wood' && !clearedSet.has(plot.id));
    const isSelected = selectedPlotId === plot.id;
    const isHovered = hoveredPlotId === plot.id;

    // Soft cast shadow beneath mound
    g.fillStyle(0x1b2c20, 0.2);
    g.fillEllipse(px, py + 7 * s, 58 * s, 24 * s);

    // Selection / hover golden touch halo
    if (isSelected || isHovered) {
      g.lineStyle(3, isSelected ? 0xffd166 : 0xffffff, isSelected ? 0.98 : 0.75);
      g.strokeEllipse(px, py + 4 * s, 64 * s, 28 * s);
    }

    // Terraced soil ellipse
    const soilFill = lerpColor(0x85745d, 0x694e38, lushness);

    g.fillStyle(soilFill, 0.96);
    g.fillEllipse(px, py + 4 * s, 52 * s, 21 * s);

    // Inner sunlit earth highlight
    g.fillStyle(0xb99d7d, 0.25);
    g.fillEllipse(px - 3 * s, py + 2 * s, 34 * s, 11 * s);

    if (isLitter) {
      // Clearable litter pile with warm coral warning outline
      g.lineStyle(2.5, 0xe05d3a, 0.95);
      g.strokeEllipse(px, py + 4 * s, 56 * s, 24 * s);

      // Stylized bottle, crumpled paper & tin can
      g.fillStyle(0xe2e8f0, 0.96);
      g.fillRoundedRect(px - 14 * s, py - 8 * s, 11 * s, 15 * s, 3);
      g.fillStyle(0xe05d3a, 0.96);
      g.fillRoundedRect(px - 11 * s, py - 11 * s, 5 * s, 4 * s, 1);

      g.fillStyle(0xf59e0b, 0.95);
      g.fillTriangle(
        px + 2 * s,
        py + 6 * s,
        px + 16 * s,
        py + 5 * s,
        px + 9 * s,
        py - 8 * s,
      );
      g.fillStyle(0xcbd5e1, 0.95);
      g.fillCircle(px - 1 * s, py + 5 * s, 5 * s);
    } else if (!isPlanted && plot.obstacle === 'stump' && lushness < 0.45) {
      // Old weathered tree stump symbolizing barren damaged woods (replaced automatically when planted)
      g.fillStyle(0x6e523c, 1);
      g.fillRoundedRect(px - 10 * s, py - 7 * s, 20 * s, 13 * s, 4);
      g.fillStyle(0xc4a482, 1);
      g.fillEllipse(px, py - 6 * s, 20 * s, 8 * s);
      g.lineStyle(1, 0x85644a, 0.7);
      g.strokeEllipse(px, py - 6 * s, 12 * s, 4.5 * s);
    } else if (!isPlanted) {
      // Inviting sunlit planting rim
      g.lineStyle(2, 0xf7e7be, 0.82);
      g.strokeEllipse(px, py + 4 * s, 50 * s, 20 * s);
    }
  }
}
