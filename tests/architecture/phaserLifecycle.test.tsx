import { StrictMode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Mock Phaser at module boundary because Phaser runs HTMLCanvasElement.getContext('2d')
// during module evaluation, which is unimplemented in jsdom.
vi.mock('phaser', () => ({
  default: {
    AUTO: 0,
    Scale: {
      RESIZE: 3,
      CENTER_BOTH: 1,
      Events: {
        RESIZE: 'resize',
      },
    },
    Scenes: {
      Events: {
        SHUTDOWN: 'shutdown',
        DESTROY: 'destroy',
      },
    },
    Scene: class MockScene {
      public readonly key = 'mock';
    },
    Game: vi.fn(),
  },
}));

import {
  PhaserGame,
  type PhaserGameFactory,
  type PhaserGameHandle,
} from '../../src/game/PhaserGame';
import { WhisperingWoodsScene } from '../../src/game/scenes/WhisperingWoodsScene';
import { useGameStore } from '../../src/store/gameStore';

interface MockTracker {
  createdCount: number;
  destroyedCount: number;
  activeCount: number;
  factory: PhaserGameFactory;
}

function createMockPhaserFactory(): MockTracker {
  const tracker: MockTracker = {
    createdCount: 0,
    destroyedCount: 0,
    activeCount: 0,
    factory: (config): PhaserGameHandle => {
      tracker.createdCount += 1;
      tracker.activeCount += 1;

      const parent = config.parent as HTMLElement;
      const canvas = document.createElement('canvas');
      canvas.dataset.instanceId = String(tracker.createdCount);
      parent.appendChild(canvas);

      return {
        destroy: vi.fn((removeCanvas: boolean) => {
          tracker.destroyedCount += 1;
          tracker.activeCount -= 1;
          if (removeCanvas && canvas.parentElement) {
            canvas.parentElement.removeChild(canvas);
          }
        }),
      };
    },
  };

  return tracker;
}

describe('PhaserGame React lifecycle & WhisperingWoodsScene cleanup (jsdom)', () => {
  afterEach(() => {
    cleanup();
    useGameStore.getState().resetGameState(1_000);
  });

  it('prevents duplicate active game instances and canvases under React StrictMode', () => {
    const tracker = createMockPhaserFactory();

    const { unmount } = render(
      <StrictMode>
        <PhaserGame createGame={tracker.factory} />
      </StrictMode>,
    );

    const host = screen.getByTestId('phaser-canvas-host');
    expect(host.getAttribute('aria-label')).toContain('Whispering Woods');
    expect(tracker.activeCount).toBe(1);
    expect(host.querySelectorAll('canvas')).toHaveLength(1);

    unmount();
    expect(tracker.activeCount).toBe(0);
    expect(tracker.destroyedCount).toBe(tracker.createdCount);
    expect(host.querySelectorAll('canvas')).toHaveLength(0);
  });

  it('does not leak canvases across repeated mount and unmount cycles', () => {
    const tracker = createMockPhaserFactory();

    for (let cycle = 0; cycle < 3; cycle += 1) {
      const { unmount } = render(<PhaserGame createGame={tracker.factory} />);
      const host = screen.getByTestId('phaser-canvas-host');
      expect(tracker.activeCount).toBe(1);
      expect(host.querySelectorAll('canvas')).toHaveLength(1);
      unmount();
      expect(tracker.activeCount).toBe(0);
      expect(host.querySelectorAll('canvas')).toHaveLength(0);
    }

    expect(tracker.createdCount).toBe(3);
    expect(tracker.destroyedCount).toBe(3);
  });

  it('cleans up WhisperingWoodsScene timers, subscriptions, hit zones, and scale listeners on SHUTDOWN', () => {
    useGameStore.getState().resetGameState(1_000);

    const graphicsClear = vi.fn();
    const createMockGraphics = () => ({
      setDepth: vi.fn().mockReturnThis(),
      clear: graphicsClear,
      fillStyle: vi.fn(),
      fillRect: vi.fn(),
      fillCircle: vi.fn(),
      fillEllipse: vi.fn(),
      fillRoundedRect: vi.fn(),
      fillTriangle: vi.fn(),
      lineStyle: vi.fn(),
      strokeEllipse: vi.fn(),
      strokeRoundedRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      strokePath: vi.fn(),
    });

    const destroyedZones: Array<ReturnType<typeof vi.fn>> = [];
    const timerRemoves: Array<ReturnType<typeof vi.fn>> = [];
    const scaleOff = vi.fn();
    const tweensKillAll = vi.fn();
    const shutdownHandlers: Array<() => void> = [];

    const scene = new WhisperingWoodsScene() as unknown as {
      create: () => void;
      add: Record<string, unknown>;
      time: Record<string, unknown>;
      scale: Record<string, unknown>;
      events: Record<string, unknown>;
      tweens: Record<string, unknown>;
      input: { enabled: boolean };
    };

    scene.input = { enabled: true };
    scene.add = {
      graphics: vi.fn(() => createMockGraphics()),
      text: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        setOrigin: vi.fn().mockReturnThis(),
        setText: vi.fn(),
        setWordWrapWidth: vi.fn(),
        destroy: vi.fn(),
      })),
      zone: vi.fn(() => {
        const destroy = vi.fn();
        destroyedZones.push(destroy);
        return {
          setDepth: vi.fn().mockReturnThis(),
          setInteractive: vi.fn().mockReturnThis(),
          on: vi.fn(),
          destroy,
        };
      }),
      circle: vi.fn(() => ({
        setDepth: vi.fn().mockReturnThis(),
        destroy: vi.fn(),
      })),
    };
    scene.time = {
      addEvent: vi.fn(() => {
        const remove = vi.fn();
        timerRemoves.push(remove);
        return { remove };
      }),
    };
    scene.scale = {
      width: 960,
      height: 460,
      on: vi.fn(),
      off: scaleOff,
    };
    scene.events = {
      once: vi.fn((eventName: string, fn: () => void) => {
        if (eventName === 'shutdown') {
          shutdownHandlers.push(fn);
        }
      }),
    };
    scene.tweens = {
      add: vi.fn(),
      killAll: tweensKillAll,
    };

    scene.create();
    expect(destroyedZones).toHaveLength(12);
    // Before rescue: only growthTimer is active (no wasted turtle roam timer)
    expect(timerRemoves).toHaveLength(1);

    // After rescuing the Eastern Box Turtle (via store state), turtleRoamTimer activates
    useGameStore.setState((state) => ({
      gameState: {
        ...state.gameState,
        rescuedAnimalIds: ['eastern_box_turtle'],
      },
    }));
    expect(timerRemoves).toHaveLength(2);

    // Modal open state toggles scene.input.enabled cleanly to block click-through
    useGameStore.getState().setModalOpen(true);
    expect(scene.input.enabled).toBe(false);
    useGameStore.getState().setModalOpen(false);
    expect(scene.input.enabled).toBe(true);

    const clearsBeforeShutdown = graphicsClear.mock.calls.length;
    expect(clearsBeforeShutdown).toBeGreaterThan(0);

    // Invoke SHUTDOWN lifecycle cleanup
    const shutdown = shutdownHandlers[0];
    if (!shutdown) throw new Error('Expected SHUTDOWN handler to be registered');
    shutdown.call(scene);

    for (const removeFn of timerRemoves) {
      expect(removeFn).toHaveBeenCalledTimes(1);
    }
    expect(scaleOff).toHaveBeenCalledTimes(1);
    expect(tweensKillAll).toHaveBeenCalledTimes(1);
    for (const destroyFn of destroyedZones) {
      expect(destroyFn).toHaveBeenCalledTimes(1);
    }

    const clearsAfterShutdown = graphicsClear.mock.calls.length;

    // Store updates after SHUTDOWN must NOT trigger any further scene redraws or input toggles
    useGameStore.getState().setModalOpen(true);
    expect(scene.input.enabled).toBe(true);
    useGameStore.getState().setModalOpen(false);
    useGameStore.getState().interactWithPlot('ww_plot_03', 2_000);
    expect(graphicsClear.mock.calls.length).toBe(clearsAfterShutdown);
  });

  it('respects prefers-reduced-motion for the Phaser Box Turtle without storing turtle coordinates in Zustand', () => {
    useGameStore.getState().resetGameState(1_000);
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn(() => ({
      matches: true,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      const timerRemoves: Array<ReturnType<typeof vi.fn>> = [];
      const shutdownHandlers: Array<() => void> = [];
      const createMockGraphics = () => ({
        setDepth: vi.fn().mockReturnThis(),
        clear: vi.fn(),
        fillStyle: vi.fn(),
        fillRect: vi.fn(),
        fillCircle: vi.fn(),
        fillEllipse: vi.fn(),
        fillRoundedRect: vi.fn(),
        fillTriangle: vi.fn(),
        lineStyle: vi.fn(),
        strokeEllipse: vi.fn(),
        strokeRoundedRect: vi.fn(),
        beginPath: vi.fn(),
        moveTo: vi.fn(),
        lineTo: vi.fn(),
        strokePath: vi.fn(),
      });

      const scene = new WhisperingWoodsScene() as unknown as {
        create: () => void;
        add: Record<string, unknown>;
        time: Record<string, unknown>;
        scale: Record<string, unknown>;
        events: Record<string, unknown>;
        tweens: Record<string, unknown>;
        input: { enabled: boolean };
      };
      scene.input = { enabled: true };
      scene.add = {
        graphics: vi.fn(() => createMockGraphics()),
        text: vi.fn(() => ({
          setDepth: vi.fn().mockReturnThis(),
          setOrigin: vi.fn().mockReturnThis(),
          setText: vi.fn(),
          destroy: vi.fn(),
        })),
        zone: vi.fn(() => ({
          setDepth: vi.fn().mockReturnThis(),
          setInteractive: vi.fn().mockReturnThis(),
          on: vi.fn(),
          destroy: vi.fn(),
        })),
        circle: vi.fn(() => ({
          setDepth: vi.fn().mockReturnThis(),
          destroy: vi.fn(),
        })),
      };
      scene.time = {
        addEvent: vi.fn(() => {
          const remove = vi.fn();
          timerRemoves.push(remove);
          return { remove };
        }),
      };
      scene.scale = { width: 960, height: 460, on: vi.fn(), off: vi.fn() };
      scene.events = {
        once: vi.fn((eventName: string, fn: () => void) => {
          if (eventName === 'shutdown') shutdownHandlers.push(fn);
        }),
      };
      scene.tweens = { add: vi.fn(), killAll: vi.fn() };

      scene.create();
      expect(timerRemoves).toHaveLength(1); // Only growth timer

      // Rescue Box Turtle while prefers-reduced-motion is active -> still renders turtle, NO roam timer started!
      useGameStore.setState((state) => ({
        gameState: {
          ...state.gameState,
          rescuedAnimalIds: ['eastern_box_turtle'],
        },
      }));
      expect(timerRemoves).toHaveLength(1);
      // Authoritative store never stores turtle x/y coordinates
      expect(Object.keys(useGameStore.getState().gameState)).not.toContain(
        'turtlePosition',
      );

      shutdownHandlers[0]?.call(scene);
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
