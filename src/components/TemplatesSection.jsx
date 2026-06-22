import useScrollReveal from "../hooks/useScrollReveal";

const templates = [
  {
    title: "Birthday Memory",
    description:
      "A heartfelt page for photos, messages, and little moments that deserve to live beautifully online.",
    price: "$5 - $12",
    gradient: "from-pink-500/30 via-rose-400/20 to-purple-500/30",
    accent: "Most loved",
  },
  {
    title: "Forever Begins",
    description:
      "A cinematic reveal built for anticipation, emotion, and the kind of question that changes everything.",
    price: "$10 - $20",
    gradient: "from-fuchsia-500/30 via-pink-500/20 to-violet-500/30",
    accent: "Signature",
  },
  {
    title: "Anniversary Timeline",
    description:
      "A romantic timeline that turns your shared milestones into a keepsake you can revisit anytime.",
    price: "$8 - $18",
    gradient: "from-violet-500/30 via-purple-500/20 to-pink-500/30",
    accent: "Keepsake",
  },
];

function TemplateCard({ template, visible, index }) {
  return (
    <article
      className={`reveal ${visible ? "active" : ""}`}
      style={{ transitionDelay: `${index * 120}ms` }}
    >
      <div className="group relative overflow-hidden rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-6 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:border-pink-400/40">
        <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent_28%)] opacity-70" />
        <div className="pointer-events-none absolute -inset-px rounded-[28px] bg-gradient-to-r from-pink-500/0 via-fuchsia-400/0 to-purple-500/0 opacity-0 blur-xl transition-all duration-300 group-hover:from-pink-500/25 group-hover:via-fuchsia-400/20 group-hover:to-purple-500/25 group-hover:opacity-100" />

        <div
          className={`relative mb-5 h-44 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${template.gradient}`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.16),transparent_45%)]" />
          <div className="absolute inset-x-6 top-5 h-24 rounded-[18px] border border-white/15 bg-black/20 backdrop-blur-md" />
          <div className="absolute inset-x-10 bottom-5 h-10 rounded-full border border-white/10 bg-white/10 backdrop-blur-md" />
          <div className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/75">
            {template.accent}
          </div>
        </div>

        <div className="relative">
          <p className="text-[11px] uppercase tracking-[0.22em] text-pink-400">
            Story Preview
          </p>

          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {template.title}
          </h3>

          <p className="mt-3 min-h-[72px] text-sm leading-6 text-white/60">
            {template.description}
          </p>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/35">
                Price Range
              </p>
              <p className="mt-1 text-sm font-medium text-white/80">
                {template.price}
              </p>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-white/0 via-white/10 to-white/0" />
          </div>

          <button className="mt-6 w-full rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3 text-sm font-medium text-white shadow-[0_0_30px_rgba(236,72,153,0.18)] transition-all duration-300 group-hover:shadow-[0_0_34px_rgba(236,72,153,0.3)]">
            Preview Story
          </button>
        </div>
      </div>
    </article>
  );
}

export default function TemplatesSection() {
  const { ref, isVisible } = useScrollReveal();

  return (
    <section
      id="templates"
      ref={ref}
      className={`reveal relative overflow-hidden bg-[#0B0B0F] py-24 text-white sm:py-28 ${
        isVisible ? "active" : ""
      }`}
    >
      <div className="absolute left-1/2 top-[-220px] h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-pink-500/18 blur-[170px]" />
      <div className="absolute bottom-[-220px] right-[-120px] h-[520px] w-[520px] rounded-full bg-purple-500/18 blur-[150px]" />
      <div className="absolute left-[-120px] top-1/3 h-[360px] w-[360px] rounded-full bg-fuchsia-500/10 blur-[140px]" />
      <div className="absolute inset-0 bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:26px_26px] opacity-20" />

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div
          className={`reveal mx-auto mb-16 max-w-3xl text-center ${
            isVisible ? "active" : ""
          }`}
          style={{ transitionDelay: "120ms" }}
        >
          <p className="text-sm uppercase tracking-[0.28em] text-pink-400">
            Crafted for unforgettable moments
          </p>
          <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
            Choose a Story Worth Feeling Again
          </h2>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-white/60">
            Designed for birthdays, proposals, anniversaries, and once-in-a-lifetime
            moments that deserve more than a message and more feeling than a feed.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {templates.map((template, index) => (
            <TemplateCard
              key={template.title}
              template={template}
              visible={isVisible}
              index={index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
