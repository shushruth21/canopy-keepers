import { describe, expect, it } from 'vitest';
import {
  createTreelingsBalance,
  earnTreelings,
  spendTreelings,
} from '../../src/simulation';

describe('Treelings economy simulation', () => {
  it('succeeds when spending an affordable whole amount', () => {
    const start = createTreelingsBalance(150);
    const result = spendTreelings(start, 45);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.balance).toBe(105);
      expect(result.spent).toBe(45);
    }
  });

  it('succeeds when spending exact remaining balance down to zero', () => {
    const start = createTreelingsBalance(20);
    const result = spendTreelings(start, 20);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.balance).toBe(0);
    }
  });

  it('rejects spending when funds are insufficient without mutating balance', () => {
    const start = createTreelingsBalance(30);
    const result = spendTreelings(start, 45);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toBe('INSUFFICIENT_FUNDS');
      expect(result.balance).toBe(30);
    }
  });

  it('rejects invalid spend amounts (zero, negative, fractional, NaN, Infinity)', () => {
    const start = createTreelingsBalance(100);
    const invalidAmounts = [0, -10, 12.5, Number.NaN, Number.POSITIVE_INFINITY];

    for (const amount of invalidAmounts) {
      const result = spendTreelings(start, amount);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error).toBe('INVALID_AMOUNT');
        expect(result.balance).toBe(100);
      }
    }
  });

  it('rejects creating an invalid negative or fractional initial balance', () => {
    expect(() => createTreelingsBalance(-1)).toThrow(RangeError);
    expect(() => createTreelingsBalance(10.5)).toThrow(RangeError);
    expect(() => createTreelingsBalance(Number.NaN)).toThrow(RangeError);
  });

  it('validates earned Treelings rewards safely', () => {
    const start = createTreelingsBalance(100);
    const okResult = earnTreelings(start, 50);
    expect(okResult.ok).toBe(true);
    if (okResult.ok) {
      expect(okResult.balance).toBe(150);
      expect(okResult.earned).toBe(50);
    }

    const badResult = earnTreelings(start, -25);
    expect(badResult.ok).toBe(false);
    expect(badResult.balance).toBe(100);
  });
});
