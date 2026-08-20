import { useEffect } from 'react';
import { subscribe } from '../lib/stage';

/**
 * Publishes the normalized pointer position (−1..1 from the viewport centre) as
 * --px / --py on a single element. Children then parallax themselves in pure CSS
 * with their own depth multiplier:
 *
 *   transform: translate3d(calc(var(--px) * -24px), calc(var(--py) * -16px), 0)
 *
 * One subscriber drives an unlimited number of layers, and nothing re-renders.
 *
 * Epsilon-guarded, like useScene. These vars are read by descendants, so writing
 * them dirties style for the whole subtree — and the element this is applied to
 * is typically a section's entire content wrapper. Previously it wrote on every
 * frame whether or not the pointer had moved, because the smoothed value never
 * exactly reaches its target: an idle page paid for a full hero subtree style
 * recalc 60 times a second.
 */

const EPSILON = 0.002;

export default function usePointerVars(ref) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      !window.matchMedia('(pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      el.style.setProperty('--px', '0');
      el.style.setProperty('--py', '0');
      return undefined;
    }

    let lastX = 2;
    let lastY = 2;

    return subscribe((s) => {
      if (Math.abs(s.pointer.nx - lastX) > EPSILON) {
        lastX = s.pointer.nx;
        el.style.setProperty('--px', lastX.toFixed(3));
      }
      if (Math.abs(s.pointer.ny - lastY) > EPSILON) {
        lastY = s.pointer.ny;
        el.style.setProperty('--py', lastY.toFixed(3));
      }
    });
  }, [ref]);
}
