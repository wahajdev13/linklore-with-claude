import { useEffect, useRef, useState } from "react";
import useScrollReveal from "../hooks/useScrollReveal";
import { Heart, Handshake, Video, Sparkles } from "lucide-react";

const STATS = [
  {
    icon: Heart,
    value: 1500,
    suffix: "+",
    label: "Stories Crafted",
    sub: "Each one hand-built, never copied",
  },
  {
    icon: Video,
    value: 1000,
    suffix: "+",
    label: "Happy Tears",
    sub: "Websites delivered straight by hand",
  },
  {
    icon: Handshake,
    value: 850,
    suffix: "+",
    label: "Proposals Said Yes",
    sub: "Linked, opened, and a full-circle moment",
  },
  {
    icon: Sparkles,
    value: 12,
    suffix: "+",
    label: "Emotional Designs",
    sub: "Birthdays, anniversaries, memories & more",
  },
];

// Eases out for a satisfying, organic count-up
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function CountUp({ end, suffix }) {
  const ref = useRef(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;

    let rafId;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        const duration = 1600;
        const startTime = performance.now();

        const tick = (now) => {
          const progress = Math.min((now - startTime) / duration, 1);
          const eased = easeOutCubic(progress);
          setValue(Math.round(eased * end));
          if (progress < 1) rafId = requestAnimationFrame(tick);
        };

        rafId = requestAnimationFrame(tick);
        observer.disconnect();
      },
      { threshold: 0.5 }
    );

    observer.observe(node);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [end]);

  return (
    <span ref={ref}>
      {value.toLocaleString()}
      {suffix}
    </span>
  );
}

export default function StatsBand() {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section
      id="stats"
      className="relative overflow-hidden bg-transparent py-24 text-white"
    >
      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[560px] w-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-pink-500/12 blur-[160px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20" />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div
          ref={ref}
          className={`reveal mx-auto mb-16 max-w-3xl text-center ${
            isVisible ? "active" : ""
          }`}
        >
          <p className="text-sm uppercase tracking-[0.28em] text-pink-400">
            Moments, counted in feelings
          </p>
          <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
            The numbers behind the tears
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-white/60">
            Every number below is a real human moment we helped turn into a
            website they&apos;ll never forget.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STATS.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className={`reveal group relative overflow-hidden rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-8 text-center backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:border-pink-400/40 hover:shadow-[0_18px_60px_rgba(236,72,153,0.18)] ${
                  isVisible ? "active" : ""
                }`}
                style={{ transitionDelay: `${(index + 1) * 120}ms` }}
              >
                <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border border-pink-400/20 bg-pink-500/10 shadow-[0_0_30px_rgba(236,72,153,0.12)] transition-all duration-300 group-hover:shadow-[0_0_40px_rgba(236,72,153,0.25)]">
                  <Icon className="h-7 w-7 text-pink-400" strokeWidth={1.5} />
                </div>

                <p className="text-5xl font-black tracking-tight">
                  <span className="bg-gradient-to-b from-white to-pink-100/60 bg-clip-text text-transparent">
                    <CountUp end={stat.value} suffix={stat.suffix} />
                  </span>
                </p>

                <p className="mt-3 text-base font-semibold text-white/90">
                  {stat.label}
                </p>
                <p className="mt-1.5 text-xs leading-5 text-white/40">
                  {stat.sub}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}