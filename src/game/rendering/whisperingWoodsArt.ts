import type Phaser from 'phaser';
import type { GrowthStage, SoilZone, VisualRestorationTier } from '../../types/domain';

/**
 * Pure Phaser Graphics drawing helpers for Whispering Woods (Phase 3B).
 * Uses crisp original geometric primitives only — zero external hosted assets.
 */

export function drawEnvironmentTier(
  g: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
  tier: VisualRestorationTier,
): void {
  const palettes: Record<
    VisualRestorationTier,
    {
      skyTop: number;
      skyHorizon: number;
      farHill: number;
      nearHill: number;
      ground: number;
      stream: number;
      streamHighlight: number;
    }
  > = {
    damaged: {
      skyTop: 0xd4dad3,
      skyHorizon: 0xe2e4dc,
      farHill: 0x978b7b,
      nearHill: 0x8a7d6c,
      ground: 0xa6947c,
      stream: 0x7d7669,
      streamHighlight: 0x918a7c,
    },
    sprouting: {
      skyTop: 0xbcdde9,
      skyHorizon: 0xdbf0f5,
      farHill: 0x6f9b7c,
      nearHill: 0x5c8f6c,
      ground: 0x84b882,
      stream: 0x4ca6ce,
      streamHighlight: 0x84cbe7,
    },
    restored: {
      skyTop: 0x9fd8f2,
      skyHorizon: 0xd7f2fc,
      farHill: 0x438760,
      nearHill: 0x2f7450,
      ground: 0x65ae6f,
      stream: 0x34a2d6,
      streamHighlight: 0x9be2fa,
    },
  };

  const p = palettes[tier];

  // 1. Two-band sunlit sky
  g.fillStyle(p.skyTop, 1);
  g.fillRect(0, 0, width, height * 0.27);
  g.fillStyle(p.skyHorizon, 1);
  g.fillRect(0, height * 0.25, width, height * 0.22);

  // Subtle sun disc & beams in Sprouting/Restored tiers
  if (tier === 'sprouting' || tier === 'restored') {
    g.fillStyle(0xfef3c7, tier === 'restored' ? 0.95 : 0.7);
    g.fillCircle(width * 0.86, height * 0.14, tier === 'restored' ? 28 : 20);
  }

  if (tier === 'restored') {
    // Gentle sunlit diagonal sunbeams
    g.fillStyle(0xfff7d6, 0.14);
    g.fillTriangle(
      width * 0.86,
      height * 0.14,
      width * 0.42,
      height * 0.92,
      width * 0.56,
      height * 0.92,
    );
    g.fillTriangle(
      width * 0.86,
      height * 0.14,
      width * 0.64,
      height * 0.92,
      width * 0.78,
      height * 0.92,
    );
  }

  // 2. Distant rolling hills
  g.fillStyle(p.farHill, 0.95);
  g.fillEllipse(width * 0.2, height * 0.43, width * 0.52, height * 0.26);
  g.fillEllipse(width * 0.78, height * 0.44, width * 0.56, height * 0.28);

  g.fillStyle(p.nearHill, 0.92);
  g.fillEllipse(width * 0.5, height * 0.47, width * 0.66, height * 0.22);

  // 3. Woodland meadow ground
  g.fillStyle(p.ground, 1);
  g.fillRect(0, height * 0.43, width, height * 0.57);

  // Upland subtle lighter ridge bands (top-left & top-right)
  g.fillStyle(tier === 'damaged' ? 0xb3a28a : 0x95c28d, 0.35);
  g.fillEllipse(width * 0.2, height * 0.52, width * 0.32, height * 0.16);
  g.fillEllipse(width * 0.8, height * 0.51, width * 0.32, height * 0.16);

  // 4. Winding woodland creek through riparian zone
  const streamWidth = Math.max(22, height * 0.055);
  g.lineStyle(streamWidth, p.stream, 0.92);
  g.beginPath();
  g.moveTo(width * 0.49, height * 0.43);
  g.lineTo(width * 0.55, height * 0.66);
  g.lineTo(width * 0.42, height);
  g.strokePath();

  // Stream shimmer lines
  g.lineStyle(3, p.streamHighlight, tier === 'damaged' ? 0.35 : 0.75);
  g.beginPath();
  g.moveTo(width * 0.49, height * 0.48);
  g.lineTo(width * 0.52, height * 0.58);
  g.moveTo(width * 0.53, height * 0.69);
  g.lineTo(width * 0.47, height * 0.83);
  g.strokePath();

  // 5. Tier-specific ground cues (cracked earth vs grass tufts vs wildflowers)
  if (tier === 'damaged') {
    g.lineStyle(1.5, 0x7b6a58, 0.45);
    const marks: ReadonlyArray<readonly [number, number]> = [
      [0.12, 0.78],
      [0.32, 0.86],
      [0.72, 0.88],
      [0.88, 0.75],
    ];
    for (const [mx, my] of marks) {
      const x = width * mx;
      const y = height * my;
      g.beginPath();
      g.moveTo(x - 10, y);
      g.lineTo(x, y - 4);
      g.lineTo(x + 9, y + 3);
      g.strokePath();
    }
  } else {
    // Grass tufts in Sprouting and Restored
    const tufts: ReadonlyArray<readonly [number, number]> = [
      [0.09, 0.64],
      [0.18, 0.84],
      [0.31, 0.75],
      [0.61, 0.87],
      [0.83, 0.78],
      [0.9, 0.68],
    ];
    g.lineStyle(2, tier === 'restored' ? 0x2d6a4f : 0x4e8a62, 0.8);
    for (const [tx, ty] of tufts) {
      const x = width * tx;
      const y = height * ty;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 4, y - 8);
      g.moveTo(x, y);
      g.lineTo(x + 1, y - 10);
      g.moveTo(x, y);
      g.lineTo(x + 5, y - 7);
      g.strokePath();
    }

    // Wildflower dots (more abundant in Restored)
    const flowers: ReadonlyArray<readonly [number, number, number]> =
      tier === 'restored'
        ? [
            [0.11, 0.72, 0xfef08a],
            [0.19, 0.79, 0xffffff],
            [0.33, 0.71, 0xfbbf24],
            [0.58, 0.83, 0xffffff],
            [0.75, 0.84, 0xfef08a],
            [0.86, 0.72, 0xf9a8d4],
            [0.64, 0.49, 0xfef08a],
            [0.39, 0.51, 0xffffff],
          ]
        : [
            [0.19, 0.79, 0xfef08a],
            [0.58, 0.83, 0xffffff],
            [0.86, 0.72, 0xfef08a],
          ];

    for (const [fx, fy, color] of flowers) {
      g.fillStyle(color, 0.95);
      g.fillCircle(width * fx, height * fy, 3);
    }
  }
}

export interface DrawPlotOptions {
  readonly px: number;
  readonly py: number;
  readonly soilZone: SoilZone;
  readonly isBlockedByLitter: boolean;
  readonly isPlanted: boolean;
  readonly isFocused: boolean;
  readonly isHovered: boolean;
}

export function drawSoilPlot(
  g: Phaser.GameObjects.Graphics,
  options: DrawPlotOptions,
): void {
  const { px, py, soilZone, isBlockedByLitter, isPlanted, isFocused, isHovered } =
    options;

  const zoneColors: Record<SoilZone, { fill: number; rim: number; accent: number }> = {
    upland: { fill: 0x9b8365, rim: 0xd4b483, accent: 0xbda788 },
    fertile_loam: { fill: 0x6f5741, rim: 0xa68966, accent: 0x4e3c2c },
    riparian: { fill: 0x69736b, rim: 0x7cb9d4, accent: 0x9db4bf },
  };

  const z = zoneColors[soilZone];

  // Focus / hover outer ring (clear high-contrast double outline)
  if (isFocused || isHovered) {
    g.lineStyle(4, 0xfaf6ee, 0.95);
    g.strokeEllipse(px, py + 6, 62, 28);
    g.lineStyle(2, 0x1d6f42, 1);
    g.strokeEllipse(px, py + 6, 66, 32);
  }

  // Soil patch base
  g.fillStyle(z.fill, 0.96);
  g.fillEllipse(px, py + 6, 52, 22);

  // Distinct zone shape cues (not color-only)
  if (soilZone === 'upland') {
    // Small pebbles on upland ridge
    g.fillStyle(z.accent, 0.9);
    g.fillCircle(px - 14, py + 8, 3);
    g.fillCircle(px + 15, py + 5, 2.5);
  } else if (soilZone === 'fertile_loam') {
    // Rich organic soil flecks
    g.fillStyle(z.accent, 0.75);
    g.fillRect(px - 10, py + 5, 5, 2);
    g.fillRect(px + 6, py + 8, 6, 2);
  } else {
    // Smooth river stones along riparian edge
    g.fillStyle(z.accent, 0.92);
    g.fillEllipse(px - 16, py + 10, 7, 4);
    g.fillEllipse(px + 15, py + 11, 6, 4);
  }

  if (isBlockedByLitter) {
    // Distinct litter pile (coral warning border + crumpled debris geometry)
    g.lineStyle(2.5, 0xd95d39, 1);
    g.strokeEllipse(px, py + 6, 54, 24);

    // Crumpled bottle & wrapper shapes
    g.fillStyle(0xe2e8f0, 0.95);
    g.fillRoundedRect(px - 14, py - 5, 11, 14, 3);
    g.fillStyle(0xd95d39, 0.95);
    g.fillRoundedRect(px - 11, py - 8, 5, 4, 1);

    g.fillStyle(0xf59e0b, 0.92);
    g.fillTriangle(px + 1, py + 8, px + 14, py + 7, px + 8, py - 6);
    g.fillStyle(0xcbd5e1, 0.95);
    g.fillCircle(px - 1, py + 6, 5);
  } else if (!isPlanted) {
    // Empty plot ready to plant (warm sunlit rim)
    g.lineStyle(2, z.rim, 0.95);
    g.strokeEllipse(px, py + 6, 52, 22);
  }
}

export interface DrawTreeOptions {
  readonly px: number;
  readonly py: number;
  readonly speciesId: string;
  readonly stage: GrowthStage;
  readonly progress: number;
  readonly wateredCount: number;
  readonly isMature: boolean;
  readonly swayPx: number;
}

export function drawTreeSpeciesStage(
  g: Phaser.GameObjects.Graphics,
  options: DrawTreeOptions,
): void {
  const { px, py, speciesId, stage, progress, wateredCount, isMature, swayPx } = options;

  // Stage 0: Seed mound
  if (stage === 0) {
    g.fillStyle(0x4b3828, 1);
    g.fillEllipse(px, py + 5, 22, 11);
    g.fillStyle(0x88c999, 1);
    g.fillCircle(px, py, 3);
  } else if (stage === 1) {
    // Stage 1: Sprout (species-tinted leaves)
    const leafColor =
      speciesId === 'serviceberry'
        ? 0x67c587
        : speciesId === 'paper_birch'
          ? 0x84cc6c
          : 0x4ca66b;
    g.lineStyle(3, 0x4d7c4f, 1);
    g.beginPath();
    g.moveTo(px, py + 5);
    g.lineTo(px + swayPx * 0.4, py - 10);
    g.strokePath();

    g.fillStyle(leafColor, 1);
    g.fillEllipse(px - 6 + swayPx * 0.4, py - 9, 10, 6);
    g.fillEllipse(px + 6 + swayPx * 0.4, py - 11, 10, 6);
  } else if (stage === 2) {
    // Stage 2: Sapling (distinct silhouette emerging)
    if (speciesId === 'serviceberry') {
      // Multi-stemmed low bush sapling
      g.lineStyle(2.5, 0x6b4f3a, 1);
      g.beginPath();
      g.moveTo(px, py + 5);
      g.lineTo(px - 7, py - 11);
      g.moveTo(px, py + 5);
      g.lineTo(px + 7, py - 10);
      g.strokePath();

      g.fillStyle(0x3f8f63, 1);
      g.fillCircle(px - 7 + swayPx * 0.6, py - 14, 10);
      g.fillCircle(px + 7 + swayPx * 0.6, py - 13, 10);
      g.fillStyle(0x5ec287, 1);
      g.fillCircle(px + swayPx * 0.6, py - 18, 9);
    } else if (speciesId === 'paper_birch') {
      // Slim pale trunk sapling
      g.fillStyle(0xeae6dc, 1);
      g.fillRoundedRect(px - 3, py - 22, 6, 28, 2);
      g.fillStyle(0x374151, 0.7);
      g.fillRect(px - 2, py - 12, 4, 1.5);
      g.fillStyle(0x74c365, 1);
      g.fillEllipse(px + swayPx * 0.7, py - 26, 22, 26);
    } else {
      // White Oak sturdy sapling
      g.fillStyle(0x6b4f3a, 1);
      g.fillRoundedRect(px - 4.5, py - 20, 9, 26, 2);
      g.fillStyle(0x2d6a4f, 1);
      g.fillCircle(px + swayPx * 0.7, py - 27, 16);
      g.fillStyle(0x40916c, 1);
      g.fillCircle(px - 6 + swayPx * 0.7, py - 30, 10);
    }
  } else {
    // Stage 3: Mature tree — clearly distinct silhouettes per MVP species
    if (speciesId === 'serviceberry') {
      // Low wide understory shrub with white spring blossoms & ruby berries
      g.fillStyle(0x234c36, 0.25);
      g.fillEllipse(px, py + 9, 48, 14);

      g.lineStyle(3, 0x5c4332, 1);
      g.beginPath();
      g.moveTo(px - 4, py + 6);
      g.lineTo(px - 12, py - 10);
      g.moveTo(px, py + 6);
      g.lineTo(px, py - 14);
      g.moveTo(px + 4, py + 6);
      g.lineTo(px + 12, py - 10);
      g.strokePath();

      g.fillStyle(0x2f7a54, 1);
      g.fillCircle(px - 13 + swayPx, py - 14, 13);
      g.fillCircle(px + 13 + swayPx, py - 13, 13);
      g.fillStyle(0x4aad76, 1);
      g.fillCircle(px + swayPx, py - 20, 14);

      // White flower & ruby berry accents
      g.fillStyle(0xfffbeb, 1);
      g.fillCircle(px - 10 + swayPx, py - 20, 2.5);
      g.fillCircle(px + 9 + swayPx, py - 19, 2.5);
      g.fillStyle(0xbe123c, 1);
      g.fillCircle(px - 3 + swayPx, py - 13, 2.8);
      g.fillCircle(px + 6 + swayPx, py - 11, 2.8);
      g.fillCircle(px - 14 + swayPx, py - 10, 2.5);
    } else if (speciesId === 'paper_birch') {
      // Slim chalk-white trunk with dark bark dashes & airy mid-story oval crown
      g.fillStyle(0x234c36, 0.24);
      g.fillEllipse(px, py + 10, 42, 13);

      g.fillStyle(0xf4f1ea, 1);
      g.fillRoundedRect(px - 4, py - 34, 8, 42, 3);
      g.lineStyle(1, 0xc7c0b2, 0.9);
      g.strokeRoundedRect(px - 4, py - 34, 8, 42, 3);

      // Characteristic horizontal birch bark marks
      g.fillStyle(0x3a3632, 0.85);
      g.fillRect(px - 3, py - 24, 5, 1.8);
      g.fillRect(px - 1, py - 15, 4, 1.8);
      g.fillRect(px - 3, py - 6, 5, 1.8);

      g.fillStyle(0x52a858, 1);
      g.fillEllipse(px + swayPx, py - 42, 32, 38);
      g.fillStyle(0x7dd170, 0.95);
      g.fillEllipse(px - 7 + swayPx, py - 46, 18, 22);
      g.fillEllipse(px + 8 + swayPx, py - 38, 16, 20);
    } else {
      // White Oak: thick trunk with root flare + tall broad billowing canopy
      g.fillStyle(0x1b3f2c, 0.28);
      g.fillEllipse(px, py + 11, 58, 17);

      g.fillStyle(0x5f432e, 1);
      g.fillRoundedRect(px - 7, py - 36, 14, 44, 4);
      // Root flare
      g.fillTriangle(px - 13, py + 9, px - 5, py + 9, px - 6, py - 2);
      g.fillTriangle(px + 13, py + 9, px + 5, py + 9, px + 6, py - 2);

      // Broad layered oak crown
      g.fillStyle(0x1f5c41, 1);
      g.fillCircle(px - 16 + swayPx, py - 38, 18);
      g.fillCircle(px + 16 + swayPx, py - 37, 18);
      g.fillCircle(px + swayPx, py - 48, 22);
      g.fillStyle(0x2f7d57, 1);
      g.fillCircle(px - 9 + swayPx, py - 52, 15);
      g.fillCircle(px + 10 + swayPx, py - 50, 15);
      g.fillStyle(0x52b788, 0.85);
      g.fillCircle(px + swayPx, py - 58, 11);
    }
  }

  // Growth progress bar pill for growing trees
  if (!isMature) {
    const barWidth = 38;
    const barHeight = 5;
    const bx = px - barWidth / 2;
    const by = py + 18;
    g.fillStyle(0x1f2d24, 0.65);
    g.fillRoundedRect(bx, by, barWidth, barHeight, 2.5);
    g.fillStyle(0x52b788, 1);
    g.fillRoundedRect(
      bx,
      by,
      Math.max(3, Math.round(barWidth * Math.min(1, Math.max(0, progress)))),
      barHeight,
      2.5,
    );
  }

  // Subtle blue water-drop pips indicating waterings used (1 or 2)
  if (wateredCount > 0) {
    for (let i = 0; i < Math.min(2, wateredCount); i += 1) {
      g.fillStyle(0x3fa7d6, 1);
      g.fillCircle(px + 18 + i * 7, py - 4, 3);
    }
  }
}

/**
 * Draws a subtle non-interactive woodland track clue near understory when Box Turtle
 * habitat prerequisites are partially met (never a full turtle before rescue).
 */
export function drawSubtleTurtleTracks(
  g: Phaser.GameObjects.Graphics,
  px: number,
  py: number,
): void {
  g.fillStyle(0x5c4830, 0.45);
  const offsets: ReadonlyArray<readonly [number, number]> = [
    [-16, 14],
    [-8, 17],
    [2, 15],
    [10, 18],
  ];
  for (const [dx, dy] of offsets) {
    g.fillCircle(px + dx, py + dy, 2);
  }
}

/**
 * Draws an original Phaser Graphics Eastern Box Turtle (Terrapene carolina).
 * Purely visual and non-interactive so it never blocks plot hit-zones.
 */
export function drawBoxTurtle(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  facingRight: boolean,
): void {
  const dir = facingRight ? 1 : -1;

  // Soft ground shadow
  g.fillStyle(0x1f2d24, 0.25);
  g.fillEllipse(x, y + 6, 26, 9);

  // Legs
  g.fillStyle(0x5e6e46, 1);
  g.fillCircle(x - 7, y + 4, 3);
  g.fillCircle(x + 7, y + 4, 3);

  // Head & eye
  g.fillStyle(0x6b7f4e, 1);
  g.fillEllipse(x + dir * 13, y, 8, 6);
  g.fillStyle(0x1f2d24, 1);
  g.fillCircle(x + dir * 15, y - 1, 1.2);

  // Domed carapace (dark brown with characteristic golden-amber scute markings)
  g.fillStyle(0x4b3621, 1);
  g.fillEllipse(x, y - 2, 22, 14);
  g.lineStyle(1.5, 0x2e2114, 0.9);
  g.strokeEllipse(x, y - 2, 22, 14);

  // Golden-amber radial shell markings
  g.fillStyle(0xe9a825, 0.95);
  g.fillCircle(x - 4, y - 4, 2.3);
  g.fillCircle(x + 4, y - 4, 2.3);
  g.fillCircle(x, y - 1, 2.6);
}
