import { useEffect, useMemo, useRef, useState } from "react";
import useScrollReveal from "../hooks/useScrollReveal";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import useCurrencyPricing from "../hooks/useCurrencyPricing";
import useGoToSection from "../hooks/useGoToSection";

export default function Navbar() {
  const [isCurrencyMenuOpen, setIsCurrencyMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const currencyMenuRef = useRef(null);
  const { ref, isVisible } = useScrollReveal({
    threshold: 0,
    rootMargin: "0px",
  });
  const {
    currencyContext,
    currencyOptions,
    closeCurrencyPrompt,
    showCurrencyPrompt,
    isUpdatingCurrency,
    setSelectedCountry,
  } = useCurrencyPricing();
  const goToSection = useGoToSection();
  const activeCurrencyOption = useMemo(
    () =>
      currencyOptions.find(
        (option) => option.countryCode === currencyContext.countryCode
      ) || currencyOptions[0],
    [currencyContext.countryCode, currencyOptions]
  );

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        currencyMenuRef.current &&
        !currencyMenuRef.current.contains(event.target)
      ) {
        setIsCurrencyMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsCurrencyMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleCurrencySelect = async (countryCode) => {
    await setSelectedCountry(countryCode);
    setIsCurrencyMenuOpen(false);
  };

  const handleNavClick = (sectionId) => {
    goToSection(sectionId);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {showCurrencyPrompt && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#05050A]/72 px-4 backdrop-blur-md">
          <div className="relative w-full max-w-md overflow-hidden rounded-[30px] border border-[#232335] bg-[#12121A]/92 p-6 shadow-[0_28px_100px_rgba(0,0,0,0.5),0_0_80px_rgba(236,72,153,0.1)] backdrop-blur-2xl sm:p-7">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(236,72,153,0.14),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.06),transparent_38%)]" />

            <div className="relative">
              <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-pink-400/20 bg-pink-500/10 shadow-[0_0_30px_rgba(236,72,153,0.12)]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.24em] text-pink-200">
                  FX
                </span>
              </div>

              <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-pink-300">
                Choose Your Currency
              </p>
              <h3 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-white">
                Show prices in your local currency
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/52">
                Pick your country once and we&apos;ll keep prices consistent
                across this visit, including the WhatsApp order message.
              </p>

              <div className="mt-6 grid gap-2.5">
                {currencyOptions.map((option) => {
                  const isActive =
                    option.countryCode === currencyContext.countryCode;

                  return (
                    <button
                      key={option.countryCode}
                      type="button"
                      onClick={() => handleCurrencySelect(option.countryCode)}
                      disabled={isUpdatingCurrency}
                      className={`flex w-full items-center justify-between rounded-[22px] border px-4 py-3.5 text-left transition-all duration-300 disabled:cursor-wait ${
                        isActive
                          ? "border-pink-400/35 bg-[linear-gradient(135deg,rgba(236,72,153,0.18),rgba(139,92,246,0.12))] shadow-[0_14px_34px_rgba(236,72,153,0.12)]"
                          : "border-white/8 bg-white/[0.03] hover:border-white/12 hover:bg-white/[0.05]"
                      }`}
                    >
                      <div>
                        <p className="text-sm font-medium text-white">
                          {option.countryName}
                        </p>
                        <p
                          className={`mt-1 text-[10px] font-medium uppercase tracking-[0.2em] ${
                            isActive ? "text-pink-100/78" : "text-white/35"
                          }`}
                        >
                          {option.currency}
                        </p>
                      </div>
                      <div
                        className={`flex min-w-[56px] items-center justify-center rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                          isActive
                            ? "border-pink-400/30 bg-pink-500/12 text-pink-100"
                            : "border-white/8 bg-white/[0.03] text-white/40"
                        }`}
                      >
                        {isUpdatingCurrency && isActive ? "..." : option.currency}
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={closeCurrencyPrompt}
                disabled={isUpdatingCurrency}
                className="mt-5 w-full rounded-2xl border border-white/8 bg-white/[0.03] px-4 py-3 text-sm font-medium text-white/68 transition-all duration-300 hover:border-white/12 hover:bg-white/[0.05] disabled:cursor-wait"
              >
                Continue with USD
              </button>
            </div>
          </div>
        </div>
      )}

      <nav
        ref={ref}
        className={`reveal fixed top-0 left-0 right-0 z-50 border-b border-[#232335] bg-[#0B0B0F]/80 backdrop-blur-lg ${isVisible ? "active" : ""
          }`}
      >
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link to="/" className="text-2xl font-bold tracking-tight bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] bg-clip-text text-transparent cursor-pointer">
            LinkLore
          </Link>

          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-300">
            <button onClick={() => handleNavClick('home')} className="cursor-pointer bg-transparent border-none p-0 hover:text-white transition-colors duration-300">Home</button>
            <button onClick={() => handleNavClick('templates')} className="cursor-pointer bg-transparent border-none p-0 hover:text-white transition-colors duration-300">Templates</button>
            <button onClick={() => handleNavClick('how-it-works')} className="cursor-pointer bg-transparent border-none p-0 hover:text-white transition-colors duration-300">How It Works</button>
            <button onClick={() => handleNavClick('faq')} className="cursor-pointer bg-transparent border-none p-0 hover:text-white transition-colors duration-300">FAQ</button>
            <Link to="/about" className="hover:text-white transition-colors duration-300">About</Link>
          </div>

          <div className="flex items-center gap-2.5 md:gap-3">
            <div className="relative" ref={currencyMenuRef}>
              <button
                type="button"
                onClick={() => setIsCurrencyMenuOpen((prev) => !prev)}
                disabled={isUpdatingCurrency}
                aria-haspopup="menu"
                aria-expanded={isCurrencyMenuOpen}
                className={`group relative flex h-11 items-center gap-3 overflow-hidden rounded-2xl border bg-[#12121A]/80 pl-3 pr-3.5 text-left shadow-[0_14px_40px_rgba(0,0,0,0.26)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-80 ${
                  isCurrencyMenuOpen
                    ? "border-pink-400/45 shadow-[0_14px_42px_rgba(0,0,0,0.28),0_0_28px_rgba(236,72,153,0.12)]"
                    : "border-[#232335] hover:border-pink-400/25"
                }`}
              >
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent_45%)] opacity-70" />
                <div className="relative flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[9px] font-semibold uppercase tracking-[0.22em] text-pink-200/85">
                  FX
                </div>
                <div className="relative min-w-0">
                  <p className="truncate text-[11px] font-medium leading-none text-white/88">
                    {activeCurrencyOption.countryName}
                  </p>
                  <p className="mt-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/38">
                    {activeCurrencyOption.currency}
                  </p>
                </div>
                <div className="relative ml-1 flex items-center gap-2">
                  {isUpdatingCurrency && (
                    <span className="h-1.5 w-1.5 rounded-full bg-pink-400 animate-pulse" />
                  )}
                  <svg
                    className={`h-3.5 w-3.5 text-white/40 transition-transform duration-300 ${
                      isCurrencyMenuOpen ? "rotate-180" : ""
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="m19 9-7 7-7-7"
                    />
                  </svg>
                </div>
              </button>

              <div
                className={`absolute right-0 top-[calc(100%+0.75rem)] w-[220px] origin-top-right rounded-[24px] border border-[#232335] bg-[#12121A]/92 p-2 shadow-[0_24px_70px_rgba(0,0,0,0.38),0_0_40px_rgba(236,72,153,0.08)] backdrop-blur-2xl transition-all duration-200 ${
                  isCurrencyMenuOpen
                    ? "pointer-events-auto translate-y-0 opacity-100"
                    : "pointer-events-none -translate-y-2 opacity-0"
                }`}
              >
                <div className="mb-1 px-3 py-2">
                  <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-white/32">
                    Select Currency
                  </p>
                </div>

                {currencyOptions.map((option) => {
                  const isActive =
                    option.countryCode === activeCurrencyOption.countryCode;

                  return (
                    <button
                      key={option.countryCode}
                      type="button"
                      onClick={() => handleCurrencySelect(option.countryCode)}
                      disabled={isUpdatingCurrency}
                      className={`flex w-full items-center justify-between rounded-2xl border px-3.5 py-3 text-left transition-all duration-300 disabled:cursor-wait ${
                        isActive
                          ? "border-pink-400/30 bg-[linear-gradient(135deg,rgba(236,72,153,0.16),rgba(139,92,246,0.12))] shadow-[0_10px_28px_rgba(236,72,153,0.08)]"
                          : "border-transparent bg-white/[0.03] hover:border-white/10 hover:bg-white/[0.05]"
                      }`}
                    >
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            isActive ? "text-white" : "text-white/80"
                          }`}
                        >
                          {option.countryName}
                        </p>
                        <p
                          className={`mt-1 text-[10px] font-medium uppercase tracking-[0.2em] ${
                            isActive ? "text-pink-200/80" : "text-white/35"
                          }`}
                        >
                          {option.currency}
                        </p>
                      </div>
                      <div
                        className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-2 text-[10px] font-semibold uppercase tracking-[0.18em] ${
                          isActive
                            ? "border-pink-400/30 bg-pink-500/12 text-pink-100"
                            : "border-white/8 bg-white/[0.03] text-white/38"
                        }`}
                      >
                        {isActive ? "On" : option.currency}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Mobile menu toggle */}
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#232335] bg-[#12121A]/80 text-white/80 backdrop-blur-xl transition-all duration-300 hover:border-pink-400/25 hover:text-white active:scale-95 md:hidden"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

          </div>
        </div>

        {/* Mobile menu panel */}
        <div
          className={`overflow-hidden border-t border-[#232335] bg-[#0B0B0F]/95 backdrop-blur-xl transition-all duration-300 md:hidden ${
            isMobileMenuOpen ? "max-h-96" : "max-h-0"
          }`}
        >
          <div className="flex flex-col px-6 py-4 space-y-1">
            <button onClick={() => handleNavClick('home')} className="cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.05] hover:text-white">
              Home
            </button>
            <button onClick={() => handleNavClick('templates')} className="cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.05] hover:text-white">
              Templates
            </button>
            <button onClick={() => handleNavClick('how-it-works')} className="cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.05] hover:text-white">
              How It Works
            </button>
            <button onClick={() => handleNavClick('faq')} className="cursor-pointer rounded-xl px-4 py-3 text-left text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.05] hover:text-white">
              FAQ
            </button>
            <Link to="/about" onClick={() => setIsMobileMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.05] hover:text-white">
              About
            </Link>
          </div>
        </div>
      </nav>
    </>
  );
}
