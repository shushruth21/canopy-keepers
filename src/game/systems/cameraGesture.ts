/**
 * Pure deterministic pointer gesture classifier separating one-finger camera drags
 * from intentional plot/object taps.
 *
 * Guarantees that dragging/panning through the expanded 12-row woodland can NEVER
 * accidentally water, plant, or shovel a plot.
 */

export const CAMERA_DRAG_THRESHOLD_PX = 10;

export interface PointerGestureState {
  readonly isDown: boolean;
  readonly startX: number;
  readonly startY: number;
  readonly lastX: number;
  readonly lastY: number;
  readonly totalDistancePx: number;
  readonly isDragging: boolean;
}

export function createIdleGesture(): PointerGestureState {
  return {
    isDown: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    totalDistancePx: 0,
    isDragging: false,
  };
}

export function beginPointerGesture(x: number, y: number): PointerGestureState {
  return {
    isDown: true,
    startX: x,
    startY: y,
    lastX: x,
    lastY: y,
    totalDistancePx: 0,
    isDragging: false,
  };
}

export function movePointerGesture(
  prev: PointerGestureState,
  x: number,
  y: number,
  thresholdPx = CAMERA_DRAG_THRESHOLD_PX,
): {
  readonly next: PointerGestureState;
  readonly deltaX: number;
  readonly deltaY: number;
} {
  if (!prev.isDown) {
    return { next: prev, deltaX: 0, deltaY: 0 };
  }

  const deltaX = x - prev.lastX;
  const deltaY = y - prev.lastY;
  const stepDist = Math.hypot(deltaX, deltaY);
  const netDist = Math.hypot(x - prev.startX, y - prev.startY);
  const totalDistancePx = prev.totalDistancePx + stepDist;
  const isDragging =
    prev.isDragging || netDist >= thresholdPx || totalDistancePx >= thresholdPx * 1.4;

  return {
    next: {
      ...prev,
      lastX: x,
      lastY: y,
      totalDistancePx,
      isDragging,
    },
    deltaX,
    deltaY,
  };
}

/**
 * Resolves a completed pointer gesture on pointerup.
 * Returns `true` ONLY when the interaction was a clean tap (never a camera drag).
 */
export function isCleanTapGesture(gesture: PointerGestureState): boolean {
  return gesture.isDown && !gesture.isDragging;
}
