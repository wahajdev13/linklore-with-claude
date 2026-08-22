import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowDown, RotateCcw } from 'lucide-react';
import Atmosphere from '../fx/Atmosphere';
import Scene from '../fx/Scene';
import TemplateCard from '../TemplateCard';
import TemplateDetailModal from '../TemplateDetailModal';
import useCurrencyPricing from '../../hooks/useCurrencyPricing';
import useTemplates from '../../hooks/useTemplates';
import { getDiscountedUsdAmount } from '../../utils/currency';
import { smoothScrollTo } from '../../utils/smoothScroll';

/** Matches the takeover exit animation in index.css. */
const PREVIEW_EXIT_MS = 300;

/** How many the homepage shows before offering the rest. */
const PREVIEW_LIMIT = 12;

const CATEGORIES = [
  'All',
  'Memories',
  'Proposal',
  'Valentine',
  'Birthday',
  'Anniversary',
  'Apology',
];

/** Buckets are USD-anchored; only the labels get converted. */
const PRICE_RANGES = ['All', 'Under $10', '$10 - $20', 'Over $20'];

function Chip({ active, children, ...rest }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 py-2 text-[0.8125rem] font-medium transition-colors duration-300 ${
        active
          ? 'border-pink-400/45 bg-pink-500/12 text-white'
          : 'border-white/[0.08] bg-white/[0.02] text-white/45 hover:border-white/20 hover:text-white/80'
      }`}
      {...rest}
    >
      {children}
    </button>
  );
}

/**
 * The catalog — now the second section on the page rather than the fifth.
 *
 * The grid is uniform. The previous version cycled four hand-tuned shapes
 * (col-span-7 / 5 / 5 / 7) with vertical offsets and a negative margin bleed,
 * which only resolves cleanly at multiples of four: at 2, 3, 5, 6, 10 or 11
 * items it left large empty columns that read as a broken layout rather than as
 * art direction. A marketplace grid has to look deliberate at every count, so
 * the rhythm now comes from the cards themselves and the section around them.
 */
export default function TemplateUniverse() {
  const location = useLocation();
  const { formatUsdPrice } = useCurrencyPricing();
  const { templates, loading, error, retry } = useTemplates();

  // The occasion filter is derived, not synced. A navigation carrying
  // `scrollToCategory` (footer, studio, template page) sets the filter for that
  // history entry; a manual chip choice is scoped to the same entry via
  // location.key, so arriving from a new link always wins without an effect
  // having to reconcile state.
  const routedCategory = location.state?.scrollToCategory;
  const [pick, setPick] = useState({ key: null, value: null });

  const category =
    pick.key === location.key
      ? pick.value
      : CATEGORIES.includes(routedCategory)
        ? routedCategory
        : 'All';

  const setCategory = (value) => setPick({ key: location.key, value });

  const [priceRange, setPriceRange] = useState('All');
  const [expanded, setExpanded] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewClosing, setPreviewClosing] = useState(false);
  const closeTimer = useRef(null);

  // Scroll to the gallery when a link asked for a specific occasion.
  useEffect(() => {
    if (!CATEGORIES.includes(routedCategory)) return undefined;

    const timer = setTimeout(() => smoothScrollTo('templates'), 120);
    return () => clearTimeout(timer);
  }, [routedCategory, location.key]);

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  const openPreview = (template) => {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
    setPreviewClosing(false);
    setPreview(template);
  };

  // Held open for the length of the exit animation before unmounting.
  const closePreview = () => {
    setPreviewClosing(true);
    closeTimer.current = setTimeout(() => {
      setPreview(null);
      setPreviewClosing(false);
      closeTimer.current = null;
    }, PREVIEW_EXIT_MS);
  };

  const priceLabel = (range) => {
    if (range === 'Under $10') return `Under ${formatUsdPrice(10)}`;
    if (range === '$10 - $20') {
      return `${formatUsdPrice(10)} – ${formatUsdPrice(20)}`;
    }
    if (range === 'Over $20') return `Over ${formatUsdPrice(20)}`;
    return 'Any price';
  };

  const matches = templates.filter((template) => {
    const matchesCategory = category === 'All' || template.category === category;
    if (!matchesCategory) return false;
    if (priceRange === 'All') return true;

    // Filter on what the shopper actually sees. This used to read the raw
    // `price` string, so a $22 story at 50% off displayed as $11 and still
    // filtered into "Over $20" — the filter disagreed with the price tag.
    const price = getDiscountedUsdAmount(template.price, template.discount);
    if (priceRange === 'Under $10') return price < 10;
    if (priceRange === '$10 - $20') return price >= 10 && price <= 20;
    if (priceRange === 'Over $20') return price > 20;
    return true;
  });

  const visible = expanded ? matches : matches.slice(0, PREVIEW_LIMIT);
  const remaining = matches.length - visible.length;
  const isFiltered = category !== 'All' || priceRange !== 'All';

  const clearFilters = () => {
    setCategory('All');
    setPriceRange('All');
  };

  return (
    <Scene
      id="templates"
      air={{ density: 1.05, hue: 328, speed: 0.9, link: 0.55, glow: 1.1, sway: 0.35 }}
      className="band relative isolate overflow-hidden"
    >
      <Atmosphere
        dots
        orbs={[
          {
            size: 720,
            top: '-10%',
            left: '40%',
            color: 'rgba(236,72,153,0.16)',
            duration: 30,
          },
          {
            size: 560,
            bottom: '6%',
            left: '-10%',
            color: 'rgba(139,92,246,0.14)',
            duration: 36,
            delay: -12,
          },
        ]}
      />

      <div className="shell relative">
        {/* ── Header ── */}
        <div className="relative">
          <span
            aria-hidden="true"
            className="ghost pointer-events-none absolute -top-[5vw] left-1/2 -translate-x-1/2 text-[clamp(4rem,14vw,11rem)]"
          >
            GALLERY
          </span>

          <div className="relative grid grid-cols-12 items-end gap-y-7">
            <div className="col-span-12 lg:col-span-7">
              <p className="type-micro text-pink-300/80" data-reveal="rise">
                001 — The gallery
              </p>
              <h2
                className="type-major settle mt-5 text-white"
              data-settle
                data-reveal="mask"
                style={{ '--reveal-delay': '90ms' }}
              >
                Choose a story worth
                <br />
                <span className="ink-gradient">feeling again</span>
              </h2>
            </div>

            <div className="col-span-12 lg:col-span-4 lg:col-start-9">
              <p
                className="text-[0.9375rem] leading-7 text-white/45"
                data-reveal="rise"
                style={{ '--reveal-delay': '180ms' }}
              >
                Built for birthdays, proposals, anniversaries and the
                once-in-a-lifetime moments that deserve more than a message.
              </p>

              {/* The count lives with the heading, not in the filter rail. Inside
                  the rail it shared a flex row with a horizontally-scrolling chip
                  strip, which squeezed the chips to a couple of hundred pixels on
                  a phone and clipped them mid-word. */}
              <div
                className="mt-5 flex items-center gap-5"
                data-reveal="rise"
                style={{ '--reveal-delay': '220ms' }}
              >
                <p className="type-micro tabular-nums text-white/40" aria-live="polite">
                  {loading
                    ? '—'
                    : `${matches.length} ${matches.length === 1 ? 'story' : 'stories'}`}
                </p>
                {isFiltered && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="type-micro flex items-center gap-1.5 text-pink-300/80 transition-colors hover:text-pink-200"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ── Filter rail ──
            Labels stack above their chips on a phone and sit beside them from
            `sm` up, so the scrollable strip always gets the full width. */}
        <div
          className="mt-10 space-y-4"
          data-reveal="rise"
          style={{ '--reveal-delay': '260ms' }}
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-x-4">
            <p className="type-micro shrink-0 text-white/25 sm:w-[5.5rem]">
              Occasion
            </p>
            <div className="no-scrollbar rail-fade flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((option) => (
                <Chip
                  key={option}
                  active={category === option}
                  onClick={() => setCategory(option)}
                >
                  {option}
                </Chip>
              ))}
            </div>
          </div>

          <div className="hairline" />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-x-4">
            <p className="type-micro shrink-0 text-white/25 sm:w-[5.5rem]">Price</p>
            <div className="no-scrollbar rail-fade flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
              {PRICE_RANGES.map((option) => (
                <Chip
                  key={option}
                  active={priceRange === option}
                  onClick={() => setPriceRange(option)}
                >
                  {priceLabel(option)}
                </Chip>
              ))}
            </div>
          </div>
        </div>

        {/* ── Grid ── */}
        <div className="mt-12">
          {loading ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="glass overflow-hidden rounded-[20px]">
                  <div className="skeleton aspect-[4/3]" />
                  <div className="space-y-3 p-5">
                    <div className="skeleton h-2.5 w-16 rounded-full" />
                    <div className="skeleton h-4 w-2/3 rounded-full" />
                    <div className="skeleton h-2.5 w-full rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="glass flex flex-col items-center rounded-[20px] border-dashed border-pink-400/25 px-8 py-16 text-center">
              <p className="max-w-md text-white/75">{error}</p>
              <p className="mt-2 text-xs text-white/35">
                Nothing is wrong with your order — the gallery just didn&rsquo;t load.
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-6 rounded-full border border-pink-400/40 px-6 py-2.5 text-sm text-pink-200 transition-colors hover:border-pink-300 hover:bg-pink-500/10"
              >
                Try again
              </button>
            </div>
          ) : matches.length === 0 ? (
            <div className="flex flex-col items-center rounded-[20px] border border-dashed border-white/10 bg-white/[0.02] px-8 py-20 text-center">
              <p className="type-editorial text-2xl text-white/70">
                Nothing matches that combination — yet.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 text-sm text-pink-300 transition-colors hover:text-pink-200"
              >
                Clear the filters
              </button>
            </div>
          ) : (
            <>
              {/* Both the column count and the container width follow the number
                  of results. Capping only the width left four columns squeezed
                  into it; capping only the columns left two 700px cards. Together
                  a catalog of two reads as chosen rather than unfinished, and
                  twelve fills the grid untouched. */}
              <div
                className={`grid grid-cols-1 gap-5 ${
                  visible.length <= 2
                    ? 'sm:grid-cols-2'
                    : visible.length === 3
                      ? 'sm:grid-cols-2 lg:grid-cols-3'
                      : 'sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                }`}
                style={
                  visible.length < 4
                    ? { maxWidth: `${visible.length * 21.25}rem` }
                    : undefined
                }
              >
                {visible.map((template, index) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    index={index}
                    eager={index < 4}
                    onPreview={openPreview}
                    formatUsdPrice={formatUsdPrice}
                  />
                ))}
              </div>

              {/* Placeholder for the dedicated /templates route: for now this
                  expands in place. When that page lands, swap this button for a
                  <Link to="/templates">. */}
              {remaining > 0 && (
                <div className="mt-12 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    data-cursor="expand"
                    className="group inline-flex items-center gap-2.5 rounded-full border border-white/12 bg-white/[0.03] px-7 py-3.5 text-[0.875rem] font-medium text-white/75 transition-colors duration-300 hover:border-pink-400/40 hover:bg-pink-500/10 hover:text-white"
                  >
                    See all {matches.length} stories
                    <ArrowDown className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-y-0.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <TemplateDetailModal
        template={preview}
        closing={previewClosing}
        onClose={closePreview}
        formatUsdPrice={formatUsdPrice}
      />
    </Scene>
  );
}
