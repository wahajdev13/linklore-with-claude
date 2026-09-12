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
 *
 * The loop is also allowed to **sleep**, and to **demote itself**. Both are
 * about a weak phone rather than a laptop:
 *
 *  · `start`/`stop` used to be keyed only on the listener count, so a page
 *    nobody was touching still ran `blendZones()` over eight zones, eleven
 *    `approach()` calls and every subscriber at display refresh, forever. Now an
 *    idle stage stops — see `shouldSleep`. Sleeping is opt-*out*: a subscriber
 *    whose animation is driven by time rather than by scroll or pointer passes
 *    `{ continuous: true }`, and one of those is enough to keep the loop awake.
 *  · No static heuristic can promise "smooth on any phone", so `governor` also
 *    measures real frame time and steps the tier down when it is genuinely bad.
 *    It never steps back up — see `qualityCeiling`.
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

/** Device tiers, weakest first, so demoting is `rank − 1`. */
const TIERS = ['min', 'low', 'high'];

/**
 * How long every tracked value has to sit still before the loop stops.
 *
 * Two seconds rather than something tighter because the cheapest wake-up is the
 * one that never has to happen: a visitor who stops scrolling to read for a beat
 * and then carries on should not pay a stop and a start for it.
 */
const IDLE_SLEEP_S = 2;

/**
 * While asleep, one `setTimeout` probe per second re-enters the loop for exactly
 * one frame and lets it decide again.
 *
 * This is a safety net, not a mechanism. Every real wake source is wired up
 * below, but a *missed* one here means a permanently frozen page on the weakest
 * phones — the class of page-destroying bug this codebase keeps a list of. The
 * heartbeat turns that failure into ~1s of latency, and still removes ~98% of
 * the idle wake-ups, which is the entire point of sleeping.
 */
const HEARTBEAT_MS = 1000;

/**
 * Settle thresholds, one per unit. `velocity` is px/s, the pointer is px,
 * `focus.strength` is 0–1, and `air` is two different units — which is the whole
 * reason `hue` has its own.
 *
 * Every one of these values is produced by `approach`, which converges
 * geometrically, so any threshold above zero is reached in bounded time — but
 * *how much* time is set by the ratio of the starting gap to the threshold, and
 * `hue` is the one term measured in degrees. Zone hues run 316 → 292 → 314 → 322,
 * so an ordinary scroll between sections opens a gap of up to 30, and at the
 * blend rate of 2.2 closing that to the 0.01 the coefficients use takes
 * `ln(30 / 0.01) / 2.2` ≈ **3.6s** — on top of `IDLE_SLEEP_S`. Every other term
 * here settles inside a second, so hue alone decided when the loop could sleep,
 * and it was measured doing exactly that: a scroll at `min` tier left the stage
 * running at full rate for ~4–5s after the last scroll event, which is precisely
 * the cost sleeping exists to remove.
 *
 * 0.25 is chosen against hue's two real consumers in `ParticleField`, not picked
 * to hit a settle time. Sprite sets are keyed on a **6 degree** bucket, so no
 * change under 3 can select a different set at all; the link stroke is
 * `hsla(hue + 12, 88%, 74%)`, where a quarter-degree rotation moves every sRGB
 * channel by well under one representable step. It is still 24x tighter than the
 * bucket it feeds, and it brings the hue term's own settle time (~2.2s) close
 * enough to the rest that no single term dominates.
 */
const SETTLE_VELOCITY = 0.5;
const SETTLE_POINTER_PX = 0.05;
const SETTLE_POINTER_N = 0.0005;
const SETTLE_AIR = 0.01;
const SETTLE_HUE = 0.25;
const SETTLE_FOCUS = 0.0005;

/**
 * The adaptive governor. Frame time is smoothed over ~400ms and has to stay
 * above ~28ms (i.e. under ~36fps) for a sustained 1.5s before the tier drops.
 *
 * `GOVERNOR_WARMUP_S` skips mount cost and first image decodes, which are not
 * lag. `GOVERNOR_IGNORE_MS` skips *discontinuities* rather than slow frames — a
 * heartbeat probe, a tab coming back, a debugger pause, a long GC — because
 * feeding one of those into the average would demote a perfectly healthy page.
 */
const GOVERNOR_WARMUP_S = 2;
const GOVERNOR_FRAME_MS = 28;
const GOVERNOR_SUSTAIN_S = 1.5;
const GOVERNOR_EMA_S = 0.4;
const GOVERNOR_IGNORE_MS = 200;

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
  /** 'min' | 'low' | 'high' — drives particle counts, DPR cap, link rendering. */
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

/** Subscribers that need frames even when nothing is moving. Non-zero disables
 *  sleeping entirely, so low and high tier behave exactly as they always have. */
let continuousCount = 0;
let idleClock = 0;
/**
 * Non-null while asleep: the pending heartbeat probe.
 *
 * Together with `rafId` this is the whole of the loop's run state — asleep is
 * `rafId === null` with this set, fully stopped is both null. There used to be a
 * separate `sleeping` boolean alongside them, and the two could disagree:
 * `onVisibilityChange` halts the loop through `stop()`, which cleared the flag,
 * so `wake()`'s `if (!sleeping) return` then saw a stage that was not asleep and
 * declined to restart one that was not running either. A tab switch away and
 * back froze the stage for the rest of the session — scroll, pointer, resize and
 * the heartbeat all dead, since `stop()` clears the timer too. Derive the state
 * from what is actually scheduled; never mirror it in a flag.
 */
let heartbeatId = null;
/** True for the single frame a heartbeat probe buys, so a still-settled stage
 *  goes straight back to sleep instead of restarting the 2s countdown. */
let probing = false;

let frameMsEma = 16.7;
let slowClock = 0;
/**
 * The best tier the stage is allowed to be in. Starts at 'high' (no constraint)
 * and only ever moves down.
 *
 * It has to be a separate value from `stage.quality` because `onResize` re-derives
 * the tier from scratch, and a URL-bar toggle on a phone fires `resize` — so
 * without a ceiling to clamp against, the first scroll after a demotion would
 * silently undo it.
 */
let qualityCeiling = 'high';

const tierRank = (tier) => TIERS.indexOf(tier);

/** Clamp a freshly detected tier down to whatever the governor has allowed. */
const clampTier = (tier) =>
  tierRank(tier) > tierRank(qualityCeiling) ? qualityCeiling : tier;

function detectQuality() {
  if (typeof window === 'undefined') return 'low';

  const cores = navigator.hardwareConcurrency || 4;
  const memory = navigator.deviceMemory || 4;
  const coarse = !finePointerQuery.matches;
  const narrow = window.innerWidth < 900;

  // 'min' is for the devices the 'low' tier was still too expensive for: two
  // cores or less, a gigabyte of RAM or less, or an explicit Data Saver
  // preference — which is a statement about cost and battery, not just bytes, and
  // is worth honouring as one. The field renders a single still frame there.
  if (cores <= 2 || memory <= 1 || navigator.connection?.saveData === true) {
    return 'min';
  }

  if (cores <= 4 || memory <= 3 || (coarse && narrow)) return 'low';
  return 'high';
}

/**
 * Mirrors `stage.quality` onto <html> as `data-quality` so a stylesheet can gate
 * an effect on the *same* decision the canvas uses.
 *
 * A media query cannot express this: two of detectQuality's inputs —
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
  // Anything below 'high' renders at 1x. The particle sprites are a 64x64 source
  // drawn at `p.r * 7` — 3.5 to 27px — so they are downsampled at any DPR and
  // the extra resolution was buying nothing but 2.25x the fill. `ParticleField`
  // duplicates this cap for its pre-first-frame value; change both together.
  stage.view.dpr = Math.min(
    window.devicePixelRatio || 1,
    stage.quality === 'high' ? 2 : 1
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
  wake();
}

function onPointerLeave() {
  stage.pointer.engaged = false;
  wake();
}

function onScroll() {
  rawScroll = window.scrollY;
  wake();
}

/**
 * The one place the device tier is re-derived. Wired to `resize`,
 * `orientationchange` **and** the pointer media query, because any of the three
 * can change the answer independently.
 */
function onResize() {
  stage.quality = clampTier(detectQuality());
  stage.finePointer = finePointerQuery.matches;
  publishQuality();
  measureViewport();
  zonesDirty = true;
  wake();
}

function onVisibilityChange() {
  if (document.hidden) {
    // rAF does not run in a background tab anyway, but the heartbeat is a
    // `setTimeout` and would keep firing — so stop everything explicitly.
    stop();
    return;
  }
  // `start` resets `lastFrame`, so `dt` cannot blow up across the gap.
  wake();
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

/**
 * Step the tier down when measured frame time says the device cannot keep up.
 *
 * Demote-only, on purpose. A governor that promotes oscillates: it lowers the
 * cost, frames get cheap, it raises the cost again, and the visitor watches the
 * page hunt. One decision per session per step is enough.
 */
function governor(rawMs, dt) {
  // The preview pane throttles rAF to ~1 frame per 2000ms when backgrounded,
  // which the `dt` clamp faithfully reports as a 50ms frame. Without this gate
  // the governor demotes every session that was ever in a background tab.
  if (document.hidden) {
    slowClock = 0;
    return;
  }
  if (stage.time < GOVERNOR_WARMUP_S) return;
  if (rawMs <= 0 || rawMs > GOVERNOR_IGNORE_MS) return;

  frameMsEma += (rawMs - frameMsEma) * (1 - Math.exp(-dt / GOVERNOR_EMA_S));

  if (frameMsEma <= GOVERNOR_FRAME_MS) {
    slowClock = 0;
    return;
  }

  slowClock += dt;
  if (slowClock < GOVERNOR_SUSTAIN_S) return;

  slowClock = 0;
  const next = TIERS[Math.max(0, tierRank(stage.quality) - 1)];
  if (next === stage.quality) return;

  qualityCeiling = next;
  stage.quality = next;
  publishQuality();
  // The DPR cap follows the tier, but `measureViewport` reads `scrollHeight` —
  // so defer it to the next frame's read phase rather than forcing a synchronous
  // layout here, on a device that has just told us it is struggling.
  zonesDirty = true;
  // Judge the new tier on its own frames, not on the ones that condemned the old.
  frameMsEma = GOVERNOR_FRAME_MS;
}

/**
 * Is every value the stage smooths now at rest?
 *
 * Each term is compared in its own unit rather than against one shared epsilon.
 * `air` is included even though its only consumer is the particle field, which by
 * definition is not subscribed when this can return true — a value that is still
 * visibly moving is not settled, whoever happens to be reading it.
 */
function isSettled(airTarget) {
  if (Math.abs(stage.scroll.velocity) > SETTLE_VELOCITY) return false;

  const p = stage.pointer;
  if (p.engaged) return false;
  if (Math.abs(p.sx - p.x) > SETTLE_POINTER_PX) return false;
  if (Math.abs(p.sy - p.y) > SETTLE_POINTER_PX) return false;
  if (Math.abs(p.nx - ((p.x / stage.view.w) * 2 - 1)) > SETTLE_POINTER_N) {
    return false;
  }
  if (Math.abs(p.ny - ((p.y / stage.view.h) * 2 - 1)) > SETTLE_POINTER_N) {
    return false;
  }

  for (const key of AIR_KEYS) {
    const epsilon = key === 'hue' ? SETTLE_HUE : SETTLE_AIR;
    if (Math.abs(stage.air[key] - airTarget[key]) > epsilon) return false;
  }

  return (
    Math.abs(stage.focus.strength - stage.focus.targetStrength) <= SETTLE_FOCUS
  );
}

function shouldSleep(airTarget, dt) {
  if (continuousCount > 0) {
    idleClock = 0;
    probing = false;
    return false;
  }

  if (!isSettled(airTarget)) {
    idleClock = 0;
    probing = false;
    return false;
  }

  // Real elapsed time, not a nominal `1 / 60` per frame. `IDLE_SLEEP_S` is
  // documented and reasoned about in seconds, and a per-frame constant only
  // agrees with that on a 60Hz display running at rate. It got the sign of the
  // error backwards everywhere else: 120Hz slept after 1s, while a phone
  // managing 30fps waited 4s and one managing 20fps waited 6 — so the weakest
  // devices, the entire reason sleeping exists, were the slowest to start
  // saving. `dt` is already clamped to 0.05, so a stall cannot overshoot.
  idleClock += dt;
  return probing || idleClock >= IDLE_SLEEP_S;
}

function frame(now) {
  const rawMs = lastFrame ? now - lastFrame : 0;
  const dt = lastFrame ? clamp(rawMs / 1000, 0.001, 0.05) : 0.016;
  lastFrame = now;
  stage.time += dt;

  governor(rawMs, dt);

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
  listeners.forEach((entry) => entry.fn(stage, dt));

  // A subscriber may unsubscribe from inside its own callback, and scheduling
  // another frame here would resurrect a loop with nothing left in it. No caller
  // currently empties the set this way — `ParticleField` swaps its live
  // subscription for a size watcher on demotion, and does it in the order that
  // never passes through zero — so this is a guard, not a mechanism. Keep it:
  // the alternative is a rAF chain running against an empty listener set.
  if (listeners.size === 0) {
    rafId = null;
    return;
  }

  if (shouldSleep(airTarget, dt)) {
    sleep();
    return;
  }

  rafId = requestAnimationFrame(frame);
}

function bind() {
  if (bound) return;
  bound = true;

  stage.quality = clampTier(detectQuality());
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
      wake();
    });
  }

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  document.addEventListener('visibilitychange', onVisibilityChange);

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

/** Full halt: no rAF, no heartbeat — the state before first subscribe. */
function stop() {
  if (heartbeatId !== null) {
    clearTimeout(heartbeatId);
    heartbeatId = null;
  }
  probing = false;
  if (rafId === null) return;
  cancelAnimationFrame(rafId);
  rafId = null;
}

function sleep() {
  stop();
  idleClock = 0;
  heartbeatId = setTimeout(heartbeat, HEARTBEAT_MS);
}

function heartbeat() {
  heartbeatId = null;
  if (listeners.size === 0 || document.hidden) return;
  probing = true;
  start();
}

/** Any activity at all. Cheap enough to call from a passive scroll listener. */
function wake() {
  idleClock = 0;
  probing = false;
  // Keyed on whether a frame is actually scheduled, never on a flag saying why
  // one isn't. Asleep and halted-while-hidden are the same thing from here: no
  // rAF pending, so one has to be scheduled. `stop()` first because sleeping
  // leaves a heartbeat timer behind, and starting without clearing it would buy
  // a pointless probe frame a second later.
  if (rafId !== null) return;
  stop();
  if (listeners.size > 0 && !document.hidden) start();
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
 *
 * Pass `{ continuous: true }` when the animation is a function of *time* — a
 * count-up, a carousel timer, the drifting particle field. Anything driven by
 * scroll or pointer position must not: those have wake sources, and opting in
 * would keep the loop running on an idle page, which is the cost this exists to
 * remove. One continuous subscriber disables sleeping for everybody.
 */
export function subscribe(listener, options) {
  if (typeof window === 'undefined') return () => {};

  bind();
  const entry = { fn: listener, continuous: options?.continuous === true };
  listeners.add(entry);
  if (entry.continuous) continuousCount += 1;

  wake();
  if (rafId === null && !document.hidden) start();

  return () => {
    if (!listeners.delete(entry)) return;
    if (entry.continuous) continuousCount -= 1;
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
  wake();

  return () => {
    zoneResizeObserver?.unobserve(el);
    zones.delete(id);
    if (focusEl && focusEl === cfg.focusRef?.current) focusEl = null;
    zonesDirty = true;
    wake();
  };
}

/** Read-only snapshot helpers for components that need a value outside a frame. */
export function isReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export { clamp, approach, DEFAULT_AIR };
