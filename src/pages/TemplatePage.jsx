import { useParams, useNavigate } from 'react-router-dom';
import { MessageCircle, Sparkles, Clock, CheckCheck, Wallet, Landmark, Smartphone, ExternalLink } from 'lucide-react';
import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import Navbar from '../components/Navbar';
import OrderForm from '../components/OrderForm';
import useCurrencyPricing from '../hooks/useCurrencyPricing';
import paypalLogo from '../assets/paypal-logo.svg';
import { getDiscountedUsdAmount } from '../utils/currency';

function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    return `https://www.youtube.com/embed/${match[2]}`;
  }
  return null;
}

export default function TemplatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { formatUsdPrice } = useCurrencyPricing();
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const docRef = doc(db, 'templates', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setTemplate({ id: docSnap.id, ...docSnap.data() });
        } else {
          console.error("No such template!");
        }
      } catch (error) {
        console.error("Error fetching template:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplate();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-transparent text-white flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-transparent text-white flex flex-col items-center justify-center px-6">
        <h1 className="text-3xl font-bold tracking-tight mb-4">Template Not Found</h1>
        <button onClick={() => navigate('/')} className="text-pink-400 transition-colors duration-200 hover:text-pink-300 active:scale-95 cursor-pointer">Go back home</button>
      </div>
    );
  }

  const discount = Number(template.discount);
  const hasDiscount = Number.isFinite(discount) && discount > 0;
  const displayedPrice = getDiscountedUsdAmount(template.price, template.discount);

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(236,72,153,0.16),transparent_28%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.14),transparent_24%),linear-gradient(180deg,transparent_0%,transparent_55%,#10101A_100%)] text-white font-sans selection:bg-[#EC4899]/30">
      <Navbar />

      <main className="pt-32 md:pt-36 pb-24 md:pb-28 px-6 max-w-6xl mx-auto">

        {/* Template header */}
        <div className="mb-16 md:mb-20">
          {template.accent && (
            <span className="inline-block px-3.5 py-1.5 mb-5 text-[10px] font-medium uppercase tracking-[0.32em] text-pink-300 border border-pink-400/20 rounded-full bg-pink-500/10 shadow-[0_10px_35px_rgba(236,72,153,0.12)]">
              {template.accent}
            </span>
          )}
          <h1 className="text-5xl md:text-6xl font-bold tracking-[-0.04em] leading-[0.95] mb-5 max-w-4xl">{template.title}</h1>
          <p className="text-base md:text-xl text-white/58 leading-8 max-w-2xl">{template.description}</p>
        </div>

        {/* Pricing badge */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mb-16 md:mb-20">
          <div className="flex items-end gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 backdrop-blur-xl shadow-[0_12px_40px_rgba(0,0,0,0.28)]">
            <span className="text-4xl md:text-[2.75rem] font-semibold tracking-[-0.04em] text-white">{formatUsdPrice(displayedPrice)}</span>
            {hasDiscount && (
              <span className="text-[11px] font-semibold tracking-[0.24em] uppercase text-pink-300 bg-pink-400/10 px-2.5 py-1 rounded-full mb-1 border border-pink-400/20">
                {template.discount}% OFF
              </span>
            )}
          </div>
          <span className="text-[11px] uppercase tracking-[0.28em] text-white/35">One-time payment · Lifetime access</span>
        </div>

        {/* Two-column: Video | Order Form */}
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">

          {/* Left: Video / Media — sticky on desktop */}
          <div className="lg:sticky lg:top-28">
            <div className="relative rounded-[2rem] overflow-hidden border border-white/10 bg-white/[0.03] shadow-[0_8px_30px_rgba(0,0,0,0.35),0_0_60px_rgba(236,72,153,0.12)] backdrop-blur-xl">
              <div className="aspect-[4/3] bg-black/50 relative flex items-center justify-center">
                {template.videoLink ? (
                  getYouTubeEmbedUrl(template.videoLink) ? (
                    <iframe
                      src={getYouTubeEmbedUrl(template.videoLink)}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <p className="text-white/50 text-sm">Video preview unavailable</p>
                  )
                ) : template.thumbnail ? (
                  <img src={template.thumbnail} alt={template.title} className="w-full h-full object-cover" />
                ) : (
                  <div className={`w-full h-full bg-gradient-to-br ${template.gradient || 'from-pink-500/30 to-purple-500/30'}`} />
                )}
              </div>
            </div>

            {/* Live Demo Button */}
            {template.liveDemoUrl && (
              <div className="mt-6 flex justify-center">
                <a
                  href={template.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-sheen inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-[#12121A]/80 border border-pink-500/30 text-pink-400 font-semibold text-sm shadow-[0_0_20px_rgba(236,72,153,0.15)] hover:bg-pink-500/10 hover:border-pink-500/50 hover:text-pink-300 hover:shadow-[0_0_30px_rgba(236,72,153,0.25)] hover:-translate-y-0.5 active:scale-95 transition-all cursor-pointer w-full justify-center backdrop-blur-xl"
                >
                  <ExternalLink className="w-4 h-4" />
                  View Live Demo
                </a>
              </div>
            )}

            {/* Perks under the video */}
            <ul className="mt-8 space-y-4 text-sm text-white/52">
              {[
                { text: 'Delivered Straight to Your WhatsApp', icon: MessageCircle },
                { text: 'Personalize Names, Message, Colors & More', icon: Sparkles },
                { text: 'Delivered Within 1-2 Days', icon: Clock },
              ].map(({ text, icon: Icon }) => (
                <li key={text} className="flex items-center gap-3.5 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur-sm">
                  <Icon className="w-4 h-4 text-pink-400 flex-shrink-0" />
                  {text}
                </li>
              ))}
            </ul>
          </div>

          {/* Right: What You Get + Order Form */}
          <div className="space-y-6">
            <section className="rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-6 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-pink-300">
                What You Get
              </p>
              <ul className="mt-5 space-y-3.5">
                {[
                  'Personalized recipient name on your story website',
                  "We'll personally deliver it to you on WhatsApp",
                  'Preview the story before confirming payment',
                  '1-2 day delivery',
                  'Optional message, photos & color customization (extra charges apply)',
                ].map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/[0.02] px-4 py-3 text-sm text-white/68 shadow-[0_10px_30px_rgba(0,0,0,0.16)]"
                  >
                    <CheckCheck className="h-4 w-4 flex-shrink-0 text-pink-400" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <OrderForm
              templateName={template.title}
              displayedPrice={formatUsdPrice(displayedPrice)}
            />

            {/* Payment Methods Trust Strip */}
            <div className="rounded-[28px] border border-[#232335] bg-[#12121A]/80 p-5 shadow-[0_18px_60px_rgba(0,0,0,0.28)] backdrop-blur-xl flex flex-col items-center">
              <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/40 mb-3 text-center">
                Accepted Payment Methods
              </span>
              <div className="flex flex-wrap justify-center gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Smartphone className="w-3.5 h-3.5 opacity-70" /> UPI
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Smartphone className="w-3.5 h-3.5 opacity-70" /> Google Pay
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Smartphone className="w-3.5 h-3.5 opacity-70" /> PhonePe
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Wallet className="w-3.5 h-3.5 opacity-70" /> Paytm
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Smartphone className="w-3.5 h-3.5 opacity-70" /> EasyPaisa
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Smartphone className="w-3.5 h-3.5 opacity-70" /> JazzCash
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <Landmark className="w-3.5 h-3.5 opacity-70" /> Bank Transfer
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#232335] bg-white/[0.02] text-[11px] text-white/60">
                  <img src={paypalLogo} alt="PayPal" className="w-3.5 h-3.5 opacity-80" /> PayPal
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
