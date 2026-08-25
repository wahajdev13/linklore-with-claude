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

    /** Every ancestor scroll container between `start` and `body`, innermost
     *  first. Returns the candidates only — whether any of them still has room
     *  is a separate, cheap question answered per move below.
     *
     *  This half is the expensive one: `getComputedStyle` plus
     *  `scrollHeight`/`clientHeight` is a forced style-and-layout flush,
     *  repeated once per ancestor from the touch target up to `body` — 6–10
     *  levels deep inside the mobile menu or the preview takeover.
     *
     *  It used to run on every single `touchmove`, which is the worst place on
     *  the page to force layout: `touchmove` is registered `{ passive: false }`
     *  so the compositor cannot commit the gesture until the handler returns,
     *  and it fires at the panel's refresh rate — 120Hz on a lot of current
     *  Android hardware. Every millisecond spent here was directly visible as
     *  finger lag, on exactly the overlays a phone uses most (mobile menu,
     *  currency prompt, preview takeover, order review).
     *
     *  Which elements *can* scroll cannot change mid-gesture, so the list is
     *  resolved once on `touchstart` and reused for the whole move stream.
     *  Keeping the whole list rather than just the innermost preserves scroll
     *  chaining: when an inner region runs out, the gesture must still pass to
     *  an outer one that has room instead of being cancelled. */
    const ancestorScrollers = (start) => {
      const found = [];
      let el = start instanceof Element ? start : null;

      while (el && el !== document.body && el !== document.documentElement) {
        const overflowY = getComputedStyle(el).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') found.push(el);
        el = el.parentElement;
      }

      return found;
    };

    /** Can any cached scroller still move in the gesture's own direction?
     *
     *  `scrollTop`/`scrollHeight`/`clientHeight` on a known handful of elements,
     *  against layout that is already clean by the time a move event runs — the
     *  flush came from the `getComputedStyle` walk above, not from these. It has
     *  to be re-checked per move rather than cached: a region runs out of room
     *  mid-gesture, and the lock must take over at exactly that moment. */
    const anyHasRoom = (scrollers, dy) => {
      for (let i = 0; i < scrollers.length; i += 1) {
        const el = scrollers[i];
        const max = el.scrollHeight - el.clientHeight;
        if (max <= 1) continue;
        if (dy < 0 && el.scrollTop > 0) return true;
        if (dy > 0 && el.scrollTop < max - 1) return true;
      }
      return false;
    };

    // Pointer devices are not the constrained case and a wheel event carries no
    // gesture start, so wheel resolves its ancestors inline as it always has.
    const onWheel = (event) => {
      if (anyHasRoom(ancestorScrollers(event.target), event.deltaY)) return;
      if (event.cancelable) event.preventDefault();
    };

    let lastTouchY = 0;
    let gestureScrollers = [];
    const onTouchStart = (event) => {
      lastTouchY = event.touches[0] ? event.touches[0].clientY : 0;
      gestureScrollers = ancestorScrollers(event.target);
    };

    const onTouchMove = (event) => {
      const y = event.touches[0] ? event.touches[0].clientY : 0;
      // Finger moving up means scrolling down, so the sign matches wheel deltaY.
      const dy = lastTouchY - y;
      lastTouchY = y;
      if (anyHasRoom(gestureScrollers, dy)) return;
      if (event.cancelable) event.preventDefault();
    };

    // Drop the element references so a closed overlay's nodes are not retained.
    const onTouchEnd = () => {
      gestureScrollers = [];
    };

    document.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('touchcancel', onTouchEnd, { passive: true });

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('wheel', onWheel);
      document.removeEventListener('touchstart', onTouchStart);
      document.removeEventListener('touchmove', onTouchMove);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [active]);
}
