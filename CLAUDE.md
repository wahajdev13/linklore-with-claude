# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm install
npm run dev       # Vite dev server
npm run build     # production build to dist/
npm run preview   # serve the built output
npm run lint      # eslint . (flat config, dist/ ignored)
```

There is no test runner, no TypeScript, and no CI config — verification is `npm run lint`, `npm run build`, and running the app.

`npm run lint` currently reports **4 pre-existing errors** in `src/hooks/useCurrencyPricing.js`, `src/pages/admin/AdminDashboard.jsx` and `src/pages/admin/Login.jsx` (`react-hooks/set-state-in-effect`, `react-hooks/purity`, one unused binding). They predate the storefront redesign. Everything else is clean — keep it that way.

### Environment

- `.env` (gitignored) may define `VITE_EXCHANGE_API_KEY` for exchangerate-api.com v6. Without it, non-USD conversion throws and `selectCurrencyByCountry` silently falls back to the USD context — prices still render, just never localized.
- Firebase config is hardcoded in `src/firebase.js` (project `linklore-v1`), not env-driven.

## Architecture

React 19 + Vite 8 SPA. No backend in this repo: Firestore *is* the backend, written directly from the browser. The admin routes are `React.lazy`-loaded so the storefront bundle doesn't carry them.

**Tailwind CSS v4** via `@tailwindcss/vite` — there is no `tailwind.config.js`. Tokens, the reveal system, kinetic type, atmosphere primitives and every keyframe live in `src/index.css`. Custom classes are declared inside `@layer components` on purpose, so a utility in the markup always wins over a design-system class.

### The performance contract

`src/index.css` opens with four rules. They are not stylistic — each one encodes a bug that shipped:

- **Never animate `filter: blur()`, `box-shadow`, `width`/`height` or `top`/`left`.** Animate `transform` and `opacity`. The atmosphere orbs used to carry `filter: blur(100–160px)` on boxes up to 820px wide *and* animate `scale`, which forces the Gaussian to be recomputed every frame. A radial gradient fading to transparent is already a soft glow — `Atmosphere` no longer takes a `blur` prop at all.
- **Never put `mix-blend-mode` on a moving element or a full-viewport overlay.** A blend mode makes independent compositing impossible. The film grain in `body::after` covered the viewport with `mix-blend-mode: overlay`, so the whole page had to be flattened and re-blended every frame.
- **`will-change` is a permanent compositor layer.** Only `.aura` has it, because it moves on every frame.
- **Custom-property writes are epsilon-guarded.** Setting `--p` on a `<section>` dirties style for every descendant that might reference it. `useScene` and `usePointerVars` skip changes under ~0.002, so an idle page does no style work. The properties are registered with `@property` so the engine can skip re-parsing.

**Native CSS scroll-timelines are deliberately not used.** `animation-timeline: scroll()` / `view()` map scroll *offset* to progress as a pure function with no time term, so they cannot express lag, easing-toward or velocity — they produce exactly the linear 1:1 response this codebase treats as the tell of a cheap build. They also animate custom properties on the main thread, so porting `--pps` to them would move the bookkeeping off-thread and leave the style application exactly where it is. Not Baseline until Firefox 157 either.

`.cta-glow` is a static shadow for primary actions. The `anim-halo` class it replaced animated `box-shadow` on an infinite loop.

### Two layout traps worth knowing

**`position: sticky` dies inside an `overflow: hidden` ancestor.** Sticky binds to its nearest ancestor with a *scrolling mechanism*; `hidden` creates one, that ancestor never scrolls, so the element silently behaves as `position: relative`. This had already killed the sticky FAQ title and the sticky product-page preview. Sections that need to contain bleeding elements *and* hold a sticky child use **`overflow-x: clip`** — `clip` does not create a scroll container.

**But don't "simplify" `overflow-x: clip` to `hidden`, and never add `overflow-y` to `html`/`body`.** If one axis is `clip` and the other is anything but `visible` or `clip`, the `clip` is coerced to `hidden` — which would turn `<html>` into a scroll container and break every pin on the site. `index.css` sets only `overflow-x`, leaving `overflow-y: visible`, which is why it works.

### The stage — one rAF loop for the whole site

`src/lib/stage.js` is the single `requestAnimationFrame` conductor. It owns pointer position, scroll velocity, viewport size, device tier and the blended "atmosphere", and every ambient effect subscribes to it. Do **not** add a component-level rAF loop or a second `pointermove`/`scroll` listener — subscribe to the stage instead.

**The frame loop performs no layout reads.** Zone geometry is cached in document space and refreshed only when something changes size (a shared `ResizeObserver`, window resize), so blending the atmosphere is arithmetic against `scroll.y`. This matters because a rAF callback is *not* always preceded by a clean layout: anything mutating the DOM between frames (a React render, an IntersectionObserver adding `.is-in`) leaves the tree dirty, and the next `getBoundingClientRect()` forces a full synchronous recalc. The one exception is a focus element, which can sit inside a sticky container and so genuinely moves — it is re-read at ~10Hz, and only while a focus zone is on screen.

Subscriber callbacks must only write. Anything needing a rect caches it outside the loop (see `useScene`, `useMagnetic`, `Tilt`).

Anything reading `stage.quality` / `stage.finePointer` *before* it subscribes must call `primeStage()` first, or it reads pre-detection defaults.

### Scenes and atmosphere

`src/components/fx/Scene.jsx` wraps a section and wires it into the stage via three hooks:

- `useZone` — publishes this section's atmosphere (`density`, `hue`, `speed`, `link`, `glow`, `sway`) to the particle field, weighted by how much of the viewport the section covers. Sections therefore cross-fade the air between them rather than snapping. Pass `focusRef` to make particles gather around a specific element.
- `useScene` — exposes scroll progress as CSS vars so the choreography lives in `calc()`, not React state: `--p` (0→1 entering/leaving), `--pc` (−1→1 around viewport centre), `--pp` (pinned progress for tall sticky sections, opt in with `pin`).
- `useRevealRoot` — one IntersectionObserver per section driving every `[data-reveal]` and `.rt` inside it, including nodes that arrive later from Firestore.

**The reveal trigger is `threshold: 0` plus a negative bottom `rootMargin`, never an `intersectionRatio` — and that is load-bearing.** Chromium computes the intersection rect from an element's *clipped* paint box, so the clip-path variants (`mask`, `curtain`, `iris`) report `intersectionRatio: 0` however far on screen they are. A ratio threshold deadlocks them: they hide themselves, so they never qualify to be shown.

`src/components/fx/` also holds `ParticleField` (three-plane canvas, cursor forces, scroll streaks, batched connection lines, sprite-based glow), `CursorAura` (declarative via `data-cursor` / `data-cursor-label`), `Atmosphere` (orbs/beams/dots/vignette), plus `RevealText`, `Magnetic`, `Tilt` and `Marquee`.

### Page composition

`src/pages/Home.jsx` is **marketplace-first**: the catalog is the second section, roughly 0.9 screens from the top. It used to be the fifth, behind ~5.5 screens of scrolling. Persuasion happens after the browsing, not instead of it.

`HeroScene` (`#home`, 135vh with a recede) → `TemplateUniverse` (`#templates`) → `FeaturedShowcase` (`#featured`, pinned) → `ProcessSequence` (`#how-it-works`, pinned horizontal) → `PersonalizationStudio` (`#studio`) → `StoryBreak` (the valley) → `VoicesWall` (`#testimonials`) → `StatsRibbon` (`#stats`) → `FaqScene` (`#faq`) → `ClosingScene` (contains `SiteFooter`).

Section spacing comes from `.band` / `.band--tall` / `.band--tight` and the container from `.shell` — don't reintroduce per-section `py-[clamp(...)]` and `mx-auto max-w-[1480px] px-6`.

Pinned sections are a tall `Scene` with `pin` plus an inner `sticky top-0 h-[100svh]`. `FeaturedShowcase` is 150–160vh, `ProcessSequence` 280vh (~60vh of travel per step) and `HeroScene` 135vh. Never put `overflow: hidden` on the Scene itself; it would break the sticky.

**Every pinned section must carry `.pin-scene` on the tall wrapper and `.pin-viewport` on the inner sticky box.** These are hooks with no styles of their own; the `prefers-reduced-motion` block uses them to set `height: auto` and `position: static`. This is not tidiness — omitting them is a page-destroying bug. A fixed `lg:h-[280vh]` stays in force under reduced motion while the choreography is off, so `ProcessSequence`'s stacked fallback (≈5900px of content at desktop width) overflowed a section locked to 2800px and painted straight over the studio, the story break and the testimonial wall. It shipped that way and was only caught from a user screenshot, because every automated check was running with animations enabled.

**Only `StatsRibbon` has an opaque background** (a `.slab--diag-up` plate). Every other section is fully transparent over the single `fixed inset-0 z-0` particle canvas — which is why any "next section slides over the previous" effect has to fade the outgoing section rather than making the incoming one opaque.

**A sticky child can only stick within its containing block.** `ProcessSequence` wraps its desktop track in `<div className="seq-pinned hidden h-full lg:block">`, and that `h-full` is load-bearing: without it the wrapper collapses to the height of its only in-flow child (the `100svh` sticky div), so the pin has no travel and the choreography never advances.

### Scroll-driven choreography — the process sequence

`ProcessSequence` is the reference implementation for scroll-linked motion. Copy it rather than inventing a second approach.

`useScene` publishes three values for pinned sections: `--pp` (raw pinned progress), **`--pps`** (the same, eased toward `--pp` at a fixed rate) and **`--vel`** (normalized scroll velocity). Bind transforms to **`--pps`, not `--pp`** — welding a transform to the raw value means every jitter in the wheel shows up in the output, which is what makes scroll animation feel like a dragged carousel. `--vel` gives each plane a small vertical lag proportional to its depth.

The section is **three planes travelling sideways at different rates**, because the theme is that the product persists while the explanation passes:

| Plane | Travel | Reads as |
|---|---|---|
| Copy panels | `-41%` | The explanation, passing |
| Artifact frames | `-25%` | The product, present throughout |
| Giant numerals | `-10%` | Depth, almost still |

**Those percentages are of the stage, not the viewport** — a centred `max-w-[1400px]` box matching `.shell`'s content width, which every plane is positioned inside. Anchoring in `vw` (the first version) looked right at 1440 and fell apart at 1920: every plane drifted outward with the viewport, leaving copy in the left third, the artifact crushed against the right edge and a third of a screen of nothing between. Percentages of a capped stage make the composition pixel-identical above 1400 and scale it proportionally below — verified as the same box positions at 1440 and 1920, offset only by the centring delta.

**Items are spaced by half their plane's travel.** That single rule is what keeps every plane in sync: item *i* sits at `i * travel/2`, the plane translates by `pps * -travel`, so at `pps = i/2` the net offset is zero for every plane at once. Change a `travel` and the spacing follows automatically — see `PLANES` and `itemStyle`.

The artifact plane travels least, so its frames sit 12.5% apart while being 27% wide. That **54% overlap is the cross-dissolve** — three separate elements reading as one object changing state.

Each step's `--focus` is a **trapezoid window** — fade in from `a`, hold `b`→`c`, out by `d` — emitted from JSX as a CSS expression:

```js
clamp(0, min((var(--pps) - a) * 1/(b-a), (d - var(--pps)) * 1/(d-c)), 1)
```

The reciprocals are baked in as literals because `calc()` cannot divide by a `var()`, and it's built from `min`/`clamp` so it needs no `abs()`. `--focus` is a registered `@property` with `inherits: true`, so children stagger off it by subtracting their own `--lag`.

**The plane numbers are solved, not tuned by eye.** Three constraints, all of which were violated by earlier attempts:

1. **Copy must never be clipped while fully opaque.** Giving copy the full rate made it cross the stage's left edge *during its own plateau* — "Make it theirs" rendered as "ke it theirs". Copy rests at `18.5%`, which buys room to travel left without being cut.
2. **Copy must never be lit on top of a visible artifact.** Copy travels further than the near-static artifact band, so it has to cross it; the opacity window `(--focus − 0.5) × 2.6` is what keeps it dark while it does. The stretches where no copy is lit are deliberate — the product is alone on screen for a beat.
3. **Adjacent artifacts must overlap enough to dissolve rather than cut.**

If you change any plane's `travel`, `anchor` or `width`, re-solve rather than eyeballing it. A short script over `pps ∈ [0,1]` checking "worst clip while opacity > 0.9" and "worst lit-copy over visible-artifact overlap" catches all three regressions in seconds — current values measure 0px and ~46px respectively, at both 1440 and 1920.

Reduced motion **swaps `.seq-pinned` for `.seq-stacked` at every width** rather than freezing the pin. There is no single value of `--pps` that reveals three mutually-exclusive steps, so the still version has to be a different layout. **That means `.seq-stacked` is a desktop layout too, not just a phone one** — it goes two-column from `md` up and lives inside `.shell`. As a bare `px-6` single column it left everything crushed against the left edge of a 1920px viewport, and its `w-full` artifacts rendered 1872px wide.

### The hero scale-away

The hero recedes like a card being set down, and the catalog rises into the space it leaves. `HeroScene`'s `Scene` is `lg:h-[135vh]` with `pin`, wrapping an inner `lg:sticky lg:top-0 lg:h-[100svh]`. Four things are load-bearing:

- **`transform-origin: 50% 0%`, not centre.** With a centred origin the top edge drops by `(1 − scale) × height / 2`, opening a gap *above* the receding hero that nothing arrives to cover. Anchoring at the top puts the whole gap at the bottom, where the catalog comes from.
- **The fade floors at 0.35 and must not go to 0.** The catalog never overlaps the hero during the pin: the sticky hero fills the viewport for the whole travel, and the catalog's top sits *exactly* at the viewport bottom when `--pps` reaches 1 (measured). So there is nothing to hide behind, and driving opacity to zero produced a genuinely empty frame — hero invisible, catalog not yet arrived. The floor keeps a receded card on screen until it scrolls away normally.
- **`border-radius` is not animated** — that's a full-viewport repaint per frame, and `transform: scale()` scales the radius anyway. The card edge is a separate hairline ring (`.hero-edge`) whose *opacity* ramps; a filled background would occlude the particles.
- **The dim is an overlay's opacity**, never `filter: brightness()`. It tops out at 0.45 so it doesn't compound with the opacity floor into black.

Desktop only: the mobile hero is taller than the viewport, so a fixed-height sticky box would clip it.

**The sticky goes on an inner div, never on the `Scene`.** `useScene`/`registerZone` cache the Scene's geometry in document space and `smoothScrollTo` measures the id target with `getBoundingClientRect().top + scrollY` — making the Scene itself sticky breaks both.

Sections that need to occlude the particle field use an opaque `.slab` with a diagonal `clip-path`. `ProcessSequence` and `VoicesWall` render the same data through two different layouts (pinned-horizontal / stacked, parallax columns / flat grid) rather than trying to make one layout do both.

### The catalog

`TemplateUniverse` shows up to `PREVIEW_LIMIT` (12) stories; beyond that a "See all N stories" button expands the grid in place. **That button is a placeholder for a dedicated `/templates` route** which is planned but not built — when it lands, swap the button for a `<Link>` and move filter state to `useSearchParams` (`?q=&occasion=&price=&sort=`).

Both the column count *and* the container max-width follow the result count. Capping only one leaves either four columns squeezed into a narrow strip or two 700px cards. The previous version cycled four hand-tuned card shapes (`col-span-7`/`5`) with vertical offsets and a negative-margin bleed, which only resolves cleanly at multiples of four — at 2, 3, 5, 6, 10 or 11 items it left holes that read as broken layout.

`src/components/TemplateCard.jsx` is shared by the catalog and the related-stories rail on `TemplatePage`. The whole card links to `/template/:id` via a stretched link (`after:inset-0` on the title anchor, so assistive tech sees one link named by the title); the takeover is an explicit secondary "Preview" button layered above it. Don't go back to making the image open the modal — that split the primary action three ways.

### Firestore data model

Two collections, accessed with the plain `firebase/firestore` SDK:

- **`templates`** — the catalog. Fields: `title`, `description`, `price` (a *string* like `"$19.99"`), `discount` (percent, e.g. `"20"`), `category`, `thumbnail`, `videoLink`, `liveDemoUrl`, `gradient` (Tailwind gradient fragment used as thumbnail fallback), `accent` (badge text). Read through `src/lib/templatesStore.js` — a module store with `useSyncExternalStore` so the five sections that need the catalog share **one** fetch. `TemplatePage` still reads its single doc directly.
- **`orders`** — appended by `OrderForm` on confirm, read by `AdminDashboard` with `orderBy('createdAt', 'desc')`. Includes `option: 'none' | 'custom'`, `status: 'New' | 'Contacted' | 'Delivered'`, `createdAt: serverTimestamp()`. Customization-only fields are written empty/null when `option === 'none'`.

Security rules are **not in this repo** — they live in the Firebase console. Failures are surfaced by checking `error.code === 'permission-denied'`; keep that pattern when adding Firestore calls.

### Pricing (read this before touching any price)

Prices are authored as USD strings in Firestore and flow through `src/utils/currency.js`:

1. `parseUsdAmount` regex-extracts the number out of whatever string the admin typed.
2. `getDiscountedUsdAmount` applies the `discount` percent.
3. `formatUsdPrice` (from `useCurrencyPricing()`) converts and formats for display.

Never render `template.price` directly or format currency by hand — always go through `formatUsdPrice` so the gallery, the preview takeover, the product page and the WhatsApp message agree. `TemplateUniverse`'s price filter compares raw **USD** values (`< 10`, `10–20`, `> 20`) while the labels are shown converted; the buckets are USD-anchored by design. It filters on the **discounted** amount via `getDiscountedUsdAmount`, not the raw `price` string — that bug meant a $22 story at 50% off displayed as $11 and still filtered into "Over $20".

`CurrencyPricingProvider` is session-scoped: sessionStorage keys `linklore_currency_context_v1` and `linklore_currency_prompt_seen_v1`, default USD. There is no IP geolocation — the user picks a country in a first-visit modal rendered by `Navbar`. The rate fetch has a 3s timeout and fails closed to USD.

### Order flow ends on WhatsApp

`src/components/OrderForm.jsx` is the conversion point. `WHATSAPP_NUMBER` is a hardcoded constant at the top. Flow: validate → review dialog → confirm. On confirm, `window.open` fires first (it must stay inside the click handler or the browser blocks it), then the Firestore `addDoc` runs fire-and-forget — a failed write must never affect the customer, and the success screen always offers a manual `wa.me` link in case the tab was blocked.

### Navigation and scrolling

Section jumps use `useGoToSection()` (scrolls when already on `/`, otherwise navigates with router state). Occasion links use `useGoToCategory()`. Two router-state shapes cross pages:

- `{ scrollTo: id }` → consumed by `Home`, which clears it with `navigate(replace)`.
- `{ scrollToCategory: category }` → consumed by `TemplateUniverse`, which **derives** the active filter from it rather than syncing state into an effect. A manual chip choice is scoped to the current `location.key`, so arriving from a new link always wins. Don't reintroduce a `setCategory` effect here.

`ScrollToTop` deliberately stands down when either state is present. `smoothScrollTo` (`src/utils/smoothScroll.js`) is a custom rAF animation that jumps instantly under `prefers-reduced-motion`. Two things there are deliberate:

- It **measures** `[data-nav]` (the floating pill in `Navbar`) for clearance instead of hardcoding a number. The pill changes height on scroll and again at `sm`, so a constant left headings tucked under it.
- It writes the hash with `replaceState`, not `pushState`. `pushState` went behind React Router's back *and* added a history entry per section jump, so leaving the page took one Back press per link the visitor had clicked. The current path is preserved rather than hardcoded to `/`.

`TemplatePage` stamps its fetch result with the id it belongs to and derives loading by comparing that stamp against the current param. Navigating story → story reuses the component, so without the stamp the previous product stayed on screen with no spinner. Resetting in the effect body would work but trips `react-hooks/set-state-in-effect`.

### Modals must be portalled

`Scene` sets `isolation: isolate`, which creates a stacking context — an overlay rendered inside a section would be trapped beneath the fixed navigation no matter its `z-index`. `TemplateDetailModal` and the `OrderForm` review dialog therefore `createPortal` to `document.body`. Do the same for any new overlay.

Layer budget: particle canvas `z-0` → page content `z-10` → nav `z-50` → mobile menu / currency prompt `z-70`–`z-75` → cursor aura `z-80` → portalled overlays `z-85` → film grain `body::after` `z-90`.

### Auth

`src/firebase.js` uses `browserSessionPersistence` and includes a duplicated-tab guard: `window.name` (not copied on tab duplication) is compared against a sessionStorage tab id, and any copied `firebase:authUser*` keys are wiped. Don't remove this when touching auth setup. Admin accounts are created in the Firebase console — there is no signup UI.

## Conventions

- Two easings only, `--ease-cinema` and `--ease-drama`, so the whole site feels choreographed. Palette: `#04040a` void, `#0b0b0f` ink, `#12121a` surfaces, `#232335` edges, pink-500 → purple-600 accent. Type: Sora (display), Inter (body), Instrument Serif (`.type-editorial`, used for emotional beats) — all loaded in `index.html` and mapped in `@theme`.
- **Three reveal variants, not nine:** `data-reveal="rise"` (entrance), `"mask"` (headline emphasis), `"fade"` (decorative light that shouldn't travel), with `--reveal-delay`. `blur`, `scale`, `iris`, `curtain`, `fall`, `left` and `right` were removed — they were the expensive ones and the least legible. Duration is 620ms; at 1150ms an entrance hadn't resolved before the eye moved on. Multi-line headlines use `RevealText`.
- Two `.ghost` words per page maximum. Six of them is wallpaper, not emphasis.
- Every new animation must also be neutralized in the `prefers-reduced-motion` block at the bottom of `src/index.css`. That block is comprehensive by design — the spectacular version and the still version are both first-class. **Scroll-driven transforms must live in a class, never an inline `style`:** an inline style beats `!important`, so anything bound to `--pps` inline is unreachable by the still path and keeps animating for someone who asked for no animation. Pass per-element values in as custom properties instead (see `.hero-floater`, `.featured-lift`). **And verify with reduced motion actually on** — every automated check here ran with animations enabled, which is exactly why a page-breaking still-path bug shipped.
- Above-the-fold images load eagerly. The hero's three preview frames were `loading="lazy"`, so the centrepiece arrived as black rectangles and filled in afterwards.
- Interactive affordances stay real buttons/links with `aria-pressed` / `aria-expanded`; `focus-visible` is styled globally in `@layer base`.
- Expensive effects are gated, not assumed: `stage.quality` drops particle counts ~60% and disables links and pointer forces on low-tier devices; `backdrop-filter` is opt-in via `.glass-blur` (plain `.glass` has none).
- Commits use Conventional Commit prefixes (`feat:`, `fix:`).

## Notes

- `README.md` is the stock Vite template README, not project documentation.
- `.dbg/` holds an ad-hoc debug capture from an old admin-login investigation.
- `public/icons.svg` is unused.
- The category list is duplicated: `CATEGORIES` in `AdminDashboard.jsx` and in `TemplateUniverse.jsx` (with a leading `'All'`), plus the occasion lists in `Navbar`/`SiteFooter`/`PersonalizationStudio`. Adding an occasion means touching all of them.
- **`VoicesWall.jsx` and `StatsRibbon.jsx` ship invented content** — 11 placeholder testimonials with names and star ratings, a fabricated average, and figures like "1500+ stories crafted" / "850+ proposals said yes" / "Since 2024". The owner has been told and chose to keep them for now. Don't present them as verified.
