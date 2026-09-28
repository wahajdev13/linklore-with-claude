import { useState } from 'react';
import { MessageCircle, Plus } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import RevealText from '../fx/RevealText';
import Scene from '../fx/Scene';

const FAQS = [
  {
    question: 'How do I order?',
    answer:
      "Pick a story you like, open it, and fill in the short form. We'll deliver your finished website link straight to your WhatsApp.",
  },
  {
    question: 'How fast will I get my website?',
    answer:
      'Most websites are delivered within 1–2 days after you place your order.',
  },
  {
    question: 'Can I see a preview before I order?',
    answer:
      "Yes — every template has a preview video so you know exactly what you're getting before you buy.",
  },
  {
    question: 'Can I customize my website?',
    answer:
      'Yes. When ordering, choose "With Customization" to personalize names, your message, colour theme and more — or pick "No Customization" to get the exact version shown in the preview.',
  },
  {
    question: 'What if I want a change after my website is delivered?',
    answer:
      'Changes requested after delivery are treated as a new request and may include an additional charge — just message us on WhatsApp and we’ll let you know.',
  },
  {
    question: 'Do you offer refunds?',
    answer:
      "Since these are digital products delivered directly to you, we're unable to offer refunds once your website has been delivered.",
  },
  {
    question: 'Will it work on my phone?',
    answer:
      'Yes, every template is fully mobile-friendly and looks great on any device.',
  },
  {
    question: 'How do I pay?',
    answer:
      "After filling out the order form, you'll be redirected to WhatsApp to confirm your order and arrange payment with us directly.",
  },
];

/**
 * The second valley: an editorial two-column layout with the answers pushed off
 * the centre line. Rules instead of boxes, so it reads like a page rather than a
 * stack of components.
 */
export default function FaqScene() {
  const [open, setOpen] = useState(null);

  return (
    <Scene
      id="faq"
      air={{ density: 0.4, hue: 292, speed: 0.55, link: 0.15, glow: 0.85, sway: 0.2 }}
      className="band relative isolate overflow-x-clip"
    >
      <Atmosphere
        orbs={[
          {
            size: 620,
            bottom: '0%',
            left: '-6%',
            color: 'rgba(139,92,246,0.14)',
            duration: 31,
          },
        ]}
      />

      <div className="shell relative">
        <div className="grid grid-cols-12 gap-y-16 lg:gap-x-12">
          {/* ── Left: title block, deliberately short ── */}
          <div className="relative col-span-12 lg:col-span-4">
            <div className="relative lg:sticky lg:top-32">
              <p className="type-micro text-pink-300/80" data-reveal="rise">
                005 — Before you order
              </p>

              <RevealText
                as="h2"
                className="type-major settle mt-6 text-white"
                data-settle
                lines={['Everything', <span key="b" className="text-white/60">you asked</span>]}
              />

              <p
                className="mt-7 max-w-xs text-[0.9375rem] leading-7 text-white/60"
                data-reveal="rise"
                style={{ '--reveal-delay': '200ms' }}
              >
                And if something is still unclear, ask us directly. A real person
                answers.
              </p>

              <a
                href="https://wa.me/923012895948"
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="expand"
                className="mt-8 inline-flex items-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.1] px-6 py-3.5 text-sm font-medium text-emerald-200 transition-colors duration-300 hover:bg-emerald-500/[0.18]"
                data-reveal="rise"
                style={{ '--reveal-delay': '300ms' }}
              >
                <MessageCircle className="h-4 w-4" />
                Ask on WhatsApp
              </a>
            </div>
          </div>

          {/* ── Right: the answers, offset off the centre line ── */}
          <div className="col-span-12 lg:col-span-7 lg:col-start-6">
            <div className="hairline" />

            {FAQS.map((faq, index) => {
              const isOpen = open === index;

              return (
                <div
                  key={faq.question}
                  data-reveal="rise"
                  style={{ '--reveal-delay': `${index * 60}ms` }}
                >
                  <h3>
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : index)}
                      aria-expanded={isOpen}
                      className="group flex w-full items-start gap-5 py-5 text-left sm:py-7"
                    >
                      <span
                        className={`type-micro mt-2 shrink-0 tabular-nums transition-colors duration-300 ${
                          isOpen ? 'text-pink-300' : 'text-white/50'
                        }`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <span
                        className={`flex-1 text-[1.0625rem] font-medium leading-8 transition-colors duration-300 sm:text-xl ${
                          isOpen ? 'text-pink-200' : 'text-white group-hover:text-white/70'
                        }`}
                      >
                        {faq.question}
                      </span>

                      <span
                        aria-hidden="true"
                        // `rotate`, not `transform`: Tailwind v4 compiles
                        // `rotate-[135deg]` to the standalone `rotate` CSS
                        // property, so naming `transform` here would list a
                        // property this element never sets and silently drop
                        // the only one it animates.
                        className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-[rotate,border-color,background-color,color] duration-500 ${
                          isOpen
                            ? 'rotate-[135deg] border-pink-400/40 bg-pink-500/15 text-pink-200'
                            : 'border-white/10 text-white/60 group-hover:border-white/25'
                        }`}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>
                  </h3>

                {/* `grid-template-rows` 0fr → 1fr is the auto-height accordion
                    idiom: it animates to the answer's intrinsic height without
                    measuring it in JS. It *is* a layout transition, and it is
                    named explicitly rather than hidden inside `all` so that is
                    obvious. Permitted because it is click-driven and scoped to
                    one collapsed panel for 500ms — not welded to scroll, where
                    the contract's ban on width/height applies. */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div
                      className={`ml-10 mb-8 border-l-2 pl-6 transition-[border-color,opacity] duration-500 ${
                        isOpen
                          ? 'border-pink-500/50 opacity-100'
                          : 'border-transparent opacity-0'
                      }`}
                    >
                      <p className="max-w-2xl text-[0.9375rem] leading-8 text-white/50">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>

                  <div className="hairline" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Scene>
  );
}
