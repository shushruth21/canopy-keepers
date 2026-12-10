import { memo, useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { WhisperingWoodsScene } from './scenes/WhisperingWoodsScene';

export interface PhaserGameHandle {
  destroy: (removeCanvas: boolean, noReturn?: boolean) => void;
}

export type PhaserGameFactory = (
  config: Phaser.Types.Core.GameConfig,
) => PhaserGameHandle;

export interface PhaserGameProps {
  /**
   * Optional factory override used in automated lifecycle tests so StrictMode
   * mount/unmount behavior can be verified cleanly in jsdom without WebGL.
   */
  readonly createGame?: PhaserGameFactory;
}

const defaultGameFactory: PhaserGameFactory = (config) => new Phaser.Game(config);

/**
 * React host for the Phaser 3 Whispering Woods diorama canvas.
 *
 * Guarantees:
 * - React StrictMode mount -> unmount -> remount never leaves duplicate active games or canvases.
 * - Responsive resizing via Phaser.Scale.RESIZE anchored to the parent container.
 * - Clean synchronous destruction on unmount.
 */
export const PhaserGame = memo(function PhaserGame({
  createGame = defaultGameFactory,
}: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameInstanceRef = useRef<PhaserGameHandle | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    if (gameInstanceRef.current) {
      gameInstanceRef.current.destroy(true);
      gameInstanceRef.current = null;
    }
    container.innerHTML = '';

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: container,
      width: container.clientWidth || 800,
      height: container.clientHeight || 440,
      backgroundColor: '#d4dad3',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [WhisperingWoodsScene],
    };

    const instance = createGame(config);
    gameInstanceRef.current = instance;

    return () => {
      if (gameInstanceRef.current) {
        gameInstanceRef.current.destroy(true);
        gameInstanceRef.current = null;
      }
      container.innerHTML = '';
    };
  }, [createGame]);

  return (
    <div
      ref={containerRef}
      className="forest-canvas-host"
      data-testid="phaser-canvas-host"
      role="region"
      aria-label="Whispering Woods interactive forest canvas"
      aria-describedby="forest-canvas-instructions"
    />
  );
});
