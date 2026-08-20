import Atmosphere from '../fx/Atmosphere';
import RevealText from '../fx/RevealText';
import Scene from '../fx/Scene';

/**
 * The valley. After the hero and the kinetic strip, the page goes quiet: one
 * narrow column, enormous negative space, almost no particles. The contrast is
 * the point — the loud sections only land if something is calm next to them.
 */
export default function StoryBreak() {
  return (
    <Scene
      air={{ density: 0.3, hue: 286, speed: 0.45, link: 0.08, glow: 0.75, sway: 0.15 }}
      className="band--tall relative isolate overflow-hidden"
    >
      <Atmosphere
        orbs={[
          {
            size: 700,
            top: '10%',
            left: '30%',
            color: 'rgba(139,92,246,0.14)',
            duration: 34,
          },
        ]}
      />

      <div className="shell relative">
        <div className="grid grid-cols-12 items-start gap-y-16">
          {/* Rotated edge label — anchors the composition off-axis. */}
          <div className="col-span-12 hidden lg:col-span-1 lg:block">
            <p
              className="vertical-label type-micro text-white/20"
              data-reveal="rise"
            >
              Not a template
            </p>
          </div>

          <div className="col-span-12 lg:col-span-7">
            <p
              className="type-micro mb-10 text-pink-300/70"
              data-reveal="rise"
            >
              005 &nbsp;—&nbsp; Why it works
            </p>

            <RevealText
              as="p"
              className="type-editorial text-[clamp(2.25rem,5.6vw,4.75rem)] text-white/92"
              lines={[
                'It was never really',
                <span key="b" className="text-white/45">
                  about the website.
                </span>,
              ]}
            />

            <div
              className="mt-14 max-w-lg space-y-6 text-[1.0625rem] leading-8 text-white/50"
              data-reveal="rise"
              style={{ '--reveal-delay': '260ms' }}
            >
              <p>
                It&rsquo;s the night she said yes. The birthday you almost let pass
                quietly. The apology you could never get out loud.
              </p>
              <p className="text-white/70">
                We build one page around one person — their name, your words, the
                photos only the two of you understand — and hand you a link.
              </p>
            </div>
          </div>

          {/* Fragment pushed hard right, deliberately out of the text column. */}
          <div className="col-span-12 lg:col-span-4 lg:pt-40">
            <div
              className="relative"
              data-reveal="mask"
              style={{ '--reveal-delay': '420ms' }}
            >
              <span
                aria-hidden="true"
                className="type-editorial absolute -left-6 -top-12 text-[9rem] leading-none text-pink-500/12"
              >
                &ldquo;
              </span>
              <p className="type-editorial relative text-[clamp(1.75rem,2.6vw,2.5rem)] italic text-white/85">
                Then she opens it, and the whole thing happens again.
              </p>
              <div className="hairline mt-10" />
              <p className="type-micro mt-6 text-white/25">
                Every story hand-built · never mass-produced
              </p>
            </div>
          </div>
        </div>
      </div>
    </Scene>
  );
}
