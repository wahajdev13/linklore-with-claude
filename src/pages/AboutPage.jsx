import { ShieldCheck, Sparkles, HeartHandshake } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const beliefs = [
  {
    title: "Crafted, Not Mass-Produced",
    description:
      "Every site is shaped around the occasion, the relationship, and the feeling behind it - not stamped out from a factory line.",
    Icon: Sparkles,
  },
  {
    title: "Privacy First",
    description:
      "Personal messages, names, and details are handled with care and kept private. What is shared with us stays protected.",
    Icon: ShieldCheck,
  },
  {
    title: "Moments Over Metrics",
    description:
      "We care more about the pause, the smile, and the emotional reaction than any number on a dashboard.",
    Icon: HeartHandshake,
  },
];

export default function AboutPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-transparent text-white font-sans selection:bg-[#EC4899]/30">
      <Navbar />

      <main className="relative overflow-hidden pt-32 md:pt-36">
        <div className="pointer-events-none absolute left-1/2 top-0 h-[540px] w-[540px] -translate-x-1/2 rounded-full bg-pink-500/14 blur-[150px]" />
        <div className="pointer-events-none absolute right-[-120px] top-[420px] h-[420px] w-[420px] rounded-full bg-purple-500/14 blur-[150px]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20" />

        <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24 md:pb-28">
          <div className="mx-auto max-w-4xl rounded-[32px] border border-[#232335] bg-[#12121A]/80 px-8 py-12 text-center shadow-[0_20px_70px_rgba(0,0,0,0.32)] backdrop-blur-2xl md:px-12 md:py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-pink-400">
              About Us
            </p>
            <h1 className="mt-5 text-5xl font-bold tracking-[-0.04em] text-white md:text-6xl">
              More Than a Website
            </h1>
            <p className="mx-auto mt-6 max-w-3xl text-base leading-8 text-white/62 md:text-xl">
              We build digital gifts for the moments that matter most -
              because some feelings deserve more than a text message.
            </p>
          </div>

          <div className="mt-28 grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-start lg:gap-12">
            <section className="relative pt-2 md:pt-4">
              <span className="pointer-events-none absolute -left-2 -top-10 text-[10rem] font-black leading-none tracking-[-0.08em] text-white/[0.05] md:text-[13rem]">
                "
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-pink-400">
                Our Story
              </p>
              <h2 className="relative mt-4 text-4xl font-bold tracking-tight text-white">
                Why We Started
              </h2>
              <div className="relative mt-10 max-w-2xl space-y-5 text-base leading-8 text-white/62">
                <p>
                  Most messages are read once and forgotten. Most gifts,
                  especially online ones, feel temporary. We wanted to create
                  something that could stay with a person long after the moment
                  passed.
                </p>
                <p>
                  LinkLore began with a simple thought: a meaningful memory
                  deserves a space of its own. Not a generic page, not a rushed
                  gesture, but something built around a real story, real names,
                  and real emotion.
                </p>
                <p>
                  So we started designing personalized websites that people can
                  return to, keep, and feel all over again. The goal was never
                  to make content for the sake of it. It was to make something
                  worth revisiting.
                </p>
              </div>
            </section>

            <div className="rounded-[28px] border border-[#232335] bg-[linear-gradient(180deg,rgba(236,72,153,0.14),rgba(139,92,246,0.08))] p-8 shadow-[0_18px_60px_rgba(0,0,0,0.3),0_0_60px_rgba(236,72,153,0.08)] backdrop-blur-xl md:p-10">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-pink-200/90">
                What It Means
              </p>
              <h3 className="mt-4 text-3xl font-bold tracking-tight text-white">
                A keepsake, not just a click
              </h3>
              <p className="mt-5 text-sm leading-7 text-white/62">
                Every LinkLore page is meant to feel personal, intimate, and
                lasting - something someone opens slowly, reads carefully, and
                comes back to when they want to feel that moment again.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  "Built around a specific relationship and story",
                  "Designed to be shared, saved, and revisited",
                  "Created with the same care the moment deserves",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.18)]"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-500/10 text-pink-300">
                      <span className="text-sm">+</span>
                    </div>
                    <p className="text-sm text-white/72">{item}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <section className="mt-24">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-pink-400">
                What We Believe
              </p>
              <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
                The values behind every story we build
              </h2>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {beliefs.map(({ title, description, Icon }, index) => (
                <article
                  key={title}
                  className={`group rounded-[28px] border p-8 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-1 ${
                    index === 1
                      ? "border-[#2d2940] bg-[linear-gradient(180deg,rgba(236,72,153,0.16),rgba(139,92,246,0.1))] shadow-[0_18px_60px_rgba(0,0,0,0.3),0_0_60px_rgba(236,72,153,0.08)] hover:border-pink-300/30"
                      : "border-[#232335] bg-[#12121A]/80 hover:border-pink-400/35"
                  }`}
                >
                  <div className="text-6xl font-black leading-none tracking-[-0.08em]">
                    <span className="bg-gradient-to-b from-pink-300 via-pink-400 to-purple-600 bg-clip-text text-transparent">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <div className="mt-6 flex items-start justify-between gap-4">
                    <h3 className="text-2xl font-bold tracking-tight text-white">
                      {title}
                    </h3>
                    <Icon
                      className={`mt-1 h-5 w-5 flex-shrink-0 ${
                        index === 1 ? "text-pink-200/80" : "text-pink-400/80"
                      }`}
                      strokeWidth={1.7}
                    />
                  </div>
                  <p className="mt-4 text-sm leading-7 text-white/60">
                    {description}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section className="mt-24 pb-24">
            <div className="rounded-[32px] border border-[#232335] bg-[linear-gradient(180deg,rgba(18,18,26,0.88),rgba(18,18,26,0.72))] px-8 py-12 text-center shadow-[0_18px_60px_rgba(0,0,0,0.3),0_0_70px_rgba(139,92,246,0.08)] backdrop-blur-2xl md:px-12 md:py-16">
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-pink-400">
                Ready When You Are
              </p>
              <h2 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight text-white md:text-5xl">
                Ready to create something unforgettable?
              </h2>
              <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-white/58">
                Explore the templates, find the story that fits your moment,
                and turn it into something the other person will never forget.
              </p>
              <button
                onClick={() => navigate("/", { state: { scrollToCategory: "All" } })}
                className="mt-8 inline-flex items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-7 py-3.5 text-sm font-semibold text-white shadow-[0_16px_40px_rgba(236,72,153,0.28),0_0_30px_rgba(236,72,153,0.18)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_55px_rgba(236,72,153,0.34),0_0_42px_rgba(236,72,153,0.24)] active:scale-95"
              >
                Browse Templates
              </button>
            </div>
          </section>
        </section>
      </main>

      <Footer />
    </div>
  );
}
