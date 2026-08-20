import { useEffect, useRef } from 'react';
import { clamp } from '../lib/stage';

/**
 * Magnetic pull toward the cursor. Writes --mx/--my (px) consumed by `.magnet`.
 * The bounding box is measured on enter, not on every move — a magnetic button
 * that forces layout on pointermove is worse than no magnetic button.
 */
export default function useMagnetic({ strength = 0.3, max = 16 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let rect = null;

    const release = () => {
      rect = null;
      el.dataset.active = 'false';
      el.style.setProperty('--mx', '0');
      el.style.setProperty('--my', '0');
    };

    const onEnter = () => {
      rect = el.getBoundingClientRect();
      el.dataset.active = 'true';
    };

    const onMove = (event) => {
      if (!rect) rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      el.style.setProperty('--mx', clamp(dx * strength, -max, max).toFixed(2));
      el.style.setProperty('--my', clamp(dy * strength, -max, max).toFixed(2));
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', release);
    el.addEventListener('blur', release);

    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', release);
      el.removeEventListener('blur', release);
    };
  }, [strength, max]);

  return ref;
}
