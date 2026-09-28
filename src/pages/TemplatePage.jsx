import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCheck,
  Clock3,
  ExternalLink,
  Landmark,
  MessageCircle,
  Smartphone,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { fetchTemplate as fetchTemplateById } from '../lib/firestoreRest';
import Navbar from '../components/Navbar';
import OrderForm from '../components/OrderForm';
import TemplateCard from '../components/TemplateCard';
import Atmosphere from '../components/fx/Atmosphere';
import RevealText from '../components/fx/RevealText';
import Scene from '../components/fx/Scene';
import Tilt from '../components/fx/Tilt';
import useCurrencyPricing from '../hooks/useCurrencyPricing';
import useTemplates from '../hooks/useTemplates';
import paypalLogo from '../assets/paypal-logo.svg';
import { getDiscountedUsdAmount, parseUsdAmount } from '../utils/currency';
import { sanitizeExternalUrl } from '../utils/externalUrl';
import hideBrokenThumbnail from '../utils/imageFallback';
import { getYouTubeEmbedUrl } from '../utils/video';

const PERKS = [
  { text: 'Delivered straight to your WhatsApp', icon: MessageCircle },
  { text: 'Personalise names, message, colours & photos', icon: Sparkles },
  { text: 'In your hands within 1–2 days', icon: Clock3 },
];

const INCLUDED = [
  'Personalised recipient name on your story website',
  "We'll personally deliver it to you on WhatsApp",
  'Preview the story before confirming payment',
  '1–2 day delivery',
  'Optional message, photos & colour customization (extra charges apply)',
];

const PAYMENTS = [
  { label: 'UPI', icon: Smartphone },
  { label: 'Google Pay', icon: Smartphone },
  { label: 'PhonePe', icon: Smartphone },
  { label: 'Paytm', icon: Wallet },
  { label: 'EasyPaisa', icon: Smartphone },
  { label: 'JazzCash', icon: Smartphone },
  { label: 'Bank transfer', icon: Landmark },
];

export default function TemplatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { formatUsdPrice } = useCurrencyPricing();
  const { templates } = useTemplates();
  // The fetch result is stamped with the id it belongs to, and "loading" is
  // derived by comparing that stamp against the current param. Navigating story
  // → story reuses this component, so the old approach — leaving state alone and
  // letting the effect overwrite it — kept the *previous* product on screen with
  // no spinner, because `loading` was already false. Resetting in the effect body
  // would fix the symptom but trips react-hooks/set-state-in-effect; deriving it
  // needs no reset at all.
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const fetchTemplate = async () => {
      try {
        const template = await fetchTemplateById(id);
        if (cancelled) return;
        setResult({ id, template });
      } catch (error) {
        if (cancelled) return;
        console.error('Error fetching template:', error);
        setResult({ id, template: null });
      }
    };

    fetchTemplate();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const settled = result?.id === id;
  const template = settled ? result.template : null;

  // Same occasion first, then anything else, so the rail is never empty just
  // because a category only has one story in it.
  const related = (() => {
    if (!template) return [];
    const others = templates.filter((item) => item.id !== template.id);
    const sameCategory = others.filter(
      (item) => item.category === template.category
    );
    const rest = others.filter((item) => item.category !== template.category);
    return [...sameCategory, ...rest].slice(0, 4);
  })();

  if (!settled) {
    return (
      <div className="relative text-white">
        <Navbar />
        <div className="flex min-h-[100svh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="relative text-white">
        <Navbar />
        <div className="relative flex min-h-[100svh] flex-col items-center justify-center px-6 text-center">
          <span aria-hidden="true" className="ghost absolute text-[clamp(5rem,18vw,14rem)]">
            404
          </span>
          <h1 className="type-editorial relative text-4xl">
            This story isn&rsquo;t here anymore.
          </h1>
          <Link
            to="/"
            className="relative mt-8 inline-flex items-center gap-2 text-sm text-pink-300 transition-colors hover:text-pink-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to the gallery
          </Link>
        </div>
      </div>
    );
  }

  const discount = Number(template.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const displayedPrice = getDiscountedUsdAmount(template.price, template.discount);
  const originalPrice = parseUsdAmount(template.price);
  const embedUrl = getYouTubeEmbedUrl(template.videoLink);
  const safeThumbnail = sanitizeExternalUrl(template.thumbnail);
  const safeLiveDemoUrl = sanitizeExternalUrl(template.liveDemoUrl);

  return (
    <div className="relative text-white">
      <Navbar />

      {/* ── Title reveal ── */}
      <Scene
        air={{ density: 1.25, hue: 320, speed: 0.9, link: 0.8, glow: 1.25, sway: 0.4 }}
        className="relative isolate overflow-hidden pb-16 pt-[calc(var(--nav-h)+4rem)]"
      >
        <Atmosphere
          vignette
          orbs={[
            {
              size: 680,
              top: '-18%',
              left: '30%',
              color: 'rgba(236,72,153,0.26)',
              duration: 26,
            },
            {
              size: 480,
              top: '10%',
              right: '-6%',
              color: 'rgba(139,92,246,0.22)',
              duration: 33,
              delay: -8,
            },
          ]}
          beams={[{ left: '22%', width: 200, rotate: -13, opacity: 0.4, duration: 15 }]}
        />

        <span
          aria-hidden="true"
          className="ghost pointer-events-none absolute -top-[3vw] left-1/2 -translate-x-1/2 text-[clamp(5rem,18vw,16rem)]"
        >
          {(template.category || 'Story').toUpperCase()}
        </span>

        <div className="relative mx-auto max-w-[1480px] px-6 xl:px-10">
          <button
            type="button"
            onClick={() =>
              navigate('/', {
                state: { scrollToCategory: template.category || 'All' },
              })
            }
            className="type-micro -ml-1 flex min-h-11 items-center gap-2 px-1 text-white/60 transition-colors duration-300 hover:text-white/70"
            data-reveal="rise"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Gallery / {template.category || 'Story'}
          </button>

          <div className="mt-10 grid grid-cols-12 items-end gap-y-10">
            <div className="col-span-12 lg:col-span-8">
              {template.accent && (
                /* Neutral. The hero already spends its one accent on the discount
                   pill under the price, which is the chip a buyer is here for; a
                   second pink chip 200px above it just split the emphasis. */
                <span
                  className="type-micro inline-block rounded-full border border-white/[0.12] bg-white/[0.03] px-3.5 py-2 text-white/60"
                  data-reveal="rise"
                  style={{ '--reveal-delay': '80ms' }}
                >
                  {template.accent}
                </span>
              )}

              <RevealText
                as="h1"
                className="type-mega mt-7 text-white"
                delay={140}
                lines={[template.title]}
              />
            </div>

            <div className="col-span-12 lg:col-span-3 lg:col-start-10">
              <div
                data-reveal="rise"
                style={{ '--reveal-delay': '320ms' }}
              >
                <p className="type-micro mb-3 text-white/50">One-time payment</p>
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-[clamp(2.5rem,4vw,3.5rem)] font-semibold leading-none tracking-[-0.04em] text-white">
                    {formatUsdPrice(displayedPrice)}
                  </span>
                  {hasDiscount && (
                    <span className="text-lg text-white/50 line-through">
                      {formatUsdPrice(originalPrice)}
                    </span>
                  )}
                </div>
                {hasDiscount && (
                  /* An outline chip, not a filled pink → purple pill. The number
                     beside it is already the largest thing on the page; a saturated
                     fill here made the discount shout over the price it discounts.
                     pink-200 as ink rather than white on accent — at this size the
                     accent fill would be the third one in the column. */
                  <span className="type-micro mt-4 inline-block rounded-full border border-pink-400/30 px-3 py-1.5 text-pink-200">
                    −{template.discount}% today
                  </span>
                )}
              </div>
            </div>
          </div>

          <p
            className="mt-12 max-w-2xl text-[1.0625rem] leading-8 text-white/50"
            data-reveal="rise"
            style={{ '--reveal-delay': '420ms' }}
          >
            {template.description}
          </p>
        </div>
      </Scene>

      {/* ── Preview + order ── */}
      <Scene
        air={{ density: 0.85, hue: 330, speed: 0.7, link: 0.4, glow: 1, sway: 0.25 }}
        className="relative isolate overflow-x-clip pb-[clamp(5rem,12vw,9rem)]"
      >
        <div className="relative mx-auto max-w-[1480px] px-6 xl:px-10">
          <div className="grid gap-14 lg:grid-cols-12 lg:gap-x-16">
            {/* Left: the story itself, sticky on desktop */}
            <div className="lg:col-span-7">
              <div className="lg:sticky lg:top-28">
                <Tilt max={4} innerClassName="relative">
                  <div className="glass relative overflow-hidden rounded-[28px] shadow-[0_60px_150px_-50px_rgba(0,0,0,0.95)]">
                    <div className="relative aspect-[16/10] bg-black/50">
                      {embedUrl ? (
                        <iframe
                          src={embedUrl}
                          title={`${template.title} preview`}
                          className="h-full w-full"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : safeThumbnail ? (
                        <img
                          src={safeThumbnail}
                          alt={template.title}
                          loading="eager"
                          decoding="async"
                          className="h-full w-full object-cover"
                          onError={hideBrokenThumbnail}
                        />
                      ) : (
                        <div
                          className={`h-full w-full bg-gradient-to-br ${
                            template.gradient || 'from-pink-500/35 to-purple-600/35'
                          }`}
                        />
                      )}
                      {template.videoLink && !embedUrl && (
                        <p className="absolute inset-0 flex items-center justify-center text-sm text-white/50">
                          Video preview unavailable
                        </p>
                      )}
                    </div>
                  </div>
                </Tilt>

                {safeLiveDemoUrl && (
                  /* Neutral outline, not a pink-tinted one. This is the secondary
                     action on the page — the primary is the order form's submit,
                     two columns over — and two pink buttons is two primaries.
                     `color` is now named in the transition list because the hover
                     state changes it; `translate` and `scale` are named rather than
                     `transform`, since that is what Tailwind v4's `-translate-y-*`
                     and `scale-*` actually write. */
                  <a
                    href={safeLiveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="expand"
                    className="sheen mt-7 flex w-full items-center justify-center gap-2.5 rounded-2xl border border-white/[0.12] bg-white/[0.03] px-8 py-4 text-sm font-semibold text-white/80 transition-[translate,scale,border-color,background-color,color] duration-300 hover:-translate-y-0.5 hover:border-white/25 hover:bg-white/[0.06] hover:text-white active:scale-95"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open the live demo
                  </a>
                )}

                {/* `.surface-quiet`, a tier *below* `.glass`: supporting detail
                    around the preview, not another panel competing with it. Before
                    the tiers existed every surface in this column computed the same
                    fill, so the 456x1102 order form and this 456x189 strip of perks
                    were the same shade of dark grey. */}
                <ul className="mt-8 grid gap-3 sm:grid-cols-3">
                  {PERKS.map(({ text, icon: Icon }) => (
                    <li
                      key={text}
                      className="surface-quiet flex flex-col gap-3 rounded-2xl p-4 text-[0.8125rem] leading-6 text-white/55"
                    >
                      <Icon className="h-4 w-4 shrink-0 text-white/60" aria-hidden="true" />
                      {text}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Right: what's included, then the order form */}
            <div className="space-y-7 lg:col-span-5">
              <section className="surface-quiet rounded-[28px] p-7">
                <p className="type-micro text-white/50">What you get</p>
                <ul className="mt-6 space-y-4">
                  {INCLUDED.map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCheck
                        className="mt-1 h-4 w-4 shrink-0 text-white/60"
                        aria-hidden="true"
                      />
                      <span className="text-[0.875rem] leading-7 text-white/60">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <OrderForm
                templateName={template.title}
                displayedPrice={formatUsdPrice(displayedPrice)}
              />

              <section className="surface-quiet rounded-[28px] p-6">
                <p className="type-micro mb-5 text-center text-white/50">
                  Accepted payment methods
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {PAYMENTS.map(({ label, icon: Icon }) => (
                    <span
                      key={label}
                      className="flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-1.5 text-[11px] text-white/50"
                    >
                      <Icon className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                      {label}
                    </span>
                  ))}
                  <span className="flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.02] px-3 py-1.5 text-[11px] text-white/50">
                    <img
                      src={paypalLogo}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-3.5 w-3.5 opacity-80"
                    />
                    PayPal
                  </span>
                </div>
              </section>
            </div>
          </div>
        </div>
      </Scene>

      {/* ── More stories ──
          The page used to dead-end: the only ways out were the order form or the
          browser's Back button. A marketplace product page has to offer the next
          thing to look at. */}
      {related.length > 0 && (
        <Scene
          air={{ density: 0.7, hue: 322, speed: 0.8, link: 0.35, glow: 1, sway: 0.3 }}
          className="band relative isolate overflow-hidden"
          aria-label="More stories"
        >
          <div className="shell relative">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="type-micro text-white/50" data-reveal="rise">
                  Keep looking
                </p>
                <h2
                  className="type-major mt-4 text-white"
                  data-reveal="rise"
                  style={{ '--reveal-delay': '80ms' }}
                >
                  More stories to send
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  navigate('/', {
                    state: { scrollToCategory: template.category || 'All' },
                  })
                }
                className="type-micro -ml-1 inline-flex min-h-11 items-center px-1 text-white/60 transition-colors duration-300 hover:text-pink-200"
              >
                See the whole gallery
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item, index) => (
                <TemplateCard
                  key={item.id}
                  template={item}
                  index={index}
                  formatUsdPrice={formatUsdPrice}
                />
              ))}
            </div>
          </div>
        </Scene>
      )}
    </div>
  );
}
