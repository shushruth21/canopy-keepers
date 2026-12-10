import { describe, expect, it } from 'vitest';
import { calculateGrowthProgress } from '../../src/simulation';

describe('Tree growth simulation', () => {
  it('handles zero elapsed time cleanly at stage 0', () => {
    const result = calculateGrowthProgress({
      plantedAtMs: 1_000,
      nowMs: 1_000,
      durationMs: 20_000,
    });

    expect(result.progress).toBe(0);
    expect(result.stage).toBe(0);
    expect(result.isMature).toBe(false);
    expect(result.remainingMs).toBe(20_000);
  });

  it('clamps safely if nowMs is slightly earlier than plantedAtMs', () => {
    const result = calculateGrowthProgress({
      plantedAtMs: 5_000,
      nowMs: 4_500,
      durationMs: 12_000,
    });

    expect(result.progress).toBe(0);
    expect(result.stage).toBe(0);
    expect(result.remainingMs).toBe(12_000);
  });

  it('handles completed growth and clamps progress to 1.0 at stage 3', () => {
    const exact = calculateGrowthProgress({
      plantedAtMs: 0,
      nowMs: 12_000,
      durationMs: 12_000,
    });
    expect(exact).toEqual({
      progress: 1,
      stage: 3,
      isMature: true,
      remainingMs: 0,
    });

    const overdue = calculateGrowthProgress({
      plantedAtMs: 0,
      nowMs: 90_000,
      durationMs: 12_000,
    });
    expect(overdue).toEqual({
      progress: 1,
      stage: 3,
      isMature: true,
      remainingMs: 0,
    });
  });

  it('is strictly deterministic for identical explicit timestamps and modifiers', () => {
    const input = {
      plantedAtMs: 10_000,
      nowMs: 16_000,
      durationMs: 24_000,
      boostMs: 4_000,
      speedMultiplier: 2,
    } as const;

    const first = calculateGrowthProgress(input);
    const second = calculateGrowthProgress(input);

    // effectiveElapsed = (6000 * 2) + 4000 = 16000 / 24000 = 0.6666... -> stage 2
    expect(first).toEqual(second);
    expect(first.stage).toBe(2);
    expect(first.isMature).toBe(false);
    expect(first.remainingMs).toBe(4_000);
  });

  it('rejects invalid non-positive growth durations', () => {
    expect(() =>
      calculateGrowthProgress({
        plantedAtMs: 0,
        nowMs: 1_000,
        durationMs: 0,
      }),
    ).toThrow(RangeError);
  });
});
