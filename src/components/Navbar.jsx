import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import useCurrencyPricing from '../hooks/useCurrencyPricing';
import useGoToCategory from '../hooks/useGoToCategory';
import useGoToSection from '../hooks/useGoToSection';
import useScrollLock from '../hooks/useScrollLock';
import { subscribe } from '../lib/stage';

const NAV_ITEMS = [
  { id: 'templates', label: 'Stories' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'studio', label: 'Studio' },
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
  const menuOverlayRef = useRef(null);
  const railRef = useRef(null);
  const scrolledRef = useRef(false);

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
        if (railRef.current) {
          railRef.current.style.transform = `scaleX(${s.scroll.progress})`;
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
          className="h-full origin-left bg-gradient-to-r from-pink-500 via-fuchsia-400 to-purple-500"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* ── First-visit currency choice ── */}
      {showCurrencyPrompt && (
        <div className="fixed inset-0 z-[75] overflow-y-auto overscroll-contain bg-[#04040a]/80 px-4 py-6 backdrop-blur-md">
          <div className="flex min-h-full items-center justify-center">
          <div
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
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3.5 text-left transition-all duration-300 disabled:cursor-wait ${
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
                            : 'border-white/[0.08] text-white/40'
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
        </div>
      )}

      {/* ── Floating pill ── */}
      {/* data-nav: smoothScrollTo measures this to work out how much clearance a
          section heading needs, since the pill's height changes on scroll. */}
      <header
        data-nav
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4 sm:px-6"
      >
        <nav
          aria-label="Main"
          className={`flex w-full max-w-[1200px] items-center justify-between gap-4 rounded-full border transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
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
                    className={`absolute inset-0 rounded-full bg-white/[0.07] transition-all duration-500 ${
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
                className={`flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-2 transition-all duration-300 disabled:cursor-wait ${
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

              <div
                role="menu"
                className={`absolute right-0 top-[calc(100%+0.6rem)] w-[210px] origin-top-right rounded-3xl border border-white/[0.09] bg-[#0b0b12]/95 p-2 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.95)] backdrop-blur-2xl transition-all duration-300 ${
                  isCurrencyOpen
                    ? 'pointer-events-auto translate-y-0 opacity-100'
                    : 'pointer-events-none -translate-y-2 opacity-0'
                }`}
              >
                <p className="type-micro px-3 py-2.5 text-white/25">Currency</p>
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
                      <span className="type-micro text-white/35">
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
        <div
          className="absolute inset-0 bg-[#04040a]/95 backdrop-blur-2xl"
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

          <nav aria-label="Mobile" className="mt-14 flex flex-col gap-1">
            {NAV_ITEMS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`type-editorial py-3 text-left text-[2.5rem] leading-none text-white/85 transition-all duration-500 ${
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
              className={`type-editorial py-3 text-[2.5rem] leading-none text-white/85 transition-all duration-500 ${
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
              <p className="type-micro mb-4 text-white/25">By occasion</p>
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
