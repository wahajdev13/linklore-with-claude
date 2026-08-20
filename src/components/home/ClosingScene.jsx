import { useRef } from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Magnetic from '../fx/Magnetic';
import RevealText from '../fx/RevealText';
import Scene from '../fx/Scene';
import SiteFooter from '../SiteFooter';
import useGoToSection from '../../hooks/useGoToSection';

/**
 * The closing scene. Highest particle density on the page, gathered around the
 * primary CTA (focusRef), with the footer growing out of the same composition
 * instead of arriving as a separate grey slab.
 */
export default function ClosingScene() {
  const goToSection = useGoToSection();
  const ctaRef = useRef(null);

  return (
    <Scene
      focusRef={ctaRef}
      air={{ density: 1.6, hue: 330, speed: 1.05, link: 1, glow: 1.45, sway: 0.35 }}
      className="relative isolate overflow-hidden pt-[clamp(4rem,13vw,11rem)]"
    >
      <Atmosphere
        vignette
        orbs={[
          {
            size: 820,
            bottom: '-30%',
            left: '50%',
            color: 'rgba(236,72,153,0.28)',
            duration: 25,
          },
          {
            size: 560,
            top: '4%',
            right: '2%',
            color: 'rgba(139,92,246,0.2)',
            duration: 32,
            delay: -7,
          },
        ]}
        beams={[
          { left: '30%', width: 240, rotate: -12, duration: 15 },
          { right: '28%', width: 190, rotate: 14, duration: 19, delay: -6 },
        ]}
      />

      <div className="shell relative text-center">
        <p className="type-micro text-pink-300/80" data-reveal="rise">
          008 — One link away
        </p>

        <div className="relative mt-9">
          {/* Iris of light opening behind the type — opacity only now: the
              `iris` reveal variant animated a clip-path circle from 0% to 150%,
              which is a full repaint of a 42vw box on every frame. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-[42vw] w-[42vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_closest-side,rgba(236,72,153,0.2),transparent)]"
            data-reveal="fade"
          />

          <RevealText
            as="h2"
            className="type-giga relative text-white"
            lines={[
              'Start',
              <span key="b" className="ink-gradient ink-gradient--live">
                your story
              </span>,
            ]}
          />
        </div>

        <p
          className="mx-auto mt-12 max-w-lg text-[1.0625rem] leading-8 text-white/50"
          data-reveal="rise"
          style={{ '--reveal-delay': '340ms' }}
        >
          Pick a story, tell us who it&rsquo;s for, and we&rsquo;ll have the finished
          link in your WhatsApp within two days.
        </p>

        <div
          ref={ctaRef}
          className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row"
          data-reveal="rise"
          style={{ '--reveal-delay': '460ms' }}
        >
          <Magnetic
            onClick={() => goToSection('templates')}
            data-cursor="expand"
            className="sheen cta-glow group inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-9 py-4.5 text-base font-semibold text-white transition-transform duration-300 active:scale-95"
          >
            Browse the gallery
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Magnetic>

          <Magnetic
            as="a"
            href="https://wa.me/923012895948"
            target="_blank"
            rel="noopener noreferrer"
            strength={0.18}
            className="glass inline-flex items-center gap-2.5 rounded-2xl px-8 py-4.5 text-base font-medium text-white/75 transition-colors duration-300 hover:text-white"
          >
            <MessageCircle className="h-4 w-4" />
            Talk to us first
          </Magnetic>
        </div>
      </div>

      <SiteFooter className="mt-[clamp(5rem,11vw,9rem)]" />
    </Scene>
  );
}
