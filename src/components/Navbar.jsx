import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import useCurrencyPricing from '../hooks/useCurrencyPricing';
import useFocusTrap from '../hooks/useFocusTrap';
import useGoToCategory from '../hooks/useGoToCategory';
import useGoToSection from '../hooks/useGoToSection';
import useScrollLock from '../hooks/useScrollLock';
import { subscribe } from '../lib/stage';

const NAV_ITEMS = [
  { id: 'templates', label: 'Stories' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'faq', label: 'FAQ' },
];

const OCCASIONS = ['Birthday', 'Proposal', 'Anniversary', 'Valentine', 'Memories'];

export default function Navbar() {
  const location = useLocation();
  const goToSection = useGoToSection();
  const goToCategory = useGoToCategory();

  const [isScrolled, setIsScrolled] = useState(false);
  const [spySection, setSpySection] = useState('');
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Scroll-spy only means anything on the homepage, so derive rather than
  // clearing state in an effect.
  const activeSection = location.pathname === '/' ? spySection : '';

  const currencyMenuRef = useRef(null);
  const currencyPromptRef = useRef(null);
  const menuOverlayRef = useRef(null);
  const railRef = useRef(null);
  const scrolledRef = useRef(false);
  const railStepRef = useRef(-1);

  const {
    currencyContext,
    currencyOptions,
    closeCurrencyPrompt,
    showCurrencyPrompt,
    isUpdatingCurrency,
    setSelectedCountry,
  } = useCurrencyPricing();

  const activeCurrency = useMemo(
    () =>
      currencyOptions.find(
        (option) => option.countryCode === currencyContext.countryCode
      ) || currencyOptions[0],
    [currencyContext.countryCode, currencyOptions]
  );

  // Reading progress + the scrolled state both come off the shared stage loop
  // rather than a second scroll listener. State only changes at the threshold.
  useEffect(
    () =>
      subscribe((s) => {
        // `.progress-rail` in the reduced-motion block is the live authority here:
        // a media query re-evaluates when the OS setting changes, whereas
        // `stage.reduced` is sampled once at bind. Skipping the write just avoids
        // doing per-frame work whose result is already overridden.
        //
        // Guarded for the same reason every custom-property write on the site is.
        // The stage loop never idles — `frame()` re-arms unconditionally and only
        // stops when the last subscriber leaves — so an unguarded write here was
        // 60 style invalidations on the rail, 60 compositor commits and 60 freshly
        // allocated template strings *per second on a completely idle page with no
        // scrolling at all*. That is the bug `usePointerVars` already documents
        // ("an idle page paid for a full hero subtree style recalc 60 times a
        // second"), and the `isScrolled` write directly below was already guarded,
        // so the omission was inconsistent inside this one callback.
        //
        // Quantized rather than epsilon-guarded, because the rail spans the whole
        // viewport: a plain `abs(delta) > 0.002` gate can settle 0.0019 short of a
        // boundary and never close the gap, which at 1440px leaves a ~3px lit
        // sliver at the very top of the page after scrolling back up. Rounding to
        // a step means 0 and 1 are exactly representable, so both ends always
        // resolve. 1/1000 of full document progress is under 2px of rail at 1920,
        // and during a real scroll the value still changes ~60×/s — the writes
        // are only saved when nothing is moving.
        const railStep = Math.round(s.scroll.progress * 1000);
        if (railRef.current && !s.reduced && railStep !== railStepRef.current) {
          railStepRef.current = railStep;
          railRef.current.style.transform = `scaleX(${railStep / 1000})`;
        }

        const next = s.scroll.y > 24;
        if (next !== scrolledRef.current) {
          scrolledRef.current = next;
          setIsScrolled(next);
        }
      }),
    []
  );

  useEffect(() => {
    const onPointerDown = (event) => {
      if (
        currencyMenuRef.current &&
        !currencyMenuRef.current.contains(event.target)
      ) {
        setIsCurrencyOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      setIsCurrencyOpen(false);
      setIsMenuOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  // Scroll-spy, home page only.
  useEffect(() => {
    if (location.pathname !== '/') return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setSpySection(entry.target.id);
        });
      },
      { rootMargin: '-40% 0px -52% 0px', threshold: 0 }
    );

    ['home', ...NAV_ITEMS.map((item) => item.id)].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [location.pathname]);

  useScrollLock(isMenuOpen);
  useScrollLock(showCurrencyPrompt);

  // Both of these are `aria-modal` dialogs, which constrains assistive tech but
  // leaves the tab order alone — so without a trap the page behind the scrim
  // stays reachable. See the hook.
  useFocusTrap(showCurrencyPrompt, currencyPromptRef);
  useFocusTrap(isMenuOpen, menuOverlayRef);

  const handleNav = (sectionId) => {
    goToSection(sectionId);
    setIsMenuOpen(false);
  };

  const handleCurrency = async (countryCode) => {
    await setSelectedCountry(countryCode);
    setIsCurrencyOpen(false);
  };

  return (
    <>
      {/* ── Reading progress ── */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-px bg-white/[0.06]"
      >
        <div
          ref={railRef}
          className="progress-rail h-full origin-left bg-gradient-to-r from-pink-500 via-fuchsia-400 to-purple-500"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* ── First-visit currency choice ── */}
      {/* Portalled to <body>, for a reason unrelated to stacking: `Navbar` renders
          above the page's own content, so an `<h2>` sitting in this panel was the
          first heading in the document on every first visit — the `<h1>` of the
          page behind it came second. A portal appends after `#root`, which puts
          the document outline back in order whether or not the panel is showing.

          No `backdrop-filter` on the scrim: it is `bg-[#04040a]/80` over the
          particle canvas, which repaints every frame, so the Gaussian can never be
          cached — it would be re-run over the full viewport, per frame, and then
          80% covered by near-black paint. `.glass-blur` on the panel itself stays;
          that one is small and static. */}
      {showCurrencyPrompt &&
        createPortal(
          <div className="fixed inset-0 z-[75] overflow-y-auto overscroll-contain bg-[#04040a]/80 px-4 py-6">
          <div className="flex min-h-full items-center justify-center">
          <div
            ref={currencyPromptRef}
            role="dialog"
            aria-modal="true"
            aria-label="Choose your currency"
            className="glass glass-blur relative w-full max-w-md overflow-hidden rounded-[28px] p-6 sm:p-7"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(236,72,153,0.16),transparent_38%)]"
            />

            <div className="relative">
              <p className="type-micro text-pink-300">Choose your currency</p>
              <h2 className="type-editorial mt-4 text-3xl text-white">
                See prices the way you think about money
              </h2>
              <p className="mt-4 text-[0.875rem] leading-7 text-white/50">
                Pick your country once and we&rsquo;ll keep prices consistent across
                this visit — including the WhatsApp order message.
              </p>

              <div className="mt-7 grid gap-2.5">
                {currencyOptions.map((option) => {
                  const isActive =
                    option.countryCode === currencyContext.countryCode;

                  return (
                    <button
                      key={option.countryCode}
                      type="button"
                      onClick={() => handleCurrency(option.countryCode)}
                      disabled={isUpdatingCurrency}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-colors duration-300 disabled:cursor-wait ${
                        isActive
                          ? 'border-pink-400/35 bg-[linear-gradient(135deg,rgba(236,72,153,0.18),rgba(139,92,246,0.12))]'
                          : 'border-white/[0.08] bg-white/[0.03] hover:border-white/15 hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="text-[0.9375rem] font-medium text-white">
                        {option.countryName}
                      </span>
                      <span
                        className={`type-micro rounded-full border px-2.5 py-1.5 ${
                          isActive
                            ? 'border-pink-400/30 bg-pink-500/15 text-pink-100'
                            : 'border-white/[0.08] text-white/60'
                        }`}
                      >
                        {isUpdatingCurrency && isActive ? '···' : option.currency}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={closeCurrencyPrompt}
                disabled={isUpdatingCurrency}
                className="mt-5 w-full rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm font-medium text-white/60 transition-colors duration-300 hover:text-white disabled:cursor-wait"
              >
                Continue in USD
              </button>
            </div>
          </div>
          </div>
        </div>,
        document.body
      )}

      {/* ── Floating pill ── */}
      {/* data-nav: smoothScrollTo measures this to work out how much clearance a
          section heading needs, since the pill's height changes on scroll. */}
      <header
        data-nav
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:px-6"
      >
        {/* `transition-all` here interpolated three things the performance
            contract bans or discourages: `box-shadow` (explicitly banned — a
            full-width blurred shadow repainted every frame), `backdrop-filter`
            (0 → blur(22px) saturate(150%), the single most expensive of the
            three) and `padding` (layout). All on the FIRST scroll gesture of
            every session, while the page is still hydrating and starting the
            canvas. Padding stays in the list so the pill still glides — it
            relayouts only its own out-of-flow subtree — while the shadow and the
            blur simply arrive. */}
        <nav
          aria-label="Main"
          className={`flex w-full max-w-[1200px] items-center justify-between gap-4 rounded-full border transition-[background-color,border-color,padding] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isScrolled
              ? 'glass glass-blur border-white/[0.09] px-4 py-2.5 shadow-[0_20px_60px_-25px_rgba(0,0,0,0.9)] sm:px-5'
              : 'border-transparent bg-transparent px-2 py-4 sm:px-3'
          }`}
        >
          <Link
            to="/"
            className="group relative flex shrink-0 items-center py-2 text-xl font-bold tracking-tight"
            aria-label="LinkLore home"
          >
            <span className="brand-mark">LinkLore</span>
            <span className="pointer-events-none absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-gradient-to-r from-pink-500 to-purple-500 transition-transform duration-500 group-hover:scale-x-100" />
          </Link>

          <div className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`relative rounded-full px-4 py-2 text-[0.875rem] font-medium transition-colors duration-300 ${
                    isActive ? 'text-white' : 'text-white/50 hover:text-white/85'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full bg-white/[0.07] transition-[opacity,scale] duration-500 ${
                      isActive ? 'scale-100 opacity-100' : 'scale-90 opacity-0'
                    }`}
                  />
                  <span className="relative">{item.label}</span>
                </button>
              );
            })}
            <Link
              to="/about"
              className="rounded-full px-4 py-2 text-[0.875rem] font-medium text-white/50 transition-colors duration-300 hover:text-white/85"
            >
              About
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Currency */}
            <div className="relative" ref={currencyMenuRef}>
              <button
                type="button"
                onClick={() => setIsCurrencyOpen((open) => !open)}
                disabled={isUpdatingCurrency}
                aria-haspopup="menu"
                aria-expanded={isCurrencyOpen}
                className={`flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-2 transition-colors duration-300 disabled:cursor-wait ${
                  isCurrencyOpen
                    ? 'border-pink-400/40 bg-pink-500/10'
                    : 'border-white/[0.09] bg-white/[0.03] hover:border-white/20'
                }`}
              >
                <span className="type-micro text-white/70">
                  {activeCurrency.currency}
                </span>
                {isUpdatingCurrency && (
                  <span className="h-1 w-1 animate-pulse rounded-full bg-pink-400" />
                )}
              </button>

              {/* Only `translate` and `opacity` differ between the two states.
                  `transition-all` also enrolled the 80px-blur `box-shadow` —
                  banned by the performance contract — in the transition list.
                  The `backdrop-blur-2xl` that used to sit here is gone for the
                  same reason as the mobile menu's below: `bg-[#0b0b12]/95` is
                  95% opaque, so the blur was resolving 5% of the panel while
                  costing a full backdrop read of whatever it overlapped. */}
              <div
                role="menu"
                className={`absolute right-0 top-[calc(100%+0.6rem)] w-[210px] origin-top-right rounded-3xl border border-white/[0.09] bg-[#0b0b12]/95 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)] transition-[opacity,translate] duration-300 ${
                  isCurrencyOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-2 opacity-0'
                }`}
              >
                <p className="type-micro px-3 py-2.5 text-white/50">Currency</p>
                {currencyOptions.map((option) => {
                  const isActive =
                    option.countryCode === activeCurrency.countryCode;

                  return (
                    <button
                      key={option.countryCode}
                      type="button"
                      role="menuitem"
                      onClick={() => handleCurrency(option.countryCode)}
                      disabled={isUpdatingCurrency}
                      className={`flex min-h-11 w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left transition-colors duration-300 disabled:cursor-wait ${
                        isActive
                          ? 'bg-[linear-gradient(135deg,rgba(236,72,153,0.16),rgba(139,92,246,0.12))] text-white'
                          : 'text-white/55 hover:bg-white/[0.05] hover:text-white'
                      }`}
                    >
                      <span className="text-[0.875rem]">{option.countryName}</span>
                      <span className="type-micro text-white/60">
                        {option.currency}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleNav('templates')}
              className="sheen hidden items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-[0.875rem] font-semibold text-black transition-transform duration-300 hover:-translate-y-0.5 active:scale-95 sm:flex"
            >
              Start
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={isMenuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.09] bg-white/[0.03] text-white/70 transition-colors duration-300 hover:text-white md:hidden"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
          </div>
        </nav>
      </header>

      {/* ── Mobile takeover ── */}
      {/* The whole overlay fades, not just its backdrop — fading only the
          backdrop leaves the panel furniture painted over the page. `inert`
          keeps the hidden panel out of the tab order. */}
      <div
        ref={menuOverlayRef}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!isMenuOpen}
        className={`fixed inset-0 z-[70] overscroll-contain transition-opacity duration-500 md:hidden ${
          isMenuOpen
            ? 'pointer-events-auto opacity-100'
            : 'pointer-events-none opacity-0'
        }`}
      >
        {/* `bg-[#04040a]/95` is 95% opaque, so a full-viewport `backdrop-blur-2xl`
            underneath it was work you could not see — and this is the mobile
            takeover, i.e. the low tier paying for it. */}
        <div
          className="absolute inset-0 bg-[#04040a]/95"
          onClick={() => setIsMenuOpen(false)}
        />

        <div className="relative flex h-full flex-col overflow-y-auto overscroll-contain px-6 pb-10 pt-6">
          <div className="flex items-center justify-between">
            <span className="brand-mark text-xl font-bold">LinkLore</span>
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              aria-label="Close menu"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white/70"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Both `transform` AND `translate` are in the list, not just one:
              Tailwind v4's `translate-y-*` compiles to the standalone
              `translate` property, while the `[transform:…]` arbitrary sets
              `transform`. These items change both, so dropping either half
              would snap that half of the entrance. `opacity` completes it. */}
          <nav aria-label="Mobile" className="mt-14 flex flex-col gap-1">
            {NAV_ITEMS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`type-editorial py-3 text-left text-[2.5rem] leading-none text-white/85 transition-[opacity,transform,translate] duration-500 ${
                  isMenuOpen
                    ? 'translate-y-0 opacity-100 [transform:none]'
                    : 'translate-y-6 opacity-0 [transform:perspective(600px)_rotateX(20deg)_translateY(24px)]'
                }`}
                style={{ transitionDelay: isMenuOpen ? `${120 + index * 70}ms` : '0ms' }}
              >
                {item.label}
              </button>
            ))}
            <Link
              to="/about"
              onClick={() => setIsMenuOpen(false)}
              className={`type-editorial py-3 text-[2.5rem] leading-none text-white/85 transition-[opacity,transform,translate] duration-500 ${
                isMenuOpen
                  ? 'translate-y-0 opacity-100 [transform:none]'
                  : 'translate-y-6 opacity-0 [transform:perspective(600px)_rotateX(20deg)_translateY(24px)]'
              }`}
              style={{ transitionDelay: isMenuOpen ? '400ms' : '0ms' }}
            >
              About
            </Link>
          </nav>

          <div className="mt-auto space-y-6">
            <div className="hairline" />
            <div>
              <p className="type-micro mb-4 text-white/50">By occasion</p>
              <div className="flex flex-wrap gap-2">
                {OCCASIONS.map((occasion) => (
                  <button
                    key={occasion}
                    type="button"
                    onClick={() => {
                      goToCategory(occasion);
                      setIsMenuOpen(false);
                    }}
                    className="inline-flex min-h-11 items-center rounded-full border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-[0.8125rem] text-white/55"
                  >
                    {occasion}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleNav('templates')}
              className="sheen glass-pulse flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-4 text-base font-semibold text-white"
            >
              Browse the gallery
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
