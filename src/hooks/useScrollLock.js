import { useEffect } from 'react';

/**
 * Hold the page still while an overlay is open.
 *
 * `body { overflow: hidden }` alone does NOT do this, and it was measured not
 * doing it: with an overlay open a wheel gesture still moved the page — 0 to 700
 * behind the currency prompt, and a 113px drift behind the preview takeover, so
 * a visitor was returned to a different scroll position than they left. The
 * viewport's scrolling box comes from the ROOT element, and `html` carries only
 * `overflow-x: clip` with `overflow-y: visible`, so `html` is what scrolls and
 * clipping `body` changes nothing.
 *
 * The obvious repair — `overflow-y: hidden` on `html` — is the one thing
 * index.css forbids: pairing `hidden` on one axis with `clip` on the other
 * coerces the `clip` to `hidden`, which turns `<html>` into a scroll container
 * and breaks every pinned section on the site. `position: fixed` on body would
 * work but repositions the document and risks losing the scroll offset.
 *
 * So the gesture is cancelled at the source. **Scrollable regions inside the
 * overlay keep working**: an event whose target sits inside a descendant that can
 * still scroll in the gesture's own direction is left alone. That exemption is
 * not a nicety — a blanket `preventDefault` made the mobile menu's primary CTA
 * unreachable by any means on viewports under ~700px tall, because the panel
 * overflowed and nothing could scroll it. The walk stops before `body`/`html` so
 * the page itself is never treated as the exempt scroller.
 *
 * React attaches wheel and touch handlers passively, so these are manual.
 */
export default function useScrollLock(active) {
  useEffect(() => {
    if (!active) return undefined;

    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    /** The nearest ancestor that is a scroll container with room left to move. */
    const scrollerWithRoom = (start, dy) => {
      let el = start instanceof Element ? start : null;

      while (el && el !== document.body && el !== document.documentElement) {
        const overflowY = getComputedStyle(el).overflowY;

        if (overflowY === 'auto' || overflowY === 'scroll') {
          const max = el.scrollHeight - el.clientHeight;
          if (max > 1) {
            if (dy < 0 && el.scrollTop > 0) return el;
            if (dy > 0 && el.scrollTop < max - 1) return el;
          }
        }

        el = el.parentElement;
      }

      return null;
    };

    const onWheel = (event) => {
      if (scrollerWithRoom(event.target, event.deltaY)) return;
      if (event.cancelable) event.preventDefault();
    };

    let lastTouchY = 0;
    const onTouchStart = (event) => {
      lastTouchY = event.touches[0] ? event.touches[0].clientY : 0;
    };

    const onTouchMove = (event) => {
      const y = event.touches[0] ? event.touches[0].clientY : 0;
      // Finger moving up means scrolling down, so the sign matches wheel deltaY.
      const dy = lastTouchY - y;
      lastTouchY = y;
      if (scrollerWithRoom(event.target, dy)) return;
      if (event.cancelable) event.preventDefault();
    };

    document.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
    };
  }, [active]);
}
