import useScrollReveal from "../hooks/useScrollReveal";
import useCurrencyPricing from "../hooks/useCurrencyPricing";
import { useNavigate, useLocation } from "react-router-dom";

import { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import TemplateDetailModal from "./TemplateDetailModal";
import { getDiscountedUsdAmount, parseUsdAmount } from "../utils/currency";
import { smoothScrollTo } from "../utils/smoothScroll";

function TemplateCard({ template, visible, index, onClick, formatUsdPrice }) {
  const navigate = useNavigate();
  const discount = Number(template.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const originalPrice = parseUsdAmount(template.price);
  const discountedPrice = getDiscountedUsdAmount(
    template.price,
    template.discount
  );

  return (
    <article
      className={`reveal cursor-pointer ${visible ? "active" : ""}`}
      style={{ transitionDelay: `${index * 120}ms` }}
      onClick={onClick}
    >
      <div className="group relative overflow-hidden rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-6 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-2 hover:scale-[1.02] hover:border-pink-400/40">
        <div className="pointer-events-none absolute inset-0 rounded-[28px] bg-[linear-gradient(180deg,rgba(255,255,255,0.08),transparent_28%)] opacity-70" />
        <div className="pointer-events-none absolute -inset-px rounded-[28px] bg-gradient-to-r from-pink-500/0 via-fuchsia-400/0 to-purple-500/0 opacity-0 blur-xl transition-all duration-300 group-hover:from-pink-500/25 group-hover:via-fuchsia-400/20 group-hover:to-purple-500/25 group-hover:opacity-100" />

        <div
          className={`relative mb-5 h-44 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${template.gradient || 'from-pink-500/30 to-purple-500/30'}`}
        >
          {template.thumbnail ? (
            <img src={template.thumbnail} alt={template.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
          ) : (
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.16),transparent_45%)]" />
          )}
          {template.accent && (
            <div className="absolute left-5 top-5 rounded-full border border-white/15 bg-black/25 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-white/75">
              {template.accent}
            </div>
          )}
          {hasDiscount && (
            <div className="absolute right-[-42px] top-5 w-36 rotate-45 bg-gradient-to-r from-pink-500 to-purple-600 py-1.5 text-center text-xs font-bold tracking-[0.18em] text-white shadow-[0_12px_30px_rgba(236,72,153,0.3)]">
              -{template.discount}%
            </div>
          )}
        </div>

        <div className="relative">
          <p className="text-[11px] uppercase tracking-[0.22em] text-pink-400">
            Story Preview
          </p>

          <h3 className="mt-2 text-2xl font-semibold tracking-tight text-white">
            {template.title}
          </h3>

          <p className="mt-3 min-h-[72px] text-sm leading-6 text-white/60 line-clamp-3">
            {template.description}
          </p>

          <div className="mt-5 flex items-center justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/35">
                Price
              </p>
              <div className="flex items-center gap-2 mt-1">
                {hasDiscount ? (
                  <>
                    <p className="text-sm font-medium text-white">
                      {formatUsdPrice(discountedPrice)}
                    </p>
                    <p className="text-sm text-gray-500 line-through">
                      {formatUsdPrice(originalPrice)}
                    </p>
                  </>
                ) : (
                  <p className="text-sm font-medium text-white/80">
                    {formatUsdPrice(originalPrice)}
                  </p>
                )}
              </div>
            </div>
            <div className="h-px flex-1 bg-gradient-to-r from-white/0 via-white/10 to-white/0" />
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/template/${template.id}`);
            }}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-4 py-3 text-sm font-medium text-white shadow-[0_0_30px_rgba(236,72,153,0.18)] transition-all duration-300 group-hover:shadow-[0_0_34px_rgba(236,72,153,0.3)] active:scale-95 cursor-pointer hover:scale-[1.02]"
          >
            Preview Story
          </button>
        </div>
      </div>
    </article>
  );
}

export default function TemplatesSection() {
  const { ref, isVisible } = useScrollReveal();
  const { formatUsdPrice } = useCurrencyPricing();
  const navigate = useNavigate();
  const location = useLocation();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  
  // Filter States
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPriceRange, setSelectedPriceRange] = useState('All');

  const categories = ['All', 'Memories', 'Proposal', 'Valentine', 'Birthday', 'Anniversary', 'Apology'];
  const priceRanges = ['All', 'Under $10', '$10 - $20', 'Over $20'];

  const getPriceRangeLabel = (range) => {
    if (range === 'Under $10') return `Under ${formatUsdPrice(10)}`;
    if (range === '$10 - $20') {
      return `${formatUsdPrice(10)} - ${formatUsdPrice(20)}`;
    }
    if (range === 'Over $20') return `Over ${formatUsdPrice(20)}`;
    return range;
  };

  useEffect(() => {
    const category = location.state?.scrollToCategory;
    if (category && categories.includes(category)) {
      setSelectedCategory(category);
      // Scroll to templates section smoothly
      setTimeout(() => {
        smoothScrollTo('templates');
      }, 100);
      // Clear state so back-button doesn't re-trigger the filter
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.state]);

  const retryFetchTemplates = () => {
    setLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "templates"));
        const fetchedTemplates = [];
        querySnapshot.forEach((doc) => {
          fetchedTemplates.push({ id: doc.id, ...doc.data() });
        });
        setTemplates(fetchedTemplates);
      } catch (error) {
        console.error("Error fetching templates: ", error);
        setLoadError(
          error?.code === "permission-denied"
            ? "We couldn't load the gallery right now. Please try again in a moment."
            : "Something went wrong loading the templates. Check your connection and try again."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchTemplates();
  }, [reloadKey]);

  const getNumericPrice = (priceStr) => {
    if (!priceStr) return 0;
    const match = String(priceStr).match(/\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : 0;
  };

  const filteredTemplates = templates.filter(template => {
    const matchCategory = selectedCategory === 'All' || template.category === selectedCategory;
    
    let matchPrice = true;
    if (selectedPriceRange !== 'All') {
      const price = getNumericPrice(template.price);
      if (selectedPriceRange === 'Under $10') matchPrice = price < 10;
      else if (selectedPriceRange === '$10 - $20') matchPrice = price >= 10 && price <= 20;
      else if (selectedPriceRange === 'Over $20') matchPrice = price > 20;
    }
    
    return matchCategory && matchPrice;
  });

  return (
    <section
      id="templates"
      ref={ref}
      className={`reveal relative overflow-hidden bg-transparent py-24 text-white sm:py-28 ${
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

        <div className="flex flex-col items-center gap-10 lg:flex-row lg:items-start">
          {/* Sidebar Filters */}
          <aside className={`reveal w-full max-w-md shrink-0 self-center lg:w-72 lg:max-w-none lg:self-start ${isVisible ? "active" : ""}`} style={{ transitionDelay: "200ms" }}>
            <div className="sticky top-24 mx-auto space-y-8 rounded-3xl border border-white/10 bg-[#12121A]/80 p-6 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl lg:mx-0">
              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/50 mb-4 font-semibold">Category</h3>
                <div className="space-y-2">
                  {categories.map(cat => (
                    <label key={cat} className="flex items-center gap-3 cursor-pointer group">
                      <input type="radio" name="category" value={cat} checked={selectedCategory === cat} onChange={(e) => setSelectedCategory(e.target.value)} className="peer sr-only" />
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-pink-400 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-[#12121A] ${selectedCategory === cat ? 'bg-pink-500 border-pink-500' : 'border-white/20 group-hover:border-white/40'}`}>
                        {selectedCategory === cat && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                      </div>
                      <span className={`text-sm transition-colors ${selectedCategory === cat ? 'text-white' : 'text-white/60 group-hover:text-white/80'}`}>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="h-px w-full bg-gradient-to-r from-white/0 via-white/10 to-white/0" />

              <div>
                <h3 className="text-xs uppercase tracking-[0.2em] text-white/50 mb-4 font-semibold">Price Range</h3>
                <div className="space-y-2">
                  {priceRanges.map(range => (
                    <label key={range} className="flex items-center gap-3 cursor-pointer group">
                      <input type="radio" name="priceRange" value={range} checked={selectedPriceRange === range} onChange={(e) => setSelectedPriceRange(e.target.value)} className="peer sr-only" />
                      <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-pink-400 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-[#12121A] ${selectedPriceRange === range ? 'bg-pink-500 border-pink-500' : 'border-white/20 group-hover:border-white/40'}`}>
                        {selectedPriceRange === range && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                      </div>
                      <span className={`text-sm transition-colors ${selectedPriceRange === range ? 'text-white' : 'text-white/60 group-hover:text-white/80'}`}>{getPriceRangeLabel(range)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Templates Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="flex justify-center items-center h-64">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
              </div>
            ) : loadError ? (
              <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-pink-400/30 rounded-3xl bg-pink-500/5 px-6">
                <p className="text-white/80 mb-1">{loadError}</p>
                <p className="text-xs text-white/40 mb-4">Nothing is wrong with your order — the gallery just didn't load.</p>
                <button
                  onClick={retryFetchTemplates}
                  className="rounded-full border border-pink-400/40 px-5 py-2 text-sm text-pink-300 transition-colors hover:border-pink-300 hover:text-pink-200"
                >
                  Try again
                </button>
              </div>
            ) : filteredTemplates.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-64 text-center border border-dashed border-white/10 rounded-3xl bg-white/5">
                <p className="text-white/60 mb-2">No templates found matching your criteria.</p>
                <button 
                  onClick={() => { setSelectedCategory('All'); setSelectedPriceRange('All'); }}
                  className="text-sm text-pink-400 hover:text-pink-300 transition-colors"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-2">
                {filteredTemplates.map((template, index) => (
                  <TemplateCard
                    key={template.id}
                    template={template}
                    visible={isVisible}
                    index={index}
                    onClick={() => setSelectedTemplate(template)}
                    formatUsdPrice={formatUsdPrice}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <TemplateDetailModal 
        template={selectedTemplate} 
        onClose={() => setSelectedTemplate(null)}
        formatUsdPrice={formatUsdPrice}
      />
    </section>
  );
}
