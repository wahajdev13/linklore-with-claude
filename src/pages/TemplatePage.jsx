import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import Navbar from '../components/Navbar';

export default function TemplatePage() {
  const { id } = useParams();
  const navigate = useNavigate();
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
      <div className="min-h-screen bg-[#0B0B0F] text-white flex items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-pink-500 border-t-transparent" />
      </div>
    );
  }

  if (!template) {
    return (
      <div className="min-h-screen bg-[#0B0B0F] text-white flex flex-col items-center justify-center">
        <h1 className="text-2xl font-bold mb-4">Template Not Found</h1>
        <button onClick={() => navigate('/')} className="text-pink-400 hover:text-pink-300">Go back home</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-white font-sans selection:bg-[#EC4899]/30">
      <Navbar />
      
      <main className="pt-32 pb-24 px-6 max-w-6xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Media */}
          <div className="relative rounded-[2rem] overflow-hidden border border-white/10 shadow-[0_0_50px_rgba(236,72,153,0.1)]">
            <div className="aspect-[4/3] bg-black/40">
              {template.videoLink ? (
                <iframe 
                  src={template.videoLink} 
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : template.thumbnail ? (
                <img src={template.thumbnail} alt={template.title} className="w-full h-full object-cover" />
              ) : (
                <div className={`w-full h-full bg-gradient-to-br ${template.gradient || 'from-pink-500/30 to-purple-500/30'}`} />
              )}
            </div>
          </div>

          {/* Right: Checkout / Info */}
          <div>
            {template.accent && (
              <span className="inline-block px-3 py-1 mb-6 text-[10px] uppercase tracking-widest text-pink-400 border border-pink-400/30 rounded-full bg-pink-500/10">
                {template.accent}
              </span>
            )}
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">{template.title}</h1>
            <p className="text-lg text-white/60 leading-relaxed mb-10">
              {template.description}
            </p>

            <div className="bg-[#12121A]/80 border border-white/10 rounded-3xl p-8 mb-8 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-8 pb-8 border-b border-white/10">
                <span className="text-white/60">Total Price</span>
                <div className="text-right">
                  <div className="flex items-end gap-3 justify-end">
                    <span className="text-4xl font-semibold">{template.price}</span>
                    {template.discount && (
                      <span className="text-sm font-medium text-pink-400 bg-pink-400/10 px-2 py-0.5 rounded mb-1">
                        {template.discount}% OFF
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-white/40 mt-2">One-time payment. Lifetime access.</p>
                </div>
              </div>

              <button className="w-full rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 px-6 py-5 text-base font-medium text-white shadow-[0_0_30px_rgba(236,72,153,0.18)] transition-all hover:shadow-[0_0_40px_rgba(236,72,153,0.3)] hover:-translate-y-0.5 flex items-center justify-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                Complete Purchase
              </button>
            </div>
            
            <ul className="space-y-4 text-sm text-white/50">
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                Instant Delivery directly to your email
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                Fully customizable assets included
              </li>
              <li className="flex items-center gap-3">
                <svg className="w-5 h-5 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                24/7 Premium Support
              </li>
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
