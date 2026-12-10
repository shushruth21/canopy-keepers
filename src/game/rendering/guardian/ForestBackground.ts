import type Phaser from 'phaser';
import { lerpColor } from './colorUtils';

export interface ForestBackgroundContext {
  readonly width: number;
  readonly height: number;
  readonly lushness: number; // 0 (barren overcast) -> 1 (golden-hour sanctuary)
  readonly timeSec: number;
  readonly reducedMotion: boolean;
  readonly threatActive: boolean;
}

/**
 * Renders the layered hand-painted 2.5D sky, warm golden-hour sun & sun rays,
 * drifting soft clouds, distant forested mountain ridges, and atmospheric mist.
 * Designed so high-resolution painted skybox sprites can replace this layer cleanly later.
 */
export function renderForestBackground(
  g: Phaser.GameObjects.Graphics,
  ctx: ForestBackgroundContext,
): void {
  const { width, height, lushness, timeSec, reducedMotion, threatActive } = ctx;
  const horizonY = height * 0.42;

  // 1. Layered Sky Gradient (6 smooth horizontal bands from dusty haze -> radiant golden hour)
  const skyTop = lerpColor(0x9ea8a4, 0x4ea3d9, lushness);
  const skyMid = lerpColor(0xbec4be, 0x89cde8, lushness);
  const skyWarm = lerpColor(0xd5d2c7, 0xfce0a6, lushness);
  const bands = 8;
  const bandH = horizonY / bands + 2;

  for (let i = 0; i < bands; i += 1) {
    const frac = i / (bands - 1);
    let bandColor =
      frac < 0.5
        ? lerpColor(skyTop, skyMid, frac * 2)
        : lerpColor(skyMid, skyWarm, (frac - 0.5) * 2);
    if (threatActive) {
      bandColor = lerpColor(bandColor, 0xc77d54, 0.22);
    }
    g.fillStyle(bandColor, 1);
    g.fillRect(0, i * (horizonY / bands), width, bandH);
  }

  // 2. Warm Golden-Hour Sun & Layered Halo
  const sunX = width * 0.82;
  const sunY = height * 0.16;
  const sunStrength = 0.28 + lushness * 0.72;
  g.fillStyle(0xffefc2, 0.14 * sunStrength);
  g.fillCircle(sunX, sunY, 84);
  g.fillStyle(0xffe296, 0.24 * sunStrength);
  g.fillCircle(sunX, sunY, 52);
  g.fillStyle(0xfff5cf, 0.92 * sunStrength);
  g.fillCircle(sunX, sunY, 27);

  // Soft diagonal golden-hour sun rays (subtle when lushness > 0.2)
  if (lushness > 0.15) {
    const rayAlpha = (lushness - 0.1) * 0.11;
    const drift = reducedMotion ? 0 : Math.sin(timeSec * 0.45) * 8;
    for (let i = 0; i < 4; i += 1) {
      const startX = sunX - 24 - i * 38 + drift;
      const spreadX = startX - width * (0.16 + i * 0.06);
      g.fillStyle(0xfff1bf, rayAlpha);
      g.fillTriangle(startX, sunY + 10, startX + 34, sunY + 10, spreadX, height * 0.85);
    }
  }

  // 3. Soft Drifting Painted Clouds
  const cloudDrift = reducedMotion ? 0 : (timeSec * 7) % (width + 220);
  const cloudColor = lerpColor(0xdadcd8, 0xfff8ea, lushness);
  const clouds = [
    { baseX: 0.14, y: 0.11, scale: 1.0 },
    { baseX: 0.48, y: 0.15, scale: 0.85 },
    { baseX: 0.74, y: 0.09, scale: 0.72 },
  ];
  for (const c of clouds) {
    const cx = ((width * c.baseX + cloudDrift) % (width + 180)) - 90;
    const cy = height * c.y;
    const s = c.scale;
    g.fillStyle(cloudColor, 0.72);
    g.fillEllipse(cx, cy, 76 * s, 26 * s);
    g.fillCircle(cx - 18 * s, cy - 6 * s, 16 * s);
    g.fillCircle(cx + 12 * s, cy - 8 * s, 19 * s);
  }

  // 4. Far Atmospheric Mountain Ridge
  const farMountain = lerpColor(0x88968f, 0x568b7a, lushness);
  g.fillStyle(farMountain, 0.85);
  g.fillEllipse(width * 0.16, horizonY + 14, width * 0.56, height * 0.28);
  g.fillEllipse(width * 0.55, horizonY + 18, width * 0.62, height * 0.3);
  g.fillEllipse(width * 0.9, horizonY + 12, width * 0.48, height * 0.25);

  // Soft valley mist band between far mountains and midground hills
  g.fillStyle(lerpColor(0xd8dcd7, 0xfcf2dc, lushness), 0.26);
  g.fillRect(0, horizonY - 12, width, 28);

  // 5. Mid-Distant Rolling Canopy Hills + Distant Conifer Silhouettes
  const midHill = lerpColor(0x7c8778, 0x3f7d58, lushness);
  g.fillStyle(midHill, 1);
  g.fillEllipse(width * 0.22, horizonY + 26, width * 0.65, height * 0.22);
  g.fillEllipse(width * 0.76, horizonY + 28, width * 0.68, height * 0.24);

  // Distant forest treeline silhouettes (thicker and richer as lushness grows)
  const treelineColor = lerpColor(0x697466, 0x2b6245, lushness);
  const spireCount = Math.floor(14 + lushness * 22);
  g.fillStyle(treelineColor, 0.78);
  for (let i = 0; i < spireCount; i += 1) {
    const frac = (i + 0.5) / spireCount;
    const tx = width * frac;
    const ty = horizonY + 8 + Math.sin(frac * Math.PI * 3) * 8;
    const th = 14 + ((i * 7) % 14) * (0.55 + lushness * 0.65);
    g.fillTriangle(tx, ty - th, tx - 9, ty + 4, tx + 9, ty + 4);
  }
}
