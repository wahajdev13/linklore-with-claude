import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Clock3, MessageCircle, Sparkles, X } from 'lucide-react';
import { getDiscountedUsdAmount, parseUsdAmount } from '../utils/currency';
import { sanitizeExternalUrl } from '../utils/externalUrl';
import { getYouTubeEmbedUrl } from '../utils/video';
import hideBrokenThumbnail from '../utils/imageFallback';
import useFocusTrap from '../hooks/useFocusTrap';
import useScrollLock from '../hooks/useScrollLock';

const PERKS = [
  { icon: Clock3, label: 'Delivered in 1–2 days' },
  { icon: Sparkles, label: 'Personalise names, photos & colours' },
  { icon: MessageCircle, label: 'Sent straight to your WhatsApp' },
];

/**
 * Full-screen preview takeover. The media expands out of its own inset while the
 * copy rises in behind it, so opening a story reads as entering it rather than
 * stacking a dialog on top of the page.
 *
 * Presentational by design: the caller owns `template` and the `closing` flag,
 * keeping it mounted for the length of the exit animation. Timing lives with
 * whoever owns the open state.
 */
export default function TemplateDetailModal({
  template,
  closing = false,
  onClose,
  formatUsdPrice,
}) {
  const navigate = useNavigate();
  const closeRef = useRef(null);
  const dialogRef = useRef(null);

  const isOpen = Boolean(template) && !closing;

  // Escape to leave. Focus parking, Tab containment and handing focus back are
  // the trap's job — this had the first and last of those by hand but nothing
  // holding Tab inside, so a keyboard visitor tabbed out through the scrim onto
  // the gallery behind it.
  useEffect(() => {
    if (!isOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  useFocusTrap(isOpen, dialogRef, { initialFocusRef: closeRef });

  // Locking scroll needs more than `body { overflow: hidden }` here — see the
  // hook. Without it the page drifted 113px behind this takeover, so closing it
  // returned the visitor somewhere they had not been.
  useScrollLock(isOpen);

  if (!template) return null;

  const shown = template;
  const discount = Number(shown.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const discountedPrice = getDiscountedUsdAmount(shown.price, shown.discount);
  const originalPrice = parseUsdAmount(shown.price);
  const embedUrl = getYouTubeEmbedUrl(shown.videoLink);
  const safeThumbnail = sanitizeExternalUrl(shown.thumbnail);

  // Portalled to <body>: the gallery section it is rendered from creates its own
  // stacking context (isolation: isolate), which would otherwise trap this
  // z-index underneath the fixed navigation.
  return createPortal(
    <div
      ref={dialogRef}
      className={`fixed inset-0 z-[85] flex items-center justify-center p-4 sm:p-8 ${
        closing ? 'takeover--closing' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={`${shown.title} preview`}
    >
      {/* No `backdrop-filter`: full-viewport, over a canvas that repaints every
          frame (so the blur is never cached), under 92% opaque paint. This is the
          preview takeover — the path a phone uses to view a story — so it is the
          low tier that was paying for it. */}
      <div
        className="takeover-fade absolute inset-0 bg-[#04040a]/92"
        onClick={onClose}
      />

      <div className="relative flex max-h-full w-full max-w-[1180px] flex-col overflow-y-auto">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* ── Media ── */}
          <div className="takeover-media lg:col-span-7">
            <div className="glass relative aspect-video overflow-hidden rounded-[24px] shadow-[0_60px_160px_-40px_rgba(0,0,0,1)]">
              {embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={`${shown.title} preview`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : safeThumbnail ? (
                // Eager, not lazy: this subtree only exists while the takeover is
                // open (`if (!template) return null` above), so the image mounts
                // already on screen and is the thing the visitor just asked for.
                // Deferring it would leave the frame empty on open.
                <img
                  src={safeThumbnail}
                  alt={shown.title}
                  loading="eager"
                  decoding="async"
                  className="h-full w-full object-cover"
                  onError={hideBrokenThumbnail}
                />
              ) : (
                <div
                  className={`h-full w-full bg-gradient-to-br ${
                    shown.gradient || 'from-pink-500/40 to-purple-600/40'
                  }`}
                />
              )}
            </div>

            {!embedUrl && (
              <p className="type-micro mt-4 text-white/50">
                Full preview video available on the story page
              </p>
            )}
          </div>

          {/* ── Copy ── */}
          <div className="lg:col-span-5">
            <div className="takeover-rise" style={{ '--takeover-delay': '120ms' }}>
              <div className="flex items-center gap-3">
                {shown.accent && (
                  <span className="type-micro rounded-full border border-pink-400/25 bg-pink-500/10 px-3 py-1.5 text-pink-200">
                    {shown.accent}
                  </span>
                )}
                <span className="type-micro text-white/50">{shown.category}</span>
              </div>

              <h2 className="type-major mt-6 text-white">{shown.title}</h2>
            </div>

            <p
              className="takeover-rise mt-6 text-[0.9375rem] leading-8 text-white/50"
              style={{ '--takeover-delay': '220ms' }}
            >
              {shown.description}
            </p>

            <ul
              className="takeover-rise mt-8 space-y-3"
              style={{ '--takeover-delay': '300ms' }}
            >
              {PERKS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-3 text-[0.875rem] text-white/60"
                >
                  <Icon className="h-4 w-4 shrink-0 text-pink-400/80" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>

            <div
              className="takeover-rise mt-9"
              style={{ '--takeover-delay': '380ms' }}
            >
              <div className="hairline mb-7" />

              <div className="flex flex-wrap items-end justify-between gap-6">
                <div>
                  <p className="type-micro mb-2 text-white/50">One-time payment</p>
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl font-semibold tracking-tight text-white">
                      {formatUsdPrice
                        ? formatUsdPrice(discountedPrice)
                        : shown.price}
                    </span>
                    {hasDiscount && formatUsdPrice && (
                      <span className="text-lg text-white/50 line-through">
                        {formatUsdPrice(originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                {hasDiscount && (
                  <span className="type-micro rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-3.5 py-2 text-white">
                    −{shown.discount}% today
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => navigate(`/template/${shown.id}`)}
                data-cursor="expand"
                className="sheen group mt-8 flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-6 py-4.5 text-base font-semibold text-white shadow-[0_24px_60px_-20px_rgba(236,72,153,0.8)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                Open the full story
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="Close preview"
        className="takeover-fade absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 backdrop-blur-md transition-colors duration-300 hover:border-white/25 hover:text-white sm:right-8 sm:top-8"
      >
        <X className="h-5 w-5" />
      </button>
    </div>,
    document.body
  );
}
