/**
 * The stage — one requestAnimationFrame conductor for the entire site.
 *
 * Every ambient effect (particles, cursor aura, scroll-driven scenes) reads from
 * a single shared state object updated once per frame. This is deliberate: a
 * dozen components each running their own rAF loop and their own pointermove
 * listener is how a page like this dies on a mid-range laptop.
 *
 * The frame loop performs NO layout reads. Zone geometry is cached in document
 * space and refreshed only when something actually changes size (ResizeObserver,
 * window resize), so blending the atmosphere is pure arithmetic against
 * `scroll.y`. This matters because rAF callbacks are not always preceded by a
 * clean layout — anything that mutates the DOM between frames (a React render,
 * an IntersectionObserver adding a reveal class) leaves the tree dirty, and the
 * first getBoundingClientRect() after that forces a full synchronous recalc of a
 * document full of clip-paths, filters and clamp() type.
 *
 * Subscriber callbacks must only write. Anything needing a rect caches it
 * outside the loop (see useScene, useMagnetic, Tilt).
 */

const AIR_KEYS = ['density', 'hue', 'speed', 'link', 'glow', 'sway'];

/** Neutral atmosphere used before any zone claims the viewport. */
const DEFAULT_AIR = {
  density: 0.85,
  hue: 322,
  speed: 1,
  link: 0.5,
  glow: 1,
  sway: 0.4,
};

/** Focus elements can sit inside sticky containers, so their document position
 *  genuinely moves. Re-read at ~10Hz instead of caching — imperceptible for a
 *  gentle particle gather, and only while a focus zone is on screen at all. */
const FOCUS_REMEASURE_S = 0.1;

/**
 * Constructed once, then read on every detection pass.
 *
 * Module scope rather than a call inside `detectQuality` because `onResize` fires
 * continuously through a window drag, and because `bind` needs the same object to
 * subscribe to: a pointer capability change is not always accompanied by a
 * resize, and until it was listened for the tier could latch. See `bind`.
 */
const finePointerQuery =
  typeof window === 'undefined' ? null : window.matchMedia('(pointer: fine)');

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

/** Frame-rate independent approach — rate is "fraction closed per second". */
const approach = (current, target, rate, dt) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

export const stage = {
  time: 0,
  /** 'high' | 'low' — drives particle counts, DPR cap, link rendering. */
  quality: 'high',
  reduced: false,
  finePointer: false,
  view: { w: 1, h: 1, dpr: 1 },
  pointer: {
    /** Raw viewport coords. */
    x: 0,
    y: 0,
    /** Smoothed viewport coords (what visuals should follow). */
    sx: 0,
    sy: 0,
    /** Normalized −1..1 from viewport centre, smoothed. */
    nx: 0,
    ny: 0,
    /** True once the user has actually moved a fine pointer. */
    engaged: false,
  },
  scroll: {
    y: 0,
    /** px/second, smoothed. Negative = scrolling up. */
    velocity: 0,
    /** 0..1 through the whole document. */
    progress: 0,
  },
  air: { ...DEFAULT_AIR },
  /** Point that particles drift toward, published by focus zones. */
  focus: { x: 0, y: 0, strength: 0, targetStrength: 0 },
};

const listeners = new Set();
const zones = new Map();

let rafId = null;
let lastFrame = 0;
let zoneKey = 0;
let bound = false;
let rawScroll = 0;
let prevScroll = 0;
let docHeight = 1;
/** Set whenever cached zone geometry may be stale. Cleared inside the frame. */
let zonesDirty = true;
let zoneResizeObserver = null;
let focusEl = null;
let focusClock = FOCUS_REMEASURE_S;

function detectQuality() {
  if (typeof window === 'undefined') return 'low';

  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const coarse = !finePointerQuery.matches;
  const narrow = window.innerWidth < 900;

  if (cores <= 4 || memory <= 3 || (coarse && narrow)) return 'low';
  return 'high';
}

/**
 * Mirrors `stage.quality` onto <html> as `data-quality` so a stylesheet can gate
 * an effect on the *same* decision the canvas uses.
 *
 * A media query cannot express this: two of detectQuality's three inputs —
 * `hardwareConcurrency` and `deviceMemory` — have no CSS equivalent, so a
 * `(pointer: coarse) and (max-width: 899px)` gate would catch only the phone
 * branch and silently disagree with the JS one on a 4-core desktop.
 *
 * Guarded on change: writing to `dataset` invalidates style for the entire
 * document, and `onResize` fires continuously through a window drag.
 */
function publishQuality() {
  const root = document.documentElement;
  if (root.dataset.quality !== stage.quality) {
    root.dataset.quality = stage.quality;
  }
}

function measureViewport() {
  stage.view.w = window.innerWidth;
  stage.view.h = window.innerHeight;
  stage.view.dpr = Math.min(
    window.devicePixelRatio || 1,
    stage.quality === 'high' ? 2 : 1.5
  );
  docHeight = Math.max(
    document.documentElement.scrollHeight - window.innerHeight,
    1
  );
}

function onPointerMove(event) {
  stage.pointer.x = event.clientX;
  stage.pointer.y = event.clientY;
  stage.pointer.engaged = true;
}

function onPointerLeave() {
  stage.pointer.engaged = false;
}

function onScroll() {
  rawScroll = window.scrollY;
}

/**
 * The one place the device tier is re-derived. Wired to `resize`,
 * `orientationchange` **and** the pointer media query, because any of the three
 * can change the answer independently.
 */
function onResize() {
  stage.quality = detectQuality();
  stage.finePointer = finePointerQuery.matches;
  publishQuality();
  measureViewport();
  zonesDirty = true;
}

/** The one place zone layout is read. Runs on register, on resize, and whenever
 *  a zone element changes size — never on a steady-state frame. */
function measureZoneGeometry() {
  zonesDirty = false;
  const scrollY = window.scrollY;

  zones.forEach((zone) => {
    if (!zone.el || !zone.el.isConnected) {
      zone.height = 0;
      return;
    }
    const rect = zone.el.getBoundingClientRect();
    zone.top = rect.top + scrollY;
    zone.height = rect.height || 1;
  });

  measureViewport();
}

/**
 * Blend every zone currently overlapping the viewport into `stage.air`, weighted
 * by how much of the viewport each one occupies. Sections therefore cross-fade
 * their atmosphere instead of snapping at a boundary.
 *
 * Pure arithmetic — cached document-space geometry against the current scroll.
 */
function blendZones() {
  const vh = stage.view.h;
  const scrollY = rawScroll;
  const totals = { density: 0, hue: 0, speed: 0, link: 0, glow: 0, sway: 0 };
  let weightSum = 0;
  let bestWeight = 0;
  let bestEl = null;

  zones.forEach((zone) => {
    if (!zone.height) return;

    const top = zone.top - scrollY;
    const bottom = top + zone.height;
    const overlap = Math.min(bottom, vh) - Math.max(top, 0);

    if (overlap <= 0) {
      zone.weight = 0;
      return;
    }

    const weight = clamp(overlap / vh, 0, 1);
    zone.weight = weight;
    weightSum += weight;

    for (const key of AIR_KEYS) {
      const value = zone.cfg[key] ?? DEFAULT_AIR[key];
      totals[key] += value * weight;
    }

    const candidate = zone.cfg.focusRef?.current;
    if (candidate && weight > bestWeight) {
      bestWeight = weight;
      bestEl = candidate;
    }
  });

  const target = { ...DEFAULT_AIR };
  if (weightSum > 0) {
    for (const key of AIR_KEYS) target[key] = totals[key] / weightSum;
  }

  if (bestEl !== focusEl) {
    focusEl = bestEl;
    // Re-read on the next frame so the gather starts from the right place.
    focusClock = FOCUS_REMEASURE_S;
  }
  stage.focus.targetStrength = bestEl ? bestWeight : 0;

  return target;
}

function frame(now) {
  const dt = lastFrame ? clamp((now - lastFrame) / 1000, 0.001, 0.05) : 0.016;
  lastFrame = now;
  stage.time += dt;

  // ── Read phase — only ever runs when geometry actually changed ──
  if (zonesDirty) measureZoneGeometry();

  // ── Compute phase ──
  const airTarget = blendZones();

  stage.scroll.y = rawScroll;
  stage.scroll.progress = clamp(rawScroll / docHeight, 0, 1);
  const instantVelocity = (rawScroll - prevScroll) / dt;
  prevScroll = rawScroll;
  stage.scroll.velocity = approach(stage.scroll.velocity, instantVelocity, 9, dt);

  const p = stage.pointer;
  p.sx = approach(p.sx, p.x, 7, dt);
  p.sy = approach(p.sy, p.y, 7, dt);
  p.nx = approach(p.nx, (p.x / stage.view.w) * 2 - 1, 5, dt);
  p.ny = approach(p.ny, (p.y / stage.view.h) * 2 - 1, 5, dt);

  for (const key of AIR_KEYS) {
    stage.air[key] = approach(stage.air[key], airTarget[key], 2.2, dt);
  }

  // Throttled focus rect — the only layout read that can happen on a normal
  // frame, and only while some section is actively gathering particles.
  if (focusEl) {
    focusClock += dt;
    if (focusClock >= FOCUS_REMEASURE_S) {
      focusClock = 0;
      const rect = focusEl.getBoundingClientRect();
      stage.focus.x = rect.left + rect.width / 2;
      stage.focus.y = rect.top + rect.height / 2;
    }
  }

  stage.focus.strength = approach(
    stage.focus.strength,
    stage.focus.targetStrength,
    3,
    dt
  );

  // ── Write phase ──
  listeners.forEach((listener) => listener(stage, dt));

  rafId = requestAnimationFrame(frame);
}

function bind() {
  if (bound) return;
  bound = true;

  stage.quality = detectQuality();
  publishQuality();
  stage.finePointer = finePointerQuery.matches;
  stage.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  measureViewport();
  rawScroll = window.scrollY;
  prevScroll = rawScroll;
  stage.pointer.x = window.innerWidth / 2;
  stage.pointer.y = window.innerHeight / 2.4;
  stage.pointer.sx = stage.pointer.x;
  stage.pointer.sy = stage.pointer.y;

  // A section's height changes when Firestore content lands or a filter runs, so
  // geometry is invalidated by observation rather than re-read every frame.
  if (typeof ResizeObserver !== 'undefined') {
    zoneResizeObserver = new ResizeObserver(() => {
      zonesDirty = true;
    });
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);

  // Detection must be reactive, not latched. `detectQuality` reads pointer
  // capability, and that can change without a resize — so without this listener
  // the tier was decided once and kept for the session.
  //
  // Measured: switching on DevTools device emulation fires `resize` *before* the
  // emulated touch pointer is reported, so `coarse` was still false, the tier
  // latched 'high', and a 375x812 viewport ran the full desktop field — 173
  // sprite blits and 46 link segments per frame at 60fps, where the corrected
  // tier draws 41 and 0 at 32fps. Nothing ever re-ran the detection, because a
  // resize was the only thing that could and it had already been and gone. Same
  // failure on any device whose pointer capability changes mid-session.
  finePointerQuery.addEventListener('change', onResize);
}

function start() {
  if (rafId !== null) return;
  lastFrame = 0;
  rafId = requestAnimationFrame(frame);
}

function stop() {
  if (rafId === null) return;
  cancelAnimationFrame(rafId);
  rafId = null;
}

/**
 * Force the stage to initialise now. Anything that reads `stage.quality`,
 * `stage.finePointer` or the viewport *before* it subscribes must call this
 * first, or it will read the pre-detection defaults.
 */
export function primeStage() {
  if (typeof window === 'undefined') return;
  bind();
}

/**
 * Subscribe to the frame loop. The callback receives (stage, dt) and should do
 * writes only — never layout reads.
 */
export function subscribe(listener) {
  if (typeof window === 'undefined') return () => {};

  bind();
  listeners.add(listener);
  if (listeners.size === 1) start();

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) stop();
  };
}

/**
 * Register an element as an atmosphere zone. While it overlaps the viewport its
 * config is blended into `stage.air` proportionally to how much of the screen
 * it covers.
 */
export function registerZone(el, cfg = {}) {
  if (!el) return () => {};

  bind();
  const id = ++zoneKey;
  zones.set(id, { el, cfg, weight: 0, top: 0, height: 0 });
  zonesDirty = true;
  zoneResizeObserver?.observe(el);

  return () => {
    zoneResizeObserver?.unobserve(el);
    zones.delete(id);
    if (focusEl && focusEl === cfg.focusRef?.current) focusEl = null;
  };
}

/** Read-only snapshot helpers for components that need a value outside a frame. */
export function isReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { clamp, approach, DEFAULT_AIR };
