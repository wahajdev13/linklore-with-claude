import { useEffect } from 'react';
import { approach, clamp, subscribe } from '../lib/stage';

/**
 * Publishes scroll progress for a section as CSS custom properties, so the
 * choreography lives in CSS `calc()` instead of React state:
 *
 *   --p    0 → 1   section entering the bottom of the viewport → leaving the top
 *   --pc  −1 → 1   below the viewport centre → above it (0 = perfectly centred)
 *   --pp   0 → 1   pinned progress: scroll travel of a tall sticky section
 *   --pps  0 → 1   the same, smoothed  (pinned only)
 *   --vel −1 → 1   normalized scroll velocity (pinned only)
 *
 * There is deliberately no smoothed `--pc`. One briefly existed (`--pcs`) and was
 * written on every frame with no epsilon guard, which cost a style invalidation
 * across the whole section subtree on every frame of an idle page — measured at
 * 1.00 writes/frame with no scroll and no pointer, against the "an idle page does
 * no style work" rule in index.css. `--pc` is raw, and that is fine for the small
 * amplitudes it drives: over a section's full travel a 10–30px drift moves well
 * under a pixel per frame, so there is no jitter to smooth away. Only the pinned
 * horizontal sequence, where a transform is welded to scroll at full viewport
 * scale, actually needs the eased `--pps`.
 *
 * `--pps` and `--vel` are what separate scroll-driven motion that feels authored
 * from motion that feels like a dragged carousel. Binding a transform straight to
 * `--pp` welds it to the wheel: every jitter in the input shows up in the output.
 * `--pps` eases toward `--pp` at a rate the Scene chooses (`smooth`), so the
 * motion carries momentum and settles instead of stopping dead. `--vel` lets an
 * element lean into the direction of travel — the small, directional lag that
 * reads as weight.
 *
 * Offsets are cached and only re-measured on resize, so the frame loop never
 * touches layout.
 *
 * Writes are epsilon-guarded. Setting a custom property on a <section> dirties
 * style for every descendant that might reference it, and these sections hold
 * hundreds of nodes — so a page sitting still must do zero style work. Without
 * the guard, `toFixed` produced a fresh string every frame forever, because the
 * smoothed values approach their target asymptotically and never quite land.
 */

/** Below this, a change is invisible: ~0.2% of a section's travel. */
const EPSILON = 0.002;

/**
 * Default fraction of the gap closed per second. ~6 reads as weight, not lag.
 *
 * Overridable per Scene (`smooth`) because the right rate depends on how much
 * screen the motion covers. The hero and the featured card move one card-sized
 * element a short distance, and 6 settles those without visible drag. The
 * pinned sequence slides three full-width planes across the whole stage, where
 * the same rate makes the track stop almost the instant the input does — so
 * holding the Down arrow ran the three steps past faster than they could be
 * read. A lower rate there lets the planes keep gliding after the key is
 * released, which is time spent reading instead of scrolling.
 *
 * Lowering it cannot disturb a section's solved geometry: smoothing changes how
 * fast `--pps` crosses 0→1 and how far it trails `--pp`, and since `approach`
 * only ever moves toward an already-clamped target it never leaves that range.
 */
const SMOOTH_RATE = 6;

/** Scroll speed (px/s) that maps to a full-strength lean. */
const VELOCITY_SCALE = 2400;

export default function useScene(ref, { pin = false, smooth = SMOOTH_RATE } = {}) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let top = 0;
    let height = 1;
    let visible = false;
    let lastP = -1;
    let lastPc = -2;
    let lastPp = -1;
    let lastPps = -1;
    let lastVel = -2;
    let smoothPp = null;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      top = rect.top + window.scrollY;
      height = rect.height || 1;
    };

    measure();

    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(el);
    window.addEventListener('resize', measure);

    // Skip the maths entirely while the section is nowhere near the screen.
    //
    // The same boundary also parks this section's ambient light rig. A CSS
    // animation is not paused when its element leaves the viewport — the
    // compositor keeps producing a frame every vsync for the life of the tab —
    // and the orbs and beams are large, permanently promoted layers (measured at
    // 1440x900: 17 always-running elements covering 8,638,939px², 6.7x the
    // viewport, most of it more than a screen away at any moment). `.anim-orb`
    // and `.anim-beam` were already gated, but on the device *tier*, so the whole
    // fix was inactive on the desktop where the stutter was measured. Visibility
    // is the axis that actually matches the cost. See `.scene-idle` in index.css.
    //
    // No new observer and no scroll listener: this is the observer that already
    // exists, and IntersectionObserver only fires on a boundary crossing, so the
    // class write needs no epsilon guard the way the property writes below do.
    const visibility = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        el.classList.toggle('scene-idle', !visible);
      },
      { rootMargin: '25% 0px' }
    );
    visibility.observe(el);

    const unsubscribe = subscribe((s, dt) => {
      if (!visible) return;

      const vh = s.view.h;
      const travel = height + vh;
      const p = clamp((s.scroll.y + vh - top) / travel, 0, 1);
      const pc = clamp(
        (s.scroll.y + vh / 2 - (top + height / 2)) / (travel / 2),
        -1,
        1
      );

      if (Math.abs(p - lastP) > EPSILON) {
        lastP = p;
        el.style.setProperty('--p', p.toFixed(4));
      }

      // `--pc` has exactly two consumers, `.drift` and `.drift-media`, and both are
      // resolved to `transform: none` by the `:root:not([data-quality='high'])`
      // gate in `index.css`. On a phone this write would therefore dirty style for
      // a whole section subtree on every frame to feed a transform that no longer
      // moves anything — and that is every phone in portrait, since
      // `detectQuality` returns 'low' for `coarse && innerWidth < 900`.
      //
      // The condition here and the CSS selector are complements of each other on
      // purpose, and have to stay that way. When this comment was written the CSS
      // rule did not actually exist, so the write was correctly skipped while ~26
      // elements went on resolving `translate3d(0, 0px, 0)` — a permanent
      // compositor layer each, for motion that was already frozen. Either half
      // alone is worse than neither.
      //
      // The tier is read inside the loop, never once at mount: `ParticleField`
      // re-reads it every frame for exactly this reason, so a desktop window
      // narrowed to phone width takes effect instead of keeping the desktop
      // behaviour for the rest of the session. It also means a governor demotion
      // mid-session is picked up here on the next frame.
      //
      // `lastPc` is deliberately NOT updated while skipping. A flip back to high
      // tier then differs from the stale value by more than EPSILON and writes on
      // the next frame, instead of being swallowed by the guard and leaving the
      // drift frozen at whatever offset it held when the tier changed.
      if (s.quality === 'high' && Math.abs(pc - lastPc) > EPSILON) {
        lastPc = pc;
        el.style.setProperty('--pc', pc.toFixed(4));
      }

      if (!pin) return;

      const vel = clamp(s.scroll.velocity / VELOCITY_SCALE, -1, 1);
      if (Math.abs(vel - lastVel) > 0.004) {
        lastVel = vel;
        el.style.setProperty('--vel', vel.toFixed(3));
      }

      const span = Math.max(height - vh, 1);
      const pp = clamp((s.scroll.y - top) / span, 0, 1);

      if (Math.abs(pp - lastPp) > EPSILON) {
        lastPp = pp;
        el.style.setProperty('--pp', pp.toFixed(4));
      }

      smoothPp = smoothPp === null ? pp : approach(smoothPp, pp, smooth, dt);
      if (Math.abs(smoothPp - lastPps) > EPSILON) {
        lastPps = smoothPp;
        el.style.setProperty('--pps', smoothPp.toFixed(4));
      }
    });

    return () => {
      unsubscribe();
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener('resize', measure);
      // The effect can re-run (pin/smooth change) on a node that stays mounted;
      // without this the section could be left permanently parked.
      el.classList.remove('scene-idle');
    };
  }, [ref, pin, smooth]);
}
