import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadNatureTriviaBank } from '../../src/content/data/natureTriviaBank';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import {
  DEFAULT_LOCAL_SAVE_KEY,
  LocalStorageSaveRepository,
  type StorageLike,
} from '../../src/persistence/LocalStorageSaveRepository';
import { createGameStore, useGameStore } from '../../src/store/gameStore';
import { NatureTriviaModal } from '../../src/ui/components/NatureTriviaModal';

const triviaBank = loadNatureTriviaBank();
const content = loadWhisperingWoodsMvpContent();

function createMemoryStorage() {
  const map = new Map<string, string>();
  const storage: StorageLike = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k),
  };
  return { map, repository: new LocalStorageSaveRepository({ content, storage }) };
}

describe('Nature Trivia modal gameplay, keyboard controls, and reward integrity', () => {
  beforeEach(() => {
    useGameStore.getState().resetGameState(1_000);
  });

  afterEach(() => {
    cleanup();
  });

  it('enforces single-claim per round, 3-round full reward cap, 35% practice tier, and never persists session count', () => {
    const { map, repository } = createMemoryStorage();
    const store = createGameStore({ content, repository, initialNowMs: 1_000 });

    const allEasyCorrect = Array.from({ length: 5 }, (_, idx) => ({
      questionId: `q_${idx}`,
      difficulty: 'easy' as const,
      selectedIndex: 0,
      correctIndex: 0,
      isCorrect: true,
    })); // Full reward = 10 + 30 + 10 = 50T; 35% practice = floor(50 * 0.35) = 17T

    // Round 1 -> +50T (150 -> 200)
    const r1 = store.getState().claimTriviaRoundReward('round_1', allEasyCorrect, 2_000);
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.breakdown.finalReward).toBe(50);
      expect(r1.breakdown.isPracticeRound).toBe(false);
    }
    expect(store.getState().gameState.treelings).toBe(200);

    // Duplicate claim for 'round_1' MUST be rejected cleanly
    const dup = store.getState().claimTriviaRoundReward('round_1', allEasyCorrect, 2_100);
    expect(dup.ok).toBe(false);
    if (!dup.ok) expect(dup.error).toBe('ALREADY_CLAIMED');
    expect(store.getState().gameState.treelings).toBe(200);

    // Incomplete round (< 5 answers) MUST be rejected cleanly
    const incomplete = store
      .getState()
      .claimTriviaRoundReward('round_inc', allEasyCorrect.slice(0, 3), 2_200);
    expect(incomplete.ok).toBe(false);
    if (!incomplete.ok) expect(incomplete.error).toBe('INCOMPLETE_ROUND');
    expect(store.getState().gameState.treelings).toBe(200);

    // Rounds 2 & 3 -> full rewards (+50T each -> 300T)
    expect(
      store.getState().claimTriviaRoundReward('round_2', allEasyCorrect, 3_000).ok,
    ).toBe(true);
    expect(
      store.getState().claimTriviaRoundReward('round_3', allEasyCorrect, 4_000).ok,
    ).toBe(true);
    expect(store.getState().gameState.treelings).toBe(300);

    // Round 4 -> 35% practice reward (+17T -> 317T)
    const r4 = store.getState().claimTriviaRoundReward('round_4', allEasyCorrect, 5_000);
    expect(r4.ok).toBe(true);
    if (r4.ok) {
      expect(r4.breakdown.isPracticeRound).toBe(true);
      expect(r4.breakdown.finalReward).toBe(17);
    }
    expect(store.getState().gameState.treelings).toBe(317);

    // Verify persisted JSON does NOT contain session-only Trivia counter or claimed IDs
    const rawSaved = map.get(DEFAULT_LOCAL_SAVE_KEY) ?? '';
    expect(rawSaved).not.toContain('completedTriviaRoundsInSession');
    expect(rawSaved).not.toContain('claimedTriviaRoundIds');
  });

  it('supports keyboard selection (1-4), shows explanations for correct and incorrect answers, and awards Treelings only on round completion', () => {
    const onClose = vi.fn();
    // Constant RNG = 0 selects deterministically with zero randomness flake
    const fixedRng = () => 0;

    render(
      <NatureTriviaModal
        isOpen={true}
        questionBank={triviaBank}
        onClose={onClose}
        rng={fixedRng}
      />,
    );

    expect(screen.getByTestId('trivia-progress').textContent).toBe('Question 1 of 5');

    const getPromptQuestion = () => {
      const promptText = screen.getByTestId('trivia-prompt').textContent ?? '';
      const found = triviaBank.find((q) => q.prompt === promptText);
      if (!found)
        throw new Error(`Could not find trivia question for prompt: ${promptText}`);
      return found;
    };

    // Answer Q1 correctly using keyboard number key ('1'..'4')
    const q1 = getPromptQuestion();
    fireEvent.keyDown(document, { key: String(q1.correctIndex + 1) });
    expect(screen.getByTestId('trivia-feedback').textContent).toContain('✓ Correct');
    expect(screen.getByTestId('trivia-explanation').textContent?.length).toBeGreaterThan(
      20,
    );
    // No per-answer reward issued mid-round!
    expect(useGameStore.getState().gameState.treelings).toBe(150);

    fireEvent.click(screen.getByTestId('trivia-next-btn'));
    expect(screen.getByTestId('trivia-progress').textContent).toBe('Question 2 of 5');

    // Answer Q2 incorrectly using keyboard key -> explanation still shown clearly
    const q2 = getPromptQuestion();
    const wrongIndex = (q2.correctIndex + 1) % 4;
    fireEvent.keyDown(document, { key: String(wrongIndex + 1) });
    expect(screen.getByTestId('trivia-feedback').textContent).toContain('✕ Not quite');
    expect(screen.getByTestId('trivia-explanation').textContent?.length).toBeGreaterThan(
      20,
    );
    fireEvent.click(screen.getByTestId('trivia-next-btn'));

    // Answer Q3, Q4, Q5 correctly via keyboard and finish
    for (let i = 0; i < 3; i += 1) {
      const q = getPromptQuestion();
      fireEvent.keyDown(document, { key: String(q.correctIndex + 1) });
      fireEvent.click(screen.getByTestId('trivia-next-btn'));
    }

    // Completed summary displays reward and Treelings increased strictly once
    expect(screen.getByTestId('trivia-summary')).toBeTruthy();
    const earnedText = screen.getByTestId('trivia-reward-earned').textContent ?? '';
    const match = /\+(\d+)/.exec(earnedText);
    const earnedAmount = Number(match?.[1] ?? 0);
    expect(earnedAmount).toBeGreaterThanOrEqual(10);
    expect(useGameStore.getState().gameState.treelings).toBe(150 + earnedAmount);
    expect(useGameStore.getState().completedTriviaRoundsInSession).toBe(1);
  });

  it('prompts for confirmation when exiting an incomplete round and awards zero currency if abandoned', () => {
    const onClose = vi.fn();
    render(
      <NatureTriviaModal
        isOpen={true}
        questionBank={triviaBank}
        onClose={onClose}
        rng={() => 0}
      />,
    );

    // Answer only Q1
    fireEvent.keyDown(document, { key: '1' });

    // Press Escape -> exit confirmation appears; modal does not close immediately
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('trivia-exit-confirm')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();

    // Confirm leaving early -> closes with 0 currency awarded & 0 completed rounds
    fireEvent.click(screen.getByTestId('trivia-confirm-leave-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(useGameStore.getState().gameState.treelings).toBe(150);
    expect(useGameStore.getState().completedTriviaRoundsInSession).toBe(0);
  });
});
