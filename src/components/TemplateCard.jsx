import { Link } from 'react-router-dom';
import { Eye } from 'lucide-react';
import driftPx from '../lib/drift';
import { getDiscountedUsdAmount, parseUsdAmount } from '../utils/currency';

/**
 * One product card, shared by the home catalog and the related-stories rail on a
 * product page.
 *
 * The whole card is the link to `/template/:id`. Previously the largest tap
 * target — the image — opened a modal while only the title and a small button
 * went to the product page, which split the primary action three ways. The
 * takeover is now an explicit secondary affordance sitting above the link.
 *
 * Implemented with a stretched link (`after:inset-0` on the title anchor) rather
 * than an overlay element, so assistive tech sees exactly one link, named by the
 * story title, and the Preview button stays independently clickable.
 *
 * Three nested elements, each owning exactly one transform — do not collapse
 * them. The outer node carries the entrance reveal, whose
 * `[data-reveal].is-in { transform: none }` is more specific than `.drift` and
 * would silently kill the scroll drift if they shared an element. The middle node
 * carries the drift. The `<article>` carries the hover lift, whose 500ms
 * transform transition would otherwise restart on every frame of scroll.
 */
export default function TemplateCard({
  template,
  formatUsdPrice,
  onPreview,
  index = 0,
  eager = false,
}) {
  const discount = Number(template.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const originalPrice = parseUsdAmount(template.price);
  const discountedPrice = getDiscountedUsdAmount(template.price, template.discount);

  return (
    <div
      className="h-full"
      data-reveal="rise"
      style={{ '--reveal-delay': `${Math.min(index, 5) * 70}ms` }}
    >
      <div className="drift" style={{ '--drift': driftPx(index) }}>
        <article className="group glass card-glow-trace card-lift relative flex h-full flex-col overflow-hidden rounded-[20px] transition-[border-color,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-pink-400/30">
          <div className="relative aspect-[4/3] overflow-hidden">
            <div className="drift-media">
              {template.thumbnail ? (
                <img
                  src={template.thumbnail}
                  alt=""
                  loading={eager ? 'eager' : 'lazy'}
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.04]"
                />
              ) : (
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${
                    template.gradient || 'from-pink-500/35 to-purple-600/35'
                  }`}
                />
              )}
            </div>

            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

            {template.accent && (
              <span className="type-micro absolute left-4 top-4 rounded-full border border-white/15 bg-black/50 px-2.5 py-1.5 text-[0.625rem] text-white/75">
                {template.accent}
              </span>
            )}

            {hasDiscount && (
              <span className="absolute right-4 top-4 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-2.5 py-1.5 text-[0.625rem] font-bold tracking-[0.1em] text-white">
                −{template.discount}%
              </span>
            )}

            {onPreview && (
              <button
                type="button"
                onClick={() => onPreview(template)}
                aria-label={`Preview ${template.title}`}
                className="hover-reveal absolute bottom-4 right-4 z-[2] flex min-h-11 items-center gap-1.5 rounded-full border border-white/15 bg-black/60 px-4 text-[0.6875rem] font-medium tracking-[0.08em] text-white/80 hover:border-white/35 hover:text-white"
              >
                <Eye className="h-3 w-3" aria-hidden="true" />
                Preview
              </button>
            )}
          </div>

          <div className="flex flex-1 flex-col p-5">
            <p className="type-micro text-[0.625rem] text-pink-300/70">
              {template.category}
            </p>

            <h3 className="mt-2.5 text-[1.0625rem] font-semibold leading-snug tracking-[-0.015em] text-white">
              <Link
                to={`/template/${template.id}`}
                className="transition-colors duration-300 after:absolute after:inset-0 after:z-[1] after:content-[''] group-hover:text-pink-100"
              >
                {template.title}
              </Link>
            </h3>

            <p className="mt-2 line-clamp-2 text-[0.8125rem] leading-6 text-white/45">
              {template.description}
            </p>

            <div className="mt-5 flex items-baseline gap-2 border-t border-white/[0.06] pt-4">
              <span className="text-[1.0625rem] font-semibold tracking-tight text-white">
                {formatUsdPrice(discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-[0.8125rem] text-white/30 line-through">
                  {formatUsdPrice(originalPrice)}
                </span>
              )}
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}
