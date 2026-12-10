import { describe, expect, it } from 'vitest';
import {
  loadNatureTriviaBank,
  NATURE_TRIVIA_BANK_RAW,
} from '../../src/content/data/natureTriviaBank';
import {
  TRIVIA_CATEGORIES,
  validateTriviaBank,
} from '../../src/content/schemas/triviaSchema';

describe('Offline Nature Trivia content bank schema validation', () => {
  it('validates exactly 30 curated offline questions across all 6 required categories with valid citations and dates', () => {
    const bank = loadNatureTriviaBank();

    expect(bank).toHaveLength(30);

    const categoryCounts = new Map<string, number>();
    const ids = new Set<string>();

    for (const q of bank) {
      ids.add(q.id);
      categoryCounts.set(q.category, (categoryCounts.get(q.category) ?? 0) + 1);

      expect(q.choices).toHaveLength(4);
      const uniqueChoices = new Set(q.choices.map((c) => c.trim().toLowerCase()));
      expect(uniqueChoices.size).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.sourceTitle.length).toBeGreaterThanOrEqual(3);
      expect(q.sourceRef.startsWith('https://')).toBe(true);
      expect(q.reviewedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }

    expect(ids.size).toBe(30);
    for (const category of TRIVIA_CATEGORIES) {
      expect(categoryCounts.get(category)).toBe(5);
    }
  });

  it('rejects duplicate IDs, duplicate choices, invalid categories, bad correctIndex, missing sources, bad dates, and <30 questions', () => {
    // 1. Insufficient total count (< 30)
    const tooSmall = validateTriviaBank(NATURE_TRIVIA_BANK_RAW.slice(0, 10));
    expect(tooSmall.ok).toBe(false);
    if (!tooSmall.ok) {
      expect(tooSmall.errors.join('\n')).toContain('at least 30');
    }

    // 2. Duplicate IDs
    const dupIdBank = NATURE_TRIVIA_BANK_RAW.map((q, idx) =>
      idx === 1 ? { ...q, id: NATURE_TRIVIA_BANK_RAW[0]?.id ?? 'triv_eco_01' } : q,
    );
    const dupIdRes = validateTriviaBank(dupIdBank);
    expect(dupIdRes.ok).toBe(false);
    if (!dupIdRes.ok) {
      expect(dupIdRes.errors.join('\n')).toContain('Duplicate trivia question id');
    }

    // 3. Duplicate choices, invalid correctIndex, invalid category, missing source, bad date
    const malformedBank = NATURE_TRIVIA_BANK_RAW.map((q, idx) =>
      idx === 0
        ? {
            ...q,
            category: 'invalid_category',
            choices: ['Same', 'same', 'Other', 'Another'],
            correctIndex: 5,
            sourceTitle: '',
            sourceRef: '',
            reviewedDate: '12/09/2026',
          }
        : q,
    );
    const malformedRes = validateTriviaBank(malformedBank);
    expect(malformedRes.ok).toBe(false);
    if (!malformedRes.ok) {
      const joined = malformedRes.errors.join('\n');
      expect(joined).toContain('category');
      expect(joined).toContain('Duplicate answer choice');
      expect(joined).toContain('correctIndex');
      expect(joined).toContain('sourceTitle');
      expect(joined).toContain('reviewedDate');
    }
  });
});
