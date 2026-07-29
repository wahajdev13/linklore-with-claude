import { useNavigate } from 'react-router-dom';
import { getDiscountedUsdAmount } from '../utils/currency';

export default function TemplateDetailModal({ template, onClose, formatUsdPrice }) {
  const navigate = useNavigate();

  if (!template) return null;

  const discount = Number(template.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const displayedPrice = getDiscountedUsdAmount(template.price, template.discount);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 text-white font-sans">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
        onClick={onClose}
      />
      
      {/* Modal Content */}
      <div className="relative w-full max-w-4xl bg-[#12121A]/95 border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-black/40 text-white/70 hover:text-white hover:bg-black/60 transition-colors active:scale-95 cursor-pointer"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div className="grid md:grid-cols-5 h-full max-h-[85vh] overflow-y-auto">
          {/* Left/Top side: Media */}
          <div className="md:col-span-3 bg-black/50 aspect-video md:aspect-auto relative min-h-[250px]">
            {template.thumbnail ? (
              <img src={template.thumbnail} alt={template.title} className="absolute inset-0 w-full h-full object-cover" />
            ) : (
              <div className={`absolute inset-0 bg-gradient-to-br ${template.gradient || 'from-pink-500/30 to-purple-500/30'}`} />
            )}
          </div>

          {/* Right/Bottom side: Details */}
          <div className="md:col-span-2 p-8 flex flex-col justify-between">
            <div>
              {template.accent && (
                <span className="inline-block px-3 py-1 mb-4 text-[10px] uppercase tracking-widest text-pink-400 border border-pink-400/30 rounded-full bg-pink-500/10">
                  {template.accent}
                </span>
              )}
              <h2 className="text-3xl font-bold tracking-tight mb-4">{template.title}</h2>
              <p className="text-white/60 text-sm leading-relaxed mb-8">
                {template.description}
              </p>
              
              <div className="bg-white/5 rounded-2xl p-4 border border-white/5 mb-8">
                <p className="text-xs uppercase tracking-widest text-white/40 mb-1">Pricing</p>
                <div className="flex items-end gap-3">
                  <span className="text-3xl font-semibold">
                    {formatUsdPrice ? formatUsdPrice(displayedPrice) : template.price}
                  </span>
                  {hasDiscount && (
                    <span className="text-sm font-medium text-pink-400 bg-pink-400/10 px-2 py-0.5 rounded mb-1">
                      {template.discount}% OFF
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button 
              onClick={() => navigate(`/template/${template.id}`)}
              className="w-full rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-4 text-sm font-medium text-white shadow-[0_0_30px_rgba(236,72,153,0.18)] transition-all hover:shadow-[0_0_40px_rgba(236,72,153,0.3)] hover:-translate-y-0.5 active:scale-95 cursor-pointer"
            >
              Buy It Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
