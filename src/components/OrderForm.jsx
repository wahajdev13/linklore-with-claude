import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, FileText, MessageCircle } from 'lucide-react';
import { saveOrder, warmOrderWriter } from '../lib/ordersStore';
import useScrollLock from '../hooks/useScrollLock';
import useFocusTrap from '../hooks/useFocusTrap';
import { CURRENCY_OPTIONS } from '../utils/currency';

const WHATSAPP_NUMBER = '923012895948'; // e.g. '923001234567'

// The country list is the five markets the currency picker already knows, plus
// an escape hatch that reveals a text field — a customer outside those five must
// still be able to order. The select deliberately starts *unselected* rather
// than prefilled from the currency context: that context defaults to USA for
// anyone who dismissed the first-visit prompt, so prefilling would write "USA"
// into the orders collection as though the customer had said it.
const OTHER_COUNTRY = 'Other';
const COUNTRY_NAMES = [
  ...CURRENCY_OPTIONS.map((option) => option.countryName),
  OTHER_COUNTRY,
];

// Only `border-color` and `background-color` differ between rest and focus, so
// only those two are transitioned. `focus:ring-4` compiles to a `box-shadow`,
// and a blanket `transition: all` was animating it on every focus of every field
// — the one thing the performance contract forbids outright. The ring now
// appears instantly, which is what the global `:focus-visible` outline does.
// `text-base` (16px) below `sm`, not the 15px the rest of the form uses: iOS
// Safari zooms the whole page when a focused field computes under 16px, and it
// does not zoom back out. Eight fields at 15px meant every tap on the page that
// closes the sale jolted the layout. Desktop keeps 15px, where no such rule
// exists. Do not collapse this back to a single size.
const inputClass =
  'w-full rounded-xl border border-white/[0.08] bg-black/35 px-4 py-3.5 text-base text-white transition-[border-color,background-color] duration-300 placeholder:text-white/50 focus:border-pink-400/50 focus:bg-black/50 focus:outline-none focus:ring-4 focus:ring-pink-500/10 sm:text-[0.9375rem]';
const selectClass = `${inputClass} cursor-pointer appearance-none pr-11`;
const labelClass = 'type-micro mb-3 block text-white/60';
const errorClass = 'mt-2 text-xs text-red-400';

/* Both states are marked at field level, which is the pairing Baymard measures
   as safest. Marking only the optional ones — what this form did — leads 32% of
   users into a validation error from skipping a required field they had no way
   to identify. The asterisk is aria-hidden because `aria-required` on the field
   already carries it to assistive tech, and pink-400 rather than the accent
   fill: 11px accent ink measures 4.25:1 on the void. */
function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-1 text-pink-400/70">
      *
    </span>
  );
}

function OptionalMark() {
  return (
    <span className="normal-case tracking-normal text-white/50">(optional)</span>
  );
}

/* A titled passage rather than one unbroken list of eight fields. Grouping only
   — no step state, no routing, nothing gated behind a "next" button. */
function Passage({ step, title, id, children }) {
  return (
    <section aria-labelledby={id}>
      <div className="flex items-baseline gap-3.5">
        <span aria-hidden="true" className="type-micro text-white/50">
          {step}
        </span>
        <h3 id={id} className="type-editorial text-[1.375rem] leading-none text-white/90">
          {title}
        </h3>
      </div>
      <div className="mt-7">{children}</div>
    </section>
  );
}

export default function OrderForm({ templateName, displayedPrice }) {
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    country: '',
    countryOther: '',
    option: 'none', // 'none' | 'custom'
    noCustomizationRecipientName: '',
    message: '',
    colorTheme: '',
    specialRequest: '',
    imageCount: null,
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [sentUrl, setSentUrl] = useState('');

  const set = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const isCustom = form.option === 'custom';
  const isOtherCountry = form.country === OTHER_COUNTRY;

  // One country string for the record, the message and the review — so the
  // "Other" text field can never disagree with what the customer confirmed.
  const resolvedCountry = isOtherCountry
    ? form.countryOther.trim()
    : form.country;

  // While the review dialog is open, close on Escape and stop the page behind
  // it from scrolling.
  useEffect(() => {
    if (!showConfirm) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowConfirm(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showConfirm]);

  // `body { overflow: hidden }` alone did nothing here: the page scrolled 600px
  // behind the open review dialog. See the hook for why.
  useScrollLock(showConfirm);

  // Parks Tab inside the dialog while it is open and returns focus to the
  // "Review your order" button when it closes. Without this, keyboard users
  // tab straight through the 80%-opaque scrim onto the invisible page behind
  // it — Escape + scroll-lock only dealt with the visual layer.
  const confirmDialogRef = useRef(null);
  useFocusTrap(showConfirm, confirmDialogRef);

  const validate = () => {
    const e = {};
    if (!form.fullName.trim()) e.fullName = 'Full name is required.';

    // Phone is how we reach you on WhatsApp, so it is the required contact.
    const digits = form.phone.replace(/[^\d]/g, '');
    if (!form.phone.trim()) {
      e.phone = 'WhatsApp number is required.';
    } else if (digits.length < 7) {
      e.phone = 'Please enter a valid phone number with country code.';
    }

    // Email is optional, but validate the format if they chose to give one.
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Please enter a valid email address.';
    }

    if (!form.country.trim()) {
      e.country = 'Please choose your country.';
    } else if (isOtherCountry && !form.countryOther.trim()) {
      e.countryOther = 'Please type your country.';
    }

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

  const buildWhatsappUrl = () => {
    const lines = [
      `New Order - ${templateName || 'Template'}`,
      `Name: ${form.fullName}`,
      `Phone: ${form.phone}`,
      `Email: ${form.email.trim() || 'Not provided'}`,
      `Country: ${resolvedCountry}`,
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

    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  // Step 1 — validate, then ask the customer to review before anything is sent.
  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      // Bring the first problem into view instead of leaving them to hunt.
      const firstField = Object.keys(errs)[0];
      document
        .querySelector(`[data-field="${firstField}"]`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    // Start fetching the Firestore SDK now, while they read the review dialog,
    // so the confirm click has nothing to wait for.
    warmOrderWriter();
    setShowConfirm(true);
  };

  // Step 2 — they confirmed. This runs inside a click gesture, so window.open
  // is not treated as an unwanted popup.
  const confirmOrder = () => {
    const url = buildWhatsappUrl();

    // WhatsApp stays the primary channel, so it opens first and unconditionally.
    // This must stay the first statement and stay synchronous — the SDK behind
    // saveOrder is dynamically imported, and awaiting it before this line would
    // put window.open outside the click gesture and get the tab blocked.
    window.open(url, '_blank');
    setSentUrl(url);
    setShowConfirm(false);
    setSubmitted(true);

    // Then keep a written record, so an order is never lost if the customer
    // closes the WhatsApp tab. A failure here must not affect the customer.
    // `status` and `createdAt` are added by saveOrder.
    saveOrder({
      templateName: templateName || '',
      displayedPrice: displayedPrice || '',
      fullName: form.fullName,
      phone: form.phone,
      email: form.email,
      country: resolvedCountry,
      option: form.option,
      recipientName: isCustom ? '' : form.noCustomizationRecipientName,
      message: isCustom ? form.message : '',
      colorTheme: isCustom ? form.colorTheme : '',
      specialRequest: isCustom ? form.specialRequest : '',
      imageCount: isCustom ? form.imageCount : null,
    }).catch((err) => console.error('Could not save order record:', err));
  };

  const resetForm = () => {
    setSubmitted(false);
    setSentUrl('');
    setForm({
      fullName: '', phone: '', email: '', country: '', countryOther: '',
      option: 'none', noCustomizationRecipientName: '', message: '',
      colorTheme: '', specialRequest: '', imageCount: null,
    });
    setErrors({});
  };

  if (submitted) {
    return (
      <div className="surface-lift flex min-h-[420px] flex-col items-center justify-center gap-5 rounded-[28px] p-10 text-center md:p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
          <Check className="h-8 w-8 text-emerald-400" strokeWidth={2.5} />
        </div>

        <p className="type-micro text-white/50">Order received</p>
        <h3 className="type-editorial text-3xl leading-tight text-white">
          One last step on WhatsApp
        </h3>
        <p className="max-w-sm text-[0.875rem] leading-7 text-white/60">
          A WhatsApp tab should have opened with your order details ready to send.
          <span className="text-white/70"> Hit send there to confirm</span> — we
          usually reply within a few hours.
        </p>

        {/* Fallback: the tab may have been blocked, or WhatsApp may not be
            installed on this device. Never leave the customer stranded. */}
        <a
          href={sentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="sheen mt-1 flex items-center justify-center gap-2 rounded-2xl bg-accent px-7 py-4 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          Didn&rsquo;t open? Tap to open WhatsApp
        </a>

        <button
          type="button"
          onClick={resetForm}
          className="mt-1 text-xs text-white/50 underline underline-offset-4 transition-colors duration-200 hover:text-white/60"
        >
          Place another order
        </button>
      </div>
    );
  }

  return (
    <div className="surface-lift rounded-[28px] p-7 md:p-9">
      {/* Muted from `text-pink-300`. Every eyebrow on the page is now the same
          quiet grey — the numerals on the passages below, the dialog's, this one —
          so the accent is spent in exactly one place per screen: the filled
          action. The price below stays pink-200 because it is data, not
          decoration. */}
      <p className="type-micro mb-4 text-white/50">Place your order</p>
      <h2 className="type-editorial text-3xl leading-tight text-white">
        How would you like it built?
      </h2>
      <p className="mt-4 text-[0.875rem] leading-7 text-white/60">
        Ordering{' '}
        <span className="text-white/75">{templateName || 'this template'}</span>
        {displayedPrice ? (
          <>
            {' '}
            · <span className="text-pink-200">{displayedPrice}</span>
          </>
        ) : null}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-9 space-y-9">
        <Passage step="01" title="About you" id="order-about">
          <div className="space-y-6">
            <div data-field="fullName">
              <label className={labelClass} htmlFor="order-name">
                Full name
                <RequiredMark />
              </label>
              <input
                id="order-name"
                type="text"
                autoComplete="name"
                value={form.fullName}
                onChange={set('fullName')}
                placeholder="John Doe"
                aria-required="true"
                aria-invalid={errors.fullName ? true : undefined}
                aria-describedby={errors.fullName ? 'order-name-error' : undefined}
                className={inputClass}
              />
              {errors.fullName && (
                <p id="order-name-error" className={errorClass}>
                  {errors.fullName}
                </p>
              )}
            </div>

            <div data-field="phone">
              <label className={labelClass} htmlFor="order-phone">
                WhatsApp number
                <RequiredMark />
              </label>
              <input
                id="order-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={set('phone')}
                placeholder="+92 301 2895948"
                aria-required="true"
                aria-invalid={errors.phone ? true : undefined}
                aria-describedby="order-phone-note"
                className={inputClass}
              />
              {errors.phone ? (
                <p id="order-phone-note" className={errorClass}>
                  {errors.phone}
                </p>
              ) : (
                <p id="order-phone-note" className="mt-2 text-xs text-white/50">
                  Include your country code — this is how we reach you.
                </p>
              )}
            </div>

            <div data-field="email">
              <label className={labelClass} htmlFor="order-email">
                Email <OptionalMark />
              </label>
              <input
                id="order-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={set('email')}
                placeholder="john@example.com"
                aria-invalid={errors.email ? true : undefined}
                aria-describedby={errors.email ? 'order-email-error' : undefined}
                className={inputClass}
              />
              {errors.email && (
                <p id="order-email-error" className={errorClass}>
                  {errors.email}
                </p>
              )}
            </div>

            <div data-field="country">
              <label className={labelClass} htmlFor="order-country">
                Country
                <RequiredMark />
              </label>
              {/* `appearance-none` plus an absolutely positioned chevron, because
                  the native arrow is drawn in the OS accent and cannot be
                  restyled. Each <option> carries its own dark fill: the popup is
                  rendered by the OS, and without it the list opens white on
                  several platforms. */}
              <div className="relative">
                <select
                  id="order-country"
                  autoComplete="country-name"
                  value={form.country}
                  onChange={set('country')}
                  aria-required="true"
                  aria-invalid={errors.country ? true : undefined}
                  aria-describedby={errors.country ? 'order-country-error' : undefined}
                  className={`${selectClass} ${form.country ? '' : 'text-white/50'}`}
                >
                  <option value="" disabled className="bg-[#0b0b12] text-white/60">
                    Select your country
                  </option>
                  {COUNTRY_NAMES.map((name) => (
                    <option key={name} value={name} className="bg-[#0b0b12] text-white">
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50"
                />
              </div>
              {errors.country && (
                <p id="order-country-error" className={errorClass}>
                  {errors.country}
                </p>
              )}
            </div>

            {/* The escape hatch. Rendered only when it is the answer, so the
                five-market list stays a two-tap choice for everyone else. */}
            {isOtherCountry && (
              <div data-field="countryOther">
                <label className={labelClass} htmlFor="order-country-other">
                  Which country?
                  <RequiredMark />
                </label>
                <input
                  id="order-country-other"
                  type="text"
                  autoComplete="country-name"
                  value={form.countryOther}
                  onChange={set('countryOther')}
                  placeholder="Type your country"
                  aria-required="true"
                  aria-invalid={errors.countryOther ? true : undefined}
                  aria-describedby={
                    errors.countryOther ? 'order-country-other-error' : undefined
                  }
                  className={inputClass}
                />
                {errors.countryOther && (
                  <p id="order-country-other-error" className={errorClass}>
                    {errors.countryOther}
                  </p>
                )}
              </div>
            )}
          </div>
        </Passage>

        <div className="hairline" />

        <Passage step="02" title="How it&rsquo;s built" id="order-build">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                value: 'none',
                kicker: 'Ready to launch',
                title: 'No customization',
                sub: 'Exactly the website shown in the preview — same design, layout and content.',
              },
              {
                value: 'custom',
                kicker: 'Tailored for you',
                title: 'With customization',
                sub: 'Your names, your message, your colours and your photos.',
              },
            ].map(({ value, kicker, title, sub }) => {
              const active = form.option === value;

              return (
                /* Narrowed from `all`. Enumerated across both branches:
                   border-color, background-color and `scale` — the last spelled
                   out rather than folded into `transform`, because Tailwind v4's
                   `scale-*` writes the standalone `scale` property. The active
                   branch's `box-shadow` is deliberately absent from the list, and
                   now from the element: a `0 20px 50px -20px` pink bloom under a
                   card whose only job is to say "chosen" is the loudest thing on
                   a page that is meant to read as quiet. A flat tint plus a
                   brighter edge says the same in one shade. It also means both
                   branches carry a real `background-color`, so that entry in the
                   transition list finally has something to interpolate — the
                   gradient it replaced was `background-image`, a discrete
                   property that never transitioned under `all` either. */
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setForm((f) => ({ ...f, option: value }))}
                  className={`group relative overflow-hidden rounded-[20px] border p-5 text-left transition-[border-color,background-color,scale] duration-300 active:scale-[0.98] ${
                    active
                      ? 'border-pink-400/45 bg-pink-500/[0.10]'
                      : 'border-white/[0.08] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]'
                  }`}
                >
                  {active && (
                    <span className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full bg-accent">
                      <Check className="h-3 w-3 text-white" strokeWidth={3} />
                    </span>
                  )}

                  <p
                    className={`type-micro mb-3 ${
                      active ? 'text-pink-200/90' : 'text-white/50'
                    }`}
                  >
                    {kicker}
                  </p>
                  <p
                    className={`text-[0.9375rem] font-semibold ${
                      active ? 'text-white' : 'text-white/75'
                    }`}
                  >
                    {title}
                  </p>
                  <p
                    className={`mt-2 text-[0.8125rem] leading-6 ${
                      active ? 'text-white/70' : 'text-white/60'
                    }`}
                  >
                    {sub}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Moved down out of "About you", which is about the buyer. This is the
              one field whose relevance depends on the choice directly above it —
              with customization on, the recipient's name is asked inside the
              panel instead, so it is only rendered on the branch that needs it. */}
          {!isCustom && (
            <div className="mt-6" data-field="noCustomizationRecipientName">
              <label className={labelClass} htmlFor="order-recipient">
                Recipient name
                <RequiredMark />
              </label>
              <input
                id="order-recipient"
                type="text"
                value={form.noCustomizationRecipientName}
                onChange={set('noCustomizationRecipientName')}
                placeholder="Who is this website for?"
                aria-required="true"
                aria-invalid={errors.noCustomizationRecipientName ? true : undefined}
                aria-describedby={
                  errors.noCustomizationRecipientName ? 'order-recipient-error' : undefined
                }
                className={inputClass}
              />
              {errors.noCustomizationRecipientName && (
                <p id="order-recipient-error" className={errorClass}>
                  {errors.noCustomizationRecipientName}
                </p>
              )}
            </div>
          )}

          {/* ── Customization fields ── */}
          {/* `grid-template-rows` 0fr → 1fr, the same auto-height idiom the FAQ
              accordion uses: it animates to the fields' intrinsic height without
              measuring it in JS. The predecessor transitioned `max-height` to a
              hardcoded `900px`, and that is a cap this content can walk toward:
              measured 700px open at 390px wide and 724px at 320px, rising to
              748px and 788px once `message` and `imageCount` both show their
              validation message — 112px of headroom, on a height that content
              rather than layout decides. Whatever passed 900px would have been
              clipped by `overflow-hidden` with no way to scroll to it, so a
              customer could have been left with an unreachable required field on
              the page that closes the sale. Still a layout transition, named
              explicitly rather than hidden inside `all`, and permitted for the
              same reason as the FAQ's: click-driven, one panel, 500ms — not
              welded to scroll. */}
          <div
            className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{ gridTemplateRows: isCustom ? '1fr' : '0fr', opacity: isCustom ? 1 : 0 }}
          >
            {/* The top gap is a margin on the first child, not padding on this
                element. Padding is not clipped by `overflow-hidden`, so a `pt-2`
                here survived the collapse and left an 8px sliver open under the
                option cards at `0fr` (measured). A margin sits inside the box the
                zero-height row clips. It carries the whole gap now: the panel sits
                inside the passage with no `space-y` above it, so collapsed really
                does measure 0. */}
            <div className="space-y-6 overflow-hidden">
              <div className="hairline mt-6" />

              {/* Flat, like every other note on the page. The gradient tint this
                  replaced put a second pink surface directly under the one the
                  chosen option card already shows. */}
              <p className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5 text-[0.8125rem] leading-6 text-white/60">
                Final price is confirmed on WhatsApp once we&rsquo;ve read your
                customization.
              </p>

              <div data-field="message">
                <label className={labelClass} htmlFor="order-message">
                  Message / letter in your words
                  <RequiredMark />
                </label>
                <textarea
                  id="order-message"
                  rows={4}
                  value={form.message}
                  onChange={set('message')}
                  placeholder="Write the message or letter you'd like on the website..."
                  aria-required="true"
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={errors.message ? 'order-message-error' : undefined}
                  className={`${inputClass} resize-none`}
                />
                {errors.message && (
                  <p id="order-message-error" className={errorClass}>
                    {errors.message}
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass} htmlFor="order-theme">
                  Colour theme <OptionalMark />
                </label>
                <input
                  id="order-theme"
                  type="text"
                  value={form.colorTheme}
                  onChange={set('colorTheme')}
                  placeholder="e.g. soft pink & gold, deep blue..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="order-request">
                  Special request <OptionalMark />
                </label>
                <textarea
                  id="order-request"
                  rows={3}
                  value={form.specialRequest}
                  onChange={set('specialRequest')}
                  placeholder="Anything else you'd like us to know..."
                  className={`${inputClass} resize-none`}
                />
              </div>

              <div data-field="imageCount">
                <p className={labelClass}>
                  How many images will you send?
                  <RequiredMark />
                </p>
                <div className="flex flex-wrap gap-2.5">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
                    const active = form.imageCount === n;

                    return (
                      /* Narrowed from `all`. Enumerated across both branches:
                         color, border-color, background-color and `scale` — the
                         last spelled out because Tailwind v4's `scale-*` writes
                         the standalone `scale` property, not `transform`. The row
                         itself is untouched by the redesign; only the chosen
                         square changed, from a pink→purple gradient under a
                         `0 12px 30px -10px` bloom to the one flat accent fill.
                         Eight squares each casting their own coloured shadow was
                         the loudest row on the page. Both branches now resolve a
                         real `background-color`, so that entry in the list has
                         something to interpolate; the gradient was
                         `background-image`, which never transitioned anyway. */
                      <button
                        key={n}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setForm((f) => ({ ...f, imageCount: n }))}
                        className={`h-11 w-11 rounded-xl border text-sm font-semibold transition-[color,background-color,border-color,scale] duration-300 active:scale-95 ${
                          active
                            ? 'border-transparent bg-accent text-white'
                            : 'border-white/[0.08] bg-black/30 text-white/60 hover:border-white/25 hover:text-white/80'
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
        </Passage>

        {/* The one filled action in the card, and now the only accent fill in the
            column: flat `--color-accent` instead of the pink → fuchsia → purple
            gradient, and an inset top hairline instead of a 60px pink bloom. The
            colour is not decoration — white on it measures 4.54:1, against 3.53:1
            on the pink-500 the gradient started from, which is under AA for the
            label of the button that closes the sale. `transition-transform` stays
            and is correct: Tailwind v4 expands it to `transform, translate, scale,
            rotate`, and the motion here comes from `-translate-y-0.5` and
            `scale-95`, neither of which writes `transform`. */}
        <button
          type="submit"
          className="sheen flex w-full items-center justify-center gap-2.5 rounded-2xl bg-accent px-6 py-4.5 text-base font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
        >
          <FileText className="h-4 w-4 shrink-0" />
          Review your order
        </button>
      </form>

      {/* ── Review dialog ── */}
      {/* Portalled to <body>: the template page section around this form creates
          its own stacking context, which would trap the dialog beneath the
          fixed navigation. */}
      {showConfirm &&
        createPortal(
          <div className="fixed inset-0 z-[85] flex items-end justify-center p-0 sm:items-center sm:p-6">
          {/* No `backdrop-filter`: full-viewport, over a canvas that repaints
              every frame (so the blur is never cached), under 85% opaque paint. */}
          <div
            className="takeover-fade absolute inset-0 bg-[#04040a]/85"
            onClick={() => setShowConfirm(false)}
          />

          <div
            ref={confirmDialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Review your order"
            className="takeover-rise glass relative max-h-[90vh] w-full overflow-y-auto rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]"
          >
            {/* No `backdrop-filter` on either sticky bar. Both are `bg-[#0b0b12]/95`
                — 95% opaque, so a blur behind them was resolving 5% of the
                surface — and both are sticky over a scrolling dialog, which is
                the worst case for it: the backdrop changes every frame of every
                scroll, so nothing can be cached and the blur is recomputed the
                whole way down. */}
            <div className="sticky top-0 border-b border-white/[0.07] bg-[#0b0b12]/95 px-7 pb-5 pt-7">
              <p className="type-micro text-white/50">Almost there</p>
              <h3 className="type-editorial mt-3 text-2xl text-white">
                Does this look right?
              </h3>
              <p className="mt-2 text-[0.8125rem] leading-6 text-white/60">
                Check your details before we open WhatsApp.
              </p>
            </div>

            <div className="space-y-5 px-7 py-6">
              <Row label="Template" value={templateName || 'Template'} />
              {displayedPrice && <Row label="Price" value={displayedPrice} highlight />}
              <div className="hairline" />
              <Row label="Name" value={form.fullName} />
              <Row label="WhatsApp" value={form.phone} />
              <Row label="Email" value={form.email.trim() || 'Not provided'} />
              {/* `resolvedCountry`, not `form.country`. With "Other" chosen, the
                  select's own value *is* the string "Other" — reviewing that would
                  show the customer the word they picked from a menu instead of the
                  country they typed, on the one screen whose entire job is to let
                  them check what is about to be sent. The WhatsApp message and the
                  Firestore write already resolve it. */}
              <Row label="Country" value={resolvedCountry} />
              <div className="hairline" />
              <Row
                label="Option"
                value={isCustom ? 'With Customization' : 'No Customization'}
              />

              {isCustom ? (
                <>
                  <Row label="Message / Letter" value={form.message} />
                  <Row
                    label="Colour theme"
                    value={form.colorTheme.trim() || 'Not specified'}
                  />
                  <Row
                    label="Special request"
                    value={form.specialRequest.trim() || 'None'}
                  />
                  <Row label="Images you'll send" value={form.imageCount} />
                </>
              ) : (
                <Row label="Recipient" value={form.noCustomizationRecipientName} />
              )}

              {isCustom && (
                <p className="rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3 text-xs leading-6 text-white/60">
                  Final price is confirmed on WhatsApp once we review your
                  customization.
                </p>
              )}
            </div>

            <div className="sticky bottom-0 flex flex-col-reverse gap-3 border-t border-white/[0.07] bg-[#0b0b12]/95 px-7 py-5 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowConfirm(false)}
                className="flex-1 rounded-xl border border-white/[0.08] bg-white/[0.04] px-4 py-3.5 text-sm font-medium text-white/70 transition-colors duration-200 hover:bg-white/[0.08] hover:text-white active:scale-95"
              >
                Go back & edit
              </button>
              <button
                type="button"
                onClick={confirmOrder}
                className="sheen flex flex-[1.4] items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3.5 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] transition-transform duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <MessageCircle className="h-4 w-4 shrink-0" />
                Confirm & send
              </button>
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}

function Row({ label, value, highlight }) {
  return (
    <div className="flex items-start justify-between gap-5">
      <p className="type-micro shrink-0 pt-1 text-white/50">{label}</p>
      <p
        className={`min-w-0 whitespace-pre-wrap break-words text-right text-[0.875rem] ${
          highlight ? 'font-semibold text-pink-200' : 'text-white/75'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
