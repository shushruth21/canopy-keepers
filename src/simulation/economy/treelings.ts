/**
 * Pure Treelings economy primitives.
 * No React, Phaser, or browser storage dependencies.
 */

declare const treelingsBrand: unique symbol;

/**
 * A validated non-negative integer Treelings balance.
 */
export type TreelingsBalance = number & { readonly [treelingsBrand]: 'TreelingsBalance' };

export type EconomyErrorCode =
  'INVALID_BALANCE' | 'INVALID_AMOUNT' | 'INSUFFICIENT_FUNDS';

export type SpendTreelingsResult =
  | {
      readonly ok: true;
      readonly balance: TreelingsBalance;
      readonly spent: number;
    }
  | {
      readonly ok: false;
      readonly error: EconomyErrorCode;
      readonly message: string;
      readonly balance: TreelingsBalance;
    };

export type EarnTreelingsResult =
  | {
      readonly ok: true;
      readonly balance: TreelingsBalance;
      readonly earned: number;
    }
  | {
      readonly ok: false;
      readonly error: 'INVALID_BALANCE' | 'INVALID_AMOUNT';
      readonly message: string;
      readonly balance: TreelingsBalance;
    };

function isValidNonNegativeInteger(value: number): boolean {
  return Number.isFinite(value) && Number.isInteger(value) && value >= 0;
}

function isValidPositiveInteger(value: number): boolean {
  return Number.isFinite(value) && Number.isInteger(value) && value > 0;
}

/**
 * Constructs a validated TreelingsBalance from a non-negative integer.
 * Throws if given a negative, fractional, NaN, or infinite value.
 */
export function createTreelingsBalance(initialAmount: number): TreelingsBalance {
  if (!isValidNonNegativeInteger(initialAmount)) {
    throw new RangeError(
      `Treelings balance must be a non-negative finite integer, received: ${String(initialAmount)}`,
    );
  }
  return initialAmount as TreelingsBalance;
}

/**
 * Pure validated spending transition.
 * Guarantees balance can never drop below zero and rejects invalid amounts safely.
 */
export function spendTreelings(
  currentBalance: TreelingsBalance,
  cost: number,
): SpendTreelingsResult {
  if (!isValidNonNegativeInteger(currentBalance)) {
    return {
      ok: false,
      error: 'INVALID_BALANCE',
      message: 'Current Treelings balance is invalid.',
      balance: createTreelingsBalance(0),
    };
  }

  if (!isValidPositiveInteger(cost)) {
    return {
      ok: false,
      error: 'INVALID_AMOUNT',
      message: 'Spend amount must be a positive whole number.',
      balance: currentBalance,
    };
  }

  if (cost > currentBalance) {
    return {
      ok: false,
      error: 'INSUFFICIENT_FUNDS',
      message: `Need ${cost} Treelings, but only ${currentBalance} available.`,
      balance: currentBalance,
    };
  }

  return {
    ok: true,
    balance: createTreelingsBalance(currentBalance - cost),
    spent: cost,
  };
}

/**
 * Pure validated earning transition.
 */
export function earnTreelings(
  currentBalance: TreelingsBalance,
  reward: number,
): EarnTreelingsResult {
  if (!isValidNonNegativeInteger(currentBalance)) {
    return {
      ok: false,
      error: 'INVALID_BALANCE',
      message: 'Current Treelings balance is invalid.',
      balance: createTreelingsBalance(0),
    };
  }

  if (!isValidPositiveInteger(reward)) {
    return {
      ok: false,
      error: 'INVALID_AMOUNT',
      message: 'Reward amount must be a positive whole number.',
      balance: currentBalance,
    };
  }

  return {
    ok: true,
    balance: createTreelingsBalance(currentBalance + reward),
    earned: reward,
  };
}
