import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadMvpMarketplaceCatalog } from '../../src/content/data/mvpMarketplace';
import { loadNatureTriviaBank } from '../../src/content/data/natureTriviaBank';
import { loadWhisperingWoodsMvpContent } from '../../src/content/data/whisperingWoodsMvp';
import { useGameStore } from '../../src/store/gameStore';

// Mock PhaserGame to test App-level keyboard focus traps, focus return, aria-hidden,
// and canvas hide/show lifecycle deterministically in jsdom.
let mockCanvasMountCount = 0;
let mockActiveCanvasCount = 0;

vi.mock('../../src/game/PhaserGame', async () => {
  const React = await import('react');
  return {
    PhaserGame: () => {
      React.useEffect(() => {
        mockCanvasMountCount += 1;
        mockActiveCanvasCount += 1;
        return () => {
          mockActiveCanvasCount -= 1;
        };
      }, []);
      return (
        <div
          data-testid="phaser-canvas-host"
          role="region"
          aria-label="Whispering Woods interactive forest canvas"
        >
          <canvas data-testid="mock-phaser-canvas" />
        </div>
      );
    },
  };
});

vi.mock('../../src/game/GuardianPreviewCanvas', () => ({
  GuardianPreviewCanvas: () => <div data-testid="mock-guardian-canvas" />,
}));

import { App } from '../../src/app/App';

describe('Phase 3D.1 Accessibility, Focus Management, Offline & Canvas Lifecycle Regressions', () => {
  beforeEach(() => {
    mockCanvasMountCount = 0;
    mockActiveCanvasCount = 0;
    useGameStore.getState().resetGameState(1_000);
  });

  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
  });

  it('traps Tab/Shift+Tab inside MarketplaceModal, hides background aria-hidden, and returns focus on Escape', async () => {
    render(<App />);
    const openBtn = screen.getByTestId('open-marketplace-btn');
    const contentShell = document.querySelector('.app-content-shell');
    if (!contentShell) throw new Error('Expected .app-content-shell wrapper');

    expect(contentShell.getAttribute('aria-hidden')).toBe('false');

    fireEvent.click(openBtn);
    const modal = screen.getByTestId('marketplace-modal');
    expect(contentShell.getAttribute('aria-hidden')).toBe('true');
    expect(document.body.style.overflow).toBe('hidden');
    expect(modal.getAttribute('aria-describedby')).toBe('marketplace-summary-strip');

    // Initial focus lands on Close button; Shift+Tab wraps to last focusable inside modal
    const closeBtn = screen.getByTestId('close-marketplace-btn');
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(modal.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(closeBtn);

    // Tab from last focusable wraps back to Close button inside modal
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);

    // Escape closes modal, restores background aria-hidden + scroll, and returns focus to opener
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('marketplace-modal')).toBeNull();
    expect(contentShell.getAttribute('aria-hidden')).toBe('false');
    expect(document.body.style.overflow).toBe('');

    await waitFor(() => {
      expect(document.activeElement).toBe(openBtn);
    });
  });

  it('traps Tab inside NatureTriviaModal, moves focus into exit-confirm dialog, and focuses return button on round completion', async () => {
    render(<App />);
    const openTriviaBtn = screen.getByTestId('open-trivia-btn');
    fireEvent.click(openTriviaBtn);

    const triviaModal = screen.getByTestId('trivia-modal');
    expect(triviaModal.getAttribute('aria-describedby')).toBe('trivia-round-tier');

    // Pressing Escape while incomplete opens confirm-exit alertdialog and moves focus to Stay button
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('trivia-exit-confirm')).toBeTruthy();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByTestId('trivia-stay-btn'));
    });

    // Dismiss confirm-exit and complete all 5 questions via keyboard shortcuts
    fireEvent.click(screen.getByTestId('trivia-stay-btn'));
    for (let q = 0; q < 5; q += 1) {
      fireEvent.keyDown(document, { key: '1' });
      const nextBtn = await screen.findByTestId('trivia-next-btn');
      fireEvent.click(nextBtn);
    }

    // Round summary appears and focus moves to Return to Forest button
    expect(screen.getByTestId('trivia-summary')).toBeTruthy();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByTestId('trivia-return-btn'));
    });

    // Closing summary returns focus to open-trivia-btn
    fireEvent.click(screen.getByTestId('trivia-return-btn'));
    await waitFor(() => {
      expect(document.activeElement).toBe(openTriviaBtn);
    });
  });

  it('manages keyboard focus cleanly when entering and exiting Judge Demo Mode without duplicating canvas', async () => {
    render(<App />);
    expect(mockActiveCanvasCount).toBe(1);
    const mountsBefore = mockCanvasMountCount;

    const enterDemoBtn = screen.getByTestId('enter-demo-btn');
    fireEvent.click(enterDemoBtn);
    expect(screen.getByTestId('demo-confirm-modal')).toBeTruthy();

    fireEvent.click(screen.getByTestId('confirm-enter-demo-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('demo-mode-banner')).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByTestId('reset-demo-btn'));
    });

    // Exit Demo Mode restores Normal Mode and returns focus to Judge Demo Mode button
    fireEvent.click(screen.getByTestId('exit-demo-btn'));
    await waitFor(() => {
      expect(screen.queryByTestId('demo-mode-banner')).toBeNull();
      expect(document.activeElement).toBe(screen.getByTestId('enter-demo-btn'));
    });

    // Canvas was never remounted or duplicated by modal or mode transitions
    expect(mockActiveCanvasCount).toBe(1);
    expect(mockCanvasMountCount).toBe(mountsBefore);
  });

  it('keeps AccessiblePlotPanel fully playable when the Phaser canvas is hidden and exposes a skip link', () => {
    render(<App />);

    // Skip link points directly to the accessible plot heading
    const skipLink = screen.getByRole('link', {
      name: /Skip to keyboard-accessible forest plots/i,
    });
    expect(skipLink.getAttribute('href')).toBe('#accessible-plots-heading');
    expect(document.getElementById('accessible-plots-heading')).toBeTruthy();

    // Hide the forest canvas -> accessible plot controls still clear litter and plant seeds
    fireEvent.click(screen.getByRole('button', { name: /Hide Forest Canvas/i }));
    expect(mockActiveCanvasCount).toBe(0);
    expect(screen.getByText(/Forest canvas hidden/i)).toBeTruthy();

    fireEvent.click(screen.getByTestId('plot-btn-ww_plot_03'));
    expect(useGameStore.getState().gameState.clearedLitterPlotIds).toEqual([
      'ww_plot_03',
    ]);

    // Show canvas again -> remounts strictly 1 canvas
    fireEvent.click(screen.getByRole('button', { name: /Show Forest Canvas/i }));
    expect(mockActiveCanvasCount).toBe(1);
  });

  it('loads all static MVP content synchronously offline without invoking global fetch', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    try {
      const content = loadWhisperingWoodsMvpContent();
      const marketplace = loadMvpMarketplaceCatalog(content);
      const trivia = loadNatureTriviaBank();

      expect(content.biome.plots).toHaveLength(12);
      expect(content.trees).toHaveLength(3);
      expect(content.animals).toHaveLength(1);
      expect(marketplace.items).toHaveLength(4);
      expect(trivia).toHaveLength(30);
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
