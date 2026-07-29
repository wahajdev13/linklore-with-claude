import { useState } from 'react';

const WHATSAPP_NUMBER = 'REPLACE_WITH_YOUR_NUMBER'; // e.g. '923001234567'

const inputClass =
  'w-full rounded-xl border border-white/10 bg-black/35 px-4 py-3.5 text-white shadow-[0_8px_30px_rgba(0,0,0,0.22)] placeholder:text-white/28 transition-all duration-300 focus:outline-none focus:border-pink-400/50 focus:bg-black/45 focus:ring-4 focus:ring-pink-500/15';
const labelClass = 'block text-[11px] font-medium uppercase tracking-[0.24em] text-white/42 mb-3';
const errorClass = 'mt-1.5 text-xs text-red-400';

export default function OrderForm({ templateName, displayedPrice }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    country: '',
    option: 'none', // 'none' | 'custom'
    noCustomizationRecipientName: '',
    message: '',
    colorTheme: '',
    specialRequest: '',
    imageCount: null,
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const isCustom = form.option === 'custom';

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';
    if (!form.email.trim()) {
      e.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Please enter a valid email address.';
    }
    if (!form.country.trim()) e.country = 'Country is required.';
    if (isCustom) {
      if (!form.message.trim()) e.message = 'Message / letter is required.';
      if (!form.imageCount) e.imageCount = 'Please select how many images you will send.';
    } else {
      if (!form.noCustomizationRecipientName.trim()) {
        e.noCustomizationRecipientName = 'Recipient name is required.';
      }
    }
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const lines = [
      `New Order - ${templateName || 'Template'}`,
      `Name: ${form.fullName}`,
      `Email: ${form.email}`,
      `Country: ${form.country}`,
    ];

    if (displayedPrice) {
      lines.push(`Price Shown: ${displayedPrice}`);
    }

    if (isCustom) {
      lines.push(
        'Option: With Customization',
        `Message: ${form.message}`,
        `Color Theme: ${form.colorTheme.trim() || 'Not specified'}`,
        `Special Request: ${form.specialRequest.trim() || 'None'}`,
        `Images to send: ${form.imageCount}`
      );
    } else {
      lines.push(
        'Option: No Customization',
        `Recipient: ${form.noCustomizationRecipientName}`
      );
    }

    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
    window.open(url, '_blank');
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-[#12121A]/80 backdrop-blur-2xl p-10 md:p-12 flex flex-col items-center justify-center text-center gap-5 min-h-[400px] shadow-[0_18px_60px_rgba(0,0,0,0.32),0_0_50px_rgba(236,72,153,0.08)]">
        <div className="w-16 h-16 rounded-full bg-green-500/15 border border-green-500/30 flex items-center justify-center shadow-[0_10px_30px_rgba(34,197,94,0.18)]">
          <svg className="w-8 h-8 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-[11px] font-medium uppercase tracking-[0.26em] text-pink-300">Order Placed</p>
        <h3 className="text-3xl font-bold tracking-[-0.03em] leading-tight">Redirecting you to WhatsApp to confirm your order...</h3>
        <p className="text-sm leading-6 text-white/45 max-w-xs">A new tab should have opened. Complete the conversation there to finalise your order.</p>
        <button
          onClick={() => { setSubmitted(false); setForm({ fullName:'',email:'',country:'',option:'none',noCustomizationRecipientName:'',message:'',colorTheme:'',specialRequest:'',imageCount:null }); setErrors({}); }}
          className="mt-2 text-xs text-white/30 underline underline-offset-4 transition-all duration-200 hover:text-white/60 active:scale-95 cursor-pointer"
        >
          Place another order
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-[28px] border border-white/10 bg-[#12121A]/80 backdrop-blur-2xl p-8 md:p-9 shadow-[0_18px_60px_rgba(0,0,0,0.32),0_0_60px_rgba(236,72,153,0.1)]">
      {/* Heading */}
      <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-pink-300 mb-2">Place Your Order</p>
      <h2 className="text-3xl md:text-[2rem] font-bold tracking-[-0.03em] leading-tight mb-2">How would you like your website?</h2>
      <p className="text-sm leading-6 text-white/42 mb-10">
        Choose an option for <span className="text-white/70">{templateName || 'this template'}</span>
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-8">

        {/* ── Contact Info ── */}
        <div className="space-y-6">
          <div>
            <label className={labelClass}>Full Name</label>
            <input type="text" value={form.fullName} onChange={set('fullName')}
              placeholder="John Doe" className={inputClass} />
            {errors.fullName && <p className={errorClass}>{errors.fullName}</p>}
          </div>

          <div>
            <label className={labelClass}>Email Address</label>
            <input type="email" value={form.email} onChange={set('email')}
              placeholder="john@example.com" className={inputClass} />
            {errors.email && <p className={errorClass}>{errors.email}</p>}
          </div>

          <div>
            <label className={labelClass}>Country</label>
            <input type="text" value={form.country} onChange={set('country')}
              placeholder="United States" className={inputClass} />
            {errors.country && <p className={errorClass}>{errors.country}</p>}
          </div>

          {!isCustom && (
            <div>
              <label className={labelClass}>Recipient Name</label>
              <input
                type="text"
                value={form.noCustomizationRecipientName}
                onChange={set('noCustomizationRecipientName')}
                placeholder="Who is this website for?"
                className={inputClass}
              />
              {errors.noCustomizationRecipientName && (
                <p className={errorClass}>{errors.noCustomizationRecipientName}</p>
              )}
            </div>
          )}
        </div>

        {/* ── Customization Choice Cards ── */}
        <div className="pt-1">
          <label className={labelClass}>Customization Option</label>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                value: 'none',
                title: 'No Customization',
                sub: 'Get the exact same website as shown in the preview — same design, layout & content.',
              },
              {
                value: 'custom',
                title: 'With Customization',
                sub: 'Personalize it with your own names, message, colors & more.',
              },
            ].map(({ value, title, sub }) => {
              const active = form.option === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, option: value }))}
                  className={`group relative overflow-hidden text-left rounded-[1.35rem] border p-5 md:p-6 transition-all duration-300 active:scale-[0.98] ${
                    active
                      ? 'border-pink-400/55 bg-[linear-gradient(180deg,rgba(236,72,153,0.18),rgba(124,58,237,0.12))] shadow-[0_18px_50px_rgba(0,0,0,0.26),0_0_38px_rgba(236,72,153,0.2)]'
                      : 'border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] shadow-[0_14px_36px_rgba(0,0,0,0.18)] hover:border-white/18 hover:bg-[linear-gradient(180deg,rgba(255,255,255,0.08),rgba(255,255,255,0.03))]'
                  }`}
                >
                  <div className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
                    active
                      ? 'bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.16),transparent_34%)] opacity-100'
                      : 'bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.1),transparent_32%)] opacity-70 group-hover:opacity-100'
                  }`} />
                  <div className={`pointer-events-none absolute inset-x-5 top-0 h-px transition-all duration-300 ${
                    active ? 'bg-gradient-to-r from-transparent via-pink-300/70 to-transparent' : 'bg-gradient-to-r from-transparent via-white/20 to-transparent'
                  }`} />
                  {active && (
                    <span className="absolute top-4 right-4 h-6 min-w-6 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center px-1.5 shadow-[0_0_20px_rgba(236,72,153,0.42)]">
                      <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                  <div className="relative">
                    <p className={`text-[11px] font-medium uppercase tracking-[0.24em] mb-3 ${active ? 'text-pink-200/90' : 'text-white/35'}`}>
                      {value === 'none' ? 'Ready To Launch' : 'Tailored For You'}
                    </p>
                    <p className={`text-base font-semibold tracking-[-0.02em] mb-2 ${active ? 'text-white' : 'text-white/78'}`}>{title}</p>
                    <p className={`text-sm leading-6 ${active ? 'text-white/72' : 'text-white/42'}`}>{sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Customization Fields (animated) ── */}
        <div
          className="overflow-hidden transition-all duration-500 ease-in-out"
          style={{ maxHeight: isCustom ? '800px' : '0px', opacity: isCustom ? 1 : 0 }}
        >
          <div className="space-y-6 pt-3">
            <div className="h-px bg-gradient-to-r from-white/0 via-white/12 to-white/0" />

            <div className="rounded-2xl border border-pink-400/15 bg-gradient-to-r from-pink-500/10 to-purple-500/10 px-4 py-3 text-sm leading-6 text-white/62 shadow-[0_10px_30px_rgba(0,0,0,0.16)]">
              Final price will be confirmed on WhatsApp based on your customization requests.
            </div>

            <div>
              <label className={labelClass}>Message / Letter in Your Wording</label>
              <textarea rows={4} value={form.message} onChange={set('message')}
                placeholder="Write the message or letter you'd like on the website..."
                className={`${inputClass} resize-none`} />
              {errors.message && <p className={errorClass}>{errors.message}</p>}
            </div>

            <div>
              <label className={labelClass}>Color Theme Preference <span className="normal-case text-white/25">(optional)</span></label>
              <input type="text" value={form.colorTheme} onChange={set('colorTheme')}
                placeholder="e.g. Soft pink & gold, Dark blue..." className={inputClass} />
            </div>

            <div>
              <label className={labelClass}>Special Request <span className="normal-case text-white/25">(optional)</span></label>
              <textarea rows={3} value={form.specialRequest} onChange={set('specialRequest')}
                placeholder="Anything else you'd like us to know..."
                className={`${inputClass} resize-none`} />
            </div>

            {/* Image Count Selector */}
            <div>
              <label className={labelClass}>How many images will you send?</label>
              <div className="flex gap-2.5 flex-wrap">
                {[1,2,3,4,5,6,7,8].map((n) => {
                  const active = form.imageCount === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, imageCount: n }))}
                      className={`w-11 h-11 rounded-xl text-sm font-semibold border transition-all duration-300 active:scale-95 cursor-pointer ${
                        active
                          ? 'bg-gradient-to-br from-pink-500 to-purple-600 border-transparent text-white shadow-[0_12px_30px_rgba(236,72,153,0.24)]'
                          : 'bg-black/30 border-white/10 text-white/50 shadow-[0_8px_24px_rgba(0,0,0,0.16)] hover:border-white/25 hover:text-white/80'
                      }`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
              {errors.imageCount && <p className={errorClass}>{errors.imageCount}</p>}
            </div>
          </div>
        </div>

        {/* ── Submit ── */}
        <button
          type="submit"
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-fuchsia-500 to-purple-600 px-4 py-4.5 text-base font-semibold text-white shadow-[0_20px_45px_rgba(236,72,153,0.28),0_0_40px_rgba(236,72,153,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_24px_55px_rgba(236,72,153,0.35),0_0_55px_rgba(236,72,153,0.3)] active:scale-95 cursor-pointer"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          Order Now on WhatsApp
        </button>

      </form>
    </div>
  );
}
