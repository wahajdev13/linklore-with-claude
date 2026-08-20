/**
 * Ambient light rig. Dropped into a section to give it its own weather: drifting
 * colour orbs, volumetric shafts, a dot grid, and an optional vignette.
 *
 * The orbs used to carry `filter: blur(100–160px)` on boxes up to 820px wide,
 * with `mix-blend-mode: screen` and a `scale` animation. That combination is
 * about the most expensive thing you can put on a page: the blend mode prevents
 * the orb from being composited on its own layer, and animating `scale` forces
 * the Gaussian to be recomputed every frame. With 19 of them on the home page
 * and 5–8 live at once, it was the reason scrolling stuttered.
 *
 * A radial gradient fading to transparent is already a soft glow, so the blur
 * was redundant. It's gone, the blend mode is gone, and the drift animates
 * translation only — see `.aurora__orb` / `@keyframes orb-drift` in index.css.
 *
 * Purely decorative and pointer-transparent; `prefers-reduced-motion` freezes
 * the drift via the global rule in index.css.
 */
export default function Atmosphere({
  orbs = [],
  beams = [],
  dots = false,
  vignette = false,
  className = '',
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {orbs.map((orb, index) => (
        <div
          key={`orb-${index}`}
          className={`aurora__orb ${orb.still ? '' : 'anim-orb'}`}
          style={{
            width: orb.size,
            height: orb.size,
            top: orb.top,
            left: orb.left,
            right: orb.right,
            bottom: orb.bottom,
            // The falloff carries the softness the blur used to. `closest-side`
            // keeps the ramp tied to the box so `size` behaves predictably.
            background: `radial-gradient(circle closest-side, ${orb.color}, transparent)`,
            opacity: orb.opacity ?? 1,
            '--orb-duration': `${orb.duration ?? 26}s`,
            animationDelay: `${orb.delay ?? 0}s`,
          }}
        />
      ))}

      {beams.map((beam, index) => (
        <div
          key={`beam-${index}`}
          className="beam anim-beam"
          style={{
            width: beam.width ?? 180,
            height: beam.height ?? '140%',
            top: beam.top ?? '-20%',
            left: beam.left,
            right: beam.right,
            // Static rotation: the sway animation used to rotate and scale a
            // blurred element, which re-ran the filter every frame. Only
            // opacity animates now.
            rotate: `${beam.rotate ?? -14}deg`,
            '--beam-duration': `${beam.duration ?? 12}s`,
            animationDelay: `${beam.delay ?? 0}s`,
          }}
        />
      ))}

      {dots && <div className="dotfield" />}
      {vignette && <div className="vignette" />}
    </div>
  );
}
