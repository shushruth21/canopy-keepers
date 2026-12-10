import { memo, useEffect, useRef } from 'react';
import Phaser from 'phaser';
import type { PhaserGameFactory, PhaserGameHandle } from './PhaserGame';
import { ForestGuardianPreviewScene } from './scenes/ForestGuardianPreviewScene';

export interface GuardianPreviewCanvasProps {
  readonly createGame?: PhaserGameFactory;
}

const defaultGameFactory: PhaserGameFactory = (config) => new Phaser.Game(config);

/**
 * Dedicated Phaser 3 host for Phase R1: Forest Guardian Interactive Preview.
 * Guarantees strictly one active canvas, clean StrictMode unmount/remount teardown,
 * and responsive full-bleed mobile/desktop resizing.
 */
export const GuardianPreviewCanvas = memo(function GuardianPreviewCanvas({
  createGame = defaultGameFactory,
}: GuardianPreviewCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameInstanceRef = useRef<PhaserGameHandle | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (gameInstanceRef.current) {
      gameInstanceRef.current.destroy(true);
      gameInstanceRef.current = null;
    }
    container.innerHTML = '';

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: container,
      width: container.clientWidth || 960,
      height: container.clientHeight || 520,
      backgroundColor: '#9ea8a4',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [ForestGuardianPreviewScene],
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
      className="guardian-canvas-host"
      data-testid="guardian-preview-canvas-host"
      role="region"
      aria-label="Forest Guardian 2.5D interactive Whispering Woods preview canvas"
    />
  );
});
