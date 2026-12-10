import type Phaser from 'phaser';
import type {
  PreviewGrowthStage,
  PreviewSeedSpec,
} from '../../../preview/guardianPreviewData';

export interface DrawStageTreeParams {
  readonly px: number;
  readonly py: number;
  readonly scale: number;
  readonly spec: PreviewSeedSpec;
  readonly stage: PreviewGrowthStage;
  readonly swayPx: number;
  readonly rescuePending: boolean;
}

/**
 * Draws original layered 2.5D trees across all 5 growth stages:
 * 1: Seedling | 2: Sprout | 3: Sapling | 4: Young Tree | 5: Mature Tree
 * Includes soft cast shadows, textured trunks, layered canopy clusters with golden rim-light,
 * and luminous blossoms/aura for Special Habitat Trees.
 */
export function renderTreeGrowthStage(
  g: Phaser.GameObjects.Graphics,
  params: DrawStageTreeParams,
): void {
  const { px, py, scale: s, spec, stage, swayPx, rescuePending } = params;
  const isSpecial = spec.category === 'special';

  // Soft cast shadow scaling with canopy stage
  const shadowW = (20 + stage * 12) * s;
  const shadowH = (9 + stage * 4.5) * s;
  g.fillStyle(0x16271d, 0.25);
  g.fillEllipse(px + 3 * s, py + 6 * s, shadowW, shadowH);

  // Subtle golden sanctuary ground halo for mature Special Habitat Trees
  if (isSpecial && stage >= 4 && !rescuePending) {
    g.fillStyle(0xffd166, stage === 5 ? 0.24 : 0.14);
    g.fillEllipse(px, py + 5 * s, shadowW * 1.25, shadowH * 1.25);
  }

  // Stage 1: Seedling (0–4 waterings)
  if (stage === 1) {
    g.fillStyle(0x523b28, 1);
    g.fillEllipse(px, py + 4 * s, 22 * s, 10 * s);
    g.lineStyle(2.5 * s, 0x4f8c4e, 1);
    g.beginPath();
    g.moveTo(px, py + 3 * s);
    g.lineTo(px + swayPx * 0.25, py - 9 * s);
    g.strokePath();
    g.fillStyle(spec.highlightColor, 1);
    g.fillEllipse(px - 5 * s + swayPx * 0.25, py - 8 * s, 9 * s, 5 * s);
    g.fillEllipse(px + 5 * s + swayPx * 0.25, py - 9 * s, 9 * s, 5 * s);
    return;
  }

  // Stage 2: Sprout (5–9 waterings)
  if (stage === 2) {
    g.fillStyle(spec.trunkColor, 1);
    g.fillRoundedRect(px - 2.5 * s, py - 15 * s, 5 * s, 20 * s, 2);
    g.fillStyle(spec.canopyColor, 1);
    g.fillCircle(px - 8 * s + swayPx * 0.4, py - 15 * s, 9 * s);
    g.fillCircle(px + 8 * s + swayPx * 0.4, py - 16 * s, 9 * s);
    g.fillStyle(spec.highlightColor, 1);
    g.fillCircle(px + swayPx * 0.45, py - 22 * s, 10 * s);
    return;
  }

  // Stage 3: Sapling (10–14 waterings)
  if (stage === 3) {
    const trunkH = 28 * s;
    drawTrunk(g, px, py, 6.5 * s, trunkH, spec);
    const cy = py - trunkH;
    g.fillStyle(spec.canopyColor, 1);
    g.fillCircle(px - 13 * s + swayPx * 0.6, cy + 2 * s, 13 * s);
    g.fillCircle(px + 13 * s + swayPx * 0.6, cy + 2 * s, 13 * s);
    g.fillCircle(px + swayPx * 0.65, cy - 9 * s, 15 * s);
    g.fillStyle(spec.highlightColor, 0.9);
    g.fillCircle(px + 5 * s + swayPx * 0.65, cy - 12 * s, 10 * s);
    return;
  }

  // Stage 4: Young Tree (15–19 waterings) & Stage 5: Mature Tree (20–25 waterings)
  const maturityScale = stage === 5 ? 1.18 : 0.92;
  const ms = s * maturityScale;

  if (spec.id === 'serviceberry') {
    // Multi-stemmed bushy understory silhouette with blossoms & crimson berries
    g.lineStyle(4 * ms, spec.trunkColor, 1);
    g.beginPath();
    g.moveTo(px - 3 * ms, py + 4 * ms);
    g.lineTo(px - 11 * ms, py - 16 * ms);
    g.moveTo(px, py + 4 * ms);
    g.lineTo(px + swayPx * 0.5, py - 22 * ms);
    g.moveTo(px + 3 * ms, py + 4 * ms);
    g.lineTo(px + 11 * ms, py - 15 * ms);
    g.strokePath();

    const cy = py - 24 * ms;
    g.fillStyle(0x215c3b, 1);
    g.fillCircle(px - 15 * ms + swayPx * 0.6, cy + 4 * ms, 15 * ms);
    g.fillCircle(px + 15 * ms + swayPx * 0.6, cy + 4 * ms, 15 * ms);
    g.fillStyle(spec.canopyColor, 1);
    g.fillCircle(px + swayPx * 0.7, cy - 5 * ms, 19 * ms);
    g.fillStyle(spec.highlightColor, 0.92);
    g.fillCircle(px + 6 * ms + swayPx * 0.7, cy - 10 * ms, 12 * ms);

    if (stage === 5) {
      const berries = [
        [-11, -3],
        [-3, -12],
        [7, -6],
        [13, 3],
        [-6, 6],
      ] as const;
      for (const [bx, by] of berries) {
        g.fillStyle(spec.accentColor, 1);
        g.fillCircle(px + bx * ms + swayPx * 0.7, cy + by * ms, 3 * ms);
      }
    }
    return;
  }

  if (spec.id === 'paper_birch') {
    // Tall slender white papery bark trunk with dark lenticels & airy sunlit crown
    const trunkH = 44 * ms;
    drawTrunk(g, px, py, 8 * ms, trunkH, spec);
    // Birch bark striations
    g.fillStyle(0x4b463f, 0.75);
    g.fillRect(px - 3 * ms, py - 12 * ms, 5 * ms, 2 * ms);
    g.fillRect(px - 1 * ms, py - 22 * ms, 4.5 * ms, 1.8 * ms);
    g.fillRect(px - 3.5 * ms, py - 32 * ms, 5 * ms, 1.8 * ms);

    const cy = py - trunkH;
    g.fillStyle(0x3a7a3e, 1);
    g.fillEllipse(px + swayPx * 0.85, cy + 4 * ms, 38 * ms, 28 * ms);
    g.fillStyle(spec.canopyColor, 1);
    g.fillCircle(px - 11 * ms + swayPx * 0.9, cy - 4 * ms, 15 * ms);
    g.fillCircle(px + 11 * ms + swayPx * 0.9, cy - 4 * ms, 15 * ms);
    g.fillCircle(px + swayPx, cy - 16 * ms, 17 * ms);
    g.fillStyle(spec.highlightColor, 0.92);
    g.fillCircle(px + 6 * ms + swayPx, cy - 18 * ms, 11 * ms);
    return;
  }

  // Broad majestic canopy (White Oak, Sunblossom Magnolia, Ancient Heart Oak)
  const trunkH = (isSpecial ? 48 : 44) * ms;
  const trunkW = (isSpecial ? 14 : 12) * ms;
  drawTrunk(g, px, py, trunkW, trunkH, spec);

  const cy = py - trunkH;
  // Deep shaded under-canopy
  g.fillStyle(0x16422d, 0.96);
  g.fillCircle(px - 22 * ms + swayPx * 0.7, cy + 4 * ms, 18 * ms);
  g.fillCircle(px + 22 * ms + swayPx * 0.7, cy + 4 * ms, 18 * ms);

  // Mid painted canopy puffs
  g.fillStyle(spec.canopyColor, 1);
  g.fillCircle(px - 18 * ms + swayPx * 0.8, cy - 6 * ms, 20 * ms);
  g.fillCircle(px + 18 * ms + swayPx * 0.8, cy - 6 * ms, 20 * ms);
  g.fillCircle(px + swayPx * 0.9, cy - 18 * ms, 24 * ms);

  // Warm golden-hour sunlit crown highlights
  g.fillStyle(spec.highlightColor, 0.92);
  g.fillCircle(px + 8 * ms + swayPx * 0.9, cy - 22 * ms, 14 * ms);
  g.fillCircle(px - 9 * ms + swayPx * 0.85, cy - 16 * ms, 11 * ms);

  // Special Habitat Tree luminous blossoms / golden heart-leaves
  if (isSpecial && stage >= 4) {
    const glowPoints = [
      [-16, -6],
      [-5, -22],
      [10, -18],
      [18, -3],
      [0, -4],
      [-11, 5],
    ] as const;
    for (const [gx, gy] of glowPoints) {
      g.fillStyle(spec.accentColor, 0.96);
      g.fillCircle(
        px + gx * ms + swayPx * 0.9,
        cy + gy * ms,
        (stage === 5 ? 4.2 : 3) * ms,
      );
      g.fillStyle(0xffffff, 0.7);
      g.fillCircle(px + (gx - 0.8) * ms + swayPx * 0.9, cy + (gy - 0.8) * ms, 1.4 * ms);
    }
  }
}

function drawTrunk(
  g: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
  trunkW: number,
  trunkH: number,
  spec: PreviewSeedSpec,
): void {
  // Flared root base for 2.5D grounded weight
  g.fillStyle(spec.trunkColor, 1);
  g.fillTriangle(
    px - trunkW * 0.85,
    py + 5,
    px + trunkW * 0.85,
    py + 5,
    px,
    py - trunkH * 0.35,
  );
  g.fillRoundedRect(px - trunkW / 2, py - trunkH, trunkW, trunkH + 4, 3);
  // Warm sunlit side highlight on right edge of trunk
  g.fillStyle(0xffffff, 0.16);
  g.fillRect(px + trunkW * 0.12, py - trunkH + 3, trunkW * 0.22, trunkH - 4);
}
