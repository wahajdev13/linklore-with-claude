import { useEffect } from 'react';
import { registerZone } from '../lib/stage';

/**
 * Publishes this section's atmosphere to the stage. While the element overlaps
 * the viewport its values are blended into the global particle field weighted by
 * screen coverage, so the air changes as you scroll between sections.
 *
 * density 0–1.6 · hue 280–360 · speed 0.4–2.4 · link 0–1 · glow 0.5–1.6 · sway 0–1.5
 */
export default function useZone(ref, cfg, focusRef) {
  const { density, hue, speed, link, glow, sway } = cfg || {};

  useEffect(() => {
    if (!ref.current) return undefined;
    return registerZone(ref.current, {
      density,
      hue,
      speed,
      link,
      glow,
      sway,
      focusRef,
    });
  }, [ref, focusRef, density, hue, speed, link, glow, sway]);
}
