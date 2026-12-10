/**
 * Pure color interpolation helpers for smooth golden-hour & ecological transitions.
 */

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function lerpColor(hexA: number, hexB: number, tRaw: number): number {
  const t = clamp01(tRaw);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;

  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;

  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const b = Math.round(bA + (bB - bA) * t);

  return (r << 16) | (g << 8) | b;
}
