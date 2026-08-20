/**
 * rAF-driven smooth scroll. Custom rather than `scroll-behavior: smooth` so the
 * easing matches the rest of the motion language, and so the URL hash is only
 * written once the travel finishes (no jumping mid-animation).
 */

/** Fallback when the nav hasn't mounted yet — matches `--nav-h` (5.5rem). */
const NAV_FALLBACK = 88;

/**
 * Measure the floating nav rather than hardcoding a number. The pill changes
 * height when the page scrolls and again at the `sm` breakpoint, so a fixed
 * constant left section headings tucked underneath it.
 */
function getNavClearance() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return NAV_FALLBACK;
  return Math.round(nav.getBoundingClientRect().height) + 16;
}

/**
 * Record the section in the URL without adding a history entry.
 *
 * `pushState` was wrong twice over: it went behind React Router's back, leaving
 * the router's internal history out of step, and it added an entry for every
 * single section jump — so leaving the page meant pressing Back once per link
 * the visitor had clicked. The path is preserved rather than hardcoded to `/`.
 */
function writeHash(targetId) {
  const { pathname, search } = window.location;
  window.history.replaceState(
    window.history.state,
    '',
    `${pathname}${search}#${targetId}`
  );
}

export function smoothScrollTo(targetId, duration = 700) {
  const targetElement = document.getElementById(targetId);
  if (!targetElement) return;

  const targetPosition = Math.max(
    targetElement.getBoundingClientRect().top +
      window.scrollY -
      getNavClearance(),
    0
  );
  const startPosition = window.scrollY;
  const distance = targetPosition - startPosition;
  let start = null;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo(0, targetPosition);
    writeHash(targetId);
    return;
  }

  // Cubic easing out function for smooth deceleration
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

  const step = (timestamp) => {
    if (!start) start = timestamp;
    const progress = timestamp - start;
    const percentage = Math.min(progress / duration, 1);

    window.scrollTo(0, startPosition + distance * easeOutCubic(percentage));

    if (progress < duration) {
      window.requestAnimationFrame(step);
    } else {
      writeHash(targetId);
    }
  };

  window.requestAnimationFrame(step);
}
