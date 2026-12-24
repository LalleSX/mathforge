import { useMemo, useState } from 'react';
import type { Frame, Viewport } from '@/engine/visualization/viewport.ts';
import { containEqual } from '@/engine/visualization/viewport.ts';

interface FittedView {
  readonly view: Viewport;
  readonly onFrameChange: (f: Frame) => void;
}

/** A view of the region with the same unit on both axes, so circles, angles and reflections look right. */
export function useEqualView(region: Viewport): FittedView {
  const [frame, onFrameChange] = useState<Frame>({ width: 1, height: 1 });
  const view = useMemo(() => containEqual(region, frame), [region, frame]);
  return { view, onFrameChange };
}

/** The same for a square centred at the origin. */
export function useSquareView(radius: number): FittedView {
  const region = useMemo<Viewport>(() => ({ xMin: -radius, xMax: radius, yMin: -radius, yMax: radius }), [radius]);
  return useEqualView(region);
}
