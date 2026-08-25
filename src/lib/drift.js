/**
 * Per-element scroll-drift amplitudes, in px.
 *
 * Every element bound to `.drift` lags the scroll by `--pc * --drift`, so what
 * separates depth from a single rigid plane is that neighbours get *different*
 * amplitudes. All of them are exactly aligned at `--pc: 0` — the moment the
 * section is centred and being read — and separate only while in motion.
 *
 * The cycle length is 5 because it is coprime to every column count the catalog
 * actually uses (1, 2 and 3 — the catalog grid is a fixed three-up track, so only
 * the breakpoint feeds the count now, and the mobile testimonial stack tops out
 * at 2). A period sharing a factor with the column count would hand whole columns
 * the same amplitude and bring the rigid-plane look straight back; with 5,
 * neighbours always differ, so row-mates always differ at 2 and 3 up.
 *
 * Ordered so adjacent indices differ by at least 10px rather than ramping, which
 * would read as a tilt across the row instead of as depth.
 */
const AMPLITUDES = [10, 26, 16, 32, 20];

/** Amplitude for the nth element in a set, as a px string for `--drift`. */
export default function driftPx(index) {
  return `${AMPLITUDES[index % AMPLITUDES.length]}px`;
}
