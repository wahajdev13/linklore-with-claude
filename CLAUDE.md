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

`npm run lint` reports **0 errors and 0 warnings across 54 files**. It used to carry 4 that predated the storefront redesign — `react-hooks/set-state-in-effect` in `src/hooks/useCurrencyPricing.js`, `react-hooks/purity` in `src/pages/admin/AdminDashboard.jsx`, and an unused `catch (err)` binding in `src/pages/admin/Login.jsx` — and all four went with the rendering-loop pass (`ef4eb72`), which had to touch those files anyway to move `auth` to `firebaseAuth.js`. Clean is the baseline now, not an aspiration; a single new error is a regression.

### Environment

- `.env` (gitignored) may define `VITE_EXCHANGE_API_KEY` for exchangerate-api.com v6. It is optional: without it (or if the keyed request fails), conversion falls back to the same provider's keyless `open.er-api.com/v6/latest/USD` endpoint, whose rates live under `rates` rather than `conversion_rates`. If both fail, `selectCurrencyByCountry` silently falls back to the USD context — prices still render, just never localized.
- Firebase config is hardcoded in `src/firebase.js` (project `linklore-v1`), not env-driven. The same project id and web API key are duplicated in `src/lib/firestoreRest.js` and, once more, in the prefetch `<script>` in `index.html` — three copies on purpose, because the point of the REST path is that nothing has to be imported before the request can go out. A Firebase web API key is a public client identifier, not a secret; it has always shipped in the bundle, and access is decided by the security rules in the console.

## Architecture

React 19 + Vite 8 SPA. No backend in this repo: Firestore *is* the backend, spoken to directly from the browser — but **reads go over the REST API and only writes go through the SDK**, which is what keeps the SDK off the storefront's critical path altogether (see *First paint and the bundle*). The admin routes are `React.lazy`-loaded so the storefront bundle doesn't carry them.

**Tailwind CSS v4** via `@tailwindcss/vite` — there is no `tailwind.config.js`. Tokens, the reveal system, kinetic type, atmosphere primitives and every keyframe live in `src/index.css`. Custom classes are declared inside `@layer components` on purpose, so a utility in the markup always wins over a design-system class.

### First paint and the bundle

The storefront's critical path is **373.02 kB / ~114.37 kB gzipped** across five chunks — `index` 134.64, `react` 189.64, `router` 41.73, `icons` 6.32, `rolldown-runtime` 0.69. It was **934,097 B / 278.41 kB gzipped**. The −60% is almost entirely one thing: the Firebase SDK is no longer on it.

**Reads are plain `fetch` against the Firestore REST API; the SDK is a lazy chunk that exists only for the order write.** `src/lib/firestoreRest.js` holds `TEMPLATES_LIST_URL`, `fetchTemplateList`, `fetchTemplate` and `decodeTemplateList` — the decoder is there because REST returns Firestore's typed value wrappers (`{ stringValue: … }`) rather than plain JSON, so a field read is `decode` plus a property access, not `doc.data()`. `src/lib/ordersStore.js` wraps the write: `loadSdk()` dynamic-imports `firebase/firestore`, `warmOrderWriter()` starts that import early, and `saveOrder()` awaits it. `addDoc` and `serverTimestamp()` are unchanged — the write was never the problem, the 596 kB needed to *reach* it was.

Three details there are load-bearing:

- **`warmOrderWriter()` fires when the review dialog opens, not on mount.** Mount-time warming puts the SDK back on the critical path by another name; the dialog is one click from confirm, which is enough lead time and is only paid by visitors who are actually ordering. Measured on a real order: `firebase_firestore.js` and `/src/firebase.js` were first requested at **28,090 ms** — the moment submit was pressed — with no `firebase_auth` request at any point and no gRPC-Web `Listen`/`Write` channel opened.
- **The `permission-denied` contract is preserved by hand.** REST reports it as HTTP 403, so `firestoreRest.js` re-throws an error carrying `code = 'permission-denied'`. Every existing `error.code === 'permission-denied'` check keeps working; don't start branching on status codes at call sites.
- **`src/firebaseAuth.js` exists to keep `firebase/auth` out of `src/firebase.js`.** Importing the app for a Firestore write used to drag `getAuth` along with it, and `firebase/auth` bundles reCAPTCHA. Admin imports `auth` from `firebaseAuth.js`; nothing on the storefront imports it at all. Verified by grep: **`recaptcha` appears 45 times in the off-path `firebaseAuth` chunk and 0 times in all five critical-path chunks**, along with 0 occurrences of `@firebase/auth` and `@firebase/firestore`.

**Chunking is `build.rolldownOptions`, not `build.rollupOptions` — Vite 8 ships rolldown.** `vite.config.js` declares three `advancedChunks.groups` (`react`, `router`, `icons`) so a copy edit doesn't cache-bust vendor code. There is deliberately **no `firebase` group**: natural code-splitting already separates auth (behind the lazy admin routes) from firestore (behind the lazy order write), and naming a group would merge them — so a customer placing an order would download the entire auth SDK, reCAPTCHA included, to write one document. The comment in `vite.config.js` says this; keep it.

**The splash in `index.html` removes itself with zero JavaScript.** An inline `<style>` paints `html { background: #04040a }` plus a fixed, flex-centred wash and a letterspaced "LinkLore" wordmark in a system font stack, and `#root` contains that markup directly. `createRoot().render()` clears its container on first commit, so there is no removal code, no `load` listener and no class to toggle — the splash is gone the instant React paints, and it cannot get stuck on screen because nothing is responsible for hiding it. It replicates nothing: a nav-and-hero skeleton was considered and rejected, because a skeleton that doesn't match what arrives reads worse than a plain wordmark.

**The prefetch `<script>` sits above the render-blocking font stylesheet on purpose.** It kicks the catalog request off into `window.__LL_TEMPLATES__` before the parser reaches anything that blocks, which is why the catalog GET starts at **75 ms**; `templatesStore.js` consumes it through a one-shot `takePrefetch()`. Moving it below the stylesheet, or "tidying" it into a module, gives that time back. **Fonts are deliberately untouched** — the Google Fonts stylesheet stays render-blocking, at the owner's explicit choice, because the variable Sora axis is load-bearing for `.settle` and a swap-in would be visible.

### The performance contract

`src/index.css` opens with four rules. They are not stylistic — each one encodes a bug that shipped:

- **Never animate `filter: blur()`, `box-shadow`, `width`/`height` or `top`/`left`.** Animate `transform` and `opacity`. The atmosphere orbs used to carry `filter: blur(100–160px)` on boxes up to 820px wide *and* animate `scale`, which forces the Gaussian to be recomputed every frame. A radial gradient fading to transparent is already a soft glow — `Atmosphere` no longer takes a `blur` prop at all.
- **Never put `mix-blend-mode` on a moving element or a full-viewport overlay.** A blend mode makes independent compositing impossible. The film grain in `body::after` covered the viewport with `mix-blend-mode: overlay`, so the whole page had to be flattened and re-blended every frame.
- **`will-change` is a permanent compositor layer.** Only `.aura` has it, because it moves on every frame.
- **Custom-property writes are epsilon-guarded.** Setting `--p` on a `<section>` dirties style for every descendant that might reference it. `useScene` and `usePointerVars` skip changes under ~0.002, so an idle page does no style work. The properties are registered with `@property` so the engine can skip re-parsing. This is measurable and has been measured: a smoothed `--pcs` was once added to `useScene` without a guard and cost **1.00 writes per frame on a completely idle page** — no scroll, no pointer. It was deleted rather than guarded, because `--pc` already existed. Instrument `CSSStyleDeclaration.prototype.setProperty` before assuming a new property is free. Below `high` tier several of these writes stop happening at all rather than being guarded — see *Scroll drift* — and an idle page now measures **0 `setProperty` calls** with the stage asleep.
- **Never let a transformed element wrap a route.** `PageTransition` once animated `transform` in its `page-enter` keyframes, and `animation-fill-mode: both` permanently retains the final keyframe — so the computed value was `matrix(1, 0, 0, 1, 0, 0)`, not `none`. **Any resolved transform makes an element the containing block for every `position: fixed` descendant.** Four things broke at once: the nav header and the reading-progress rail stopped being fixed at all (measured `top: -scrollY` — they scrolled away and never came back), and both full-viewport overlays rendered `390x12614` instead of `390x844`, which parked the first-visit currency panel ~5974px down the page behind an 80% scrim with no way to dismiss it. `@keyframes page-enter` is opacity-only for this reason; do not add a transform back. Note that `prefers-reduced-motion` sets `animation: none` there, which removes the transform and so hides the entire bug — **this class of failure is only visible with animations ON.**
- **Tracking and weight are layout properties.** `letter-spacing` and `font-weight` both change glyph advance widths, so binding either to scroll progress reflows the text — and re-runs `text-wrap: balance` on every `h1`–`h4` — every frame. The `.settle` headline effect is threshold-driven instead (see below).

**Native CSS scroll-timelines are deliberately not used.** `animation-timeline: scroll()` / `view()` map scroll *offset* to progress as a pure function with no time term, so they cannot express lag, easing-toward or velocity — they produce exactly the linear 1:1 response this codebase treats as the tell of a cheap build. They also animate custom properties on the main thread, so porting `--pps` to them would move the bookkeeping off-thread and leave the style application exactly where it is. Not Baseline until Firefox 157 either.

`.cta-glow` is a static shadow for primary actions. The `anim-halo` class it replaced animated `box-shadow` on an infinite loop.

### Transitions name their properties

There is no `transition-all` left anywhere in the storefront. Every transition lists exactly what changes. Admin is deliberately excluded — it is `React.lazy`-loaded, off the phone path, and nobody browses it.

Narrowing is not about the length of the property list. Naming a property that never changes costs nothing: the engine only starts a transition for a property whose computed value actually differs. The cost of `all` is the opposite — it silently enrolls whatever *does* change, and on this site that meant `backdrop-filter`, an 80px-blur `box-shadow`, `width` and `padding` riding along on animations that were only ever meant to move opacity.

**The trap: in Tailwind v4, `rotate-*`, `translate-*` and `scale-*` compile to the standalone CSS `rotate`, `translate` and `scale` properties — not to `transform`.** So `transition-[transform,…]` on an element whose motion comes from `hover:-translate-y-0.5` names a property that element never sets, and drops the only one it animates. `transition-transform` is safe because v4 expands it to `transform, translate, scale, rotate` for precisely this reason.

Three sites shipped with exactly this bug in a single narrowing pass and every one of them was invisible to a reduced-motion check, because the universal `transition-duration: 0.001ms` at the bottom of `index.css` makes a snap and a glide look identical:

| Site | Utility | Symptom with animations ON |
|---|---|---|
| `FaqScene` toggle icon | `rotate-[135deg]` | + snaps to × instantly while its ring cross-fades over 500ms, on all eight rows |
| `TemplatePage` demo CTA | `hover:-translate-y-0.5`, `active:scale-95` | hover lift snaps; on touch `active:scale-95` is the *only* state feedback there is, and it snapped |
| `VoicesWall` quote mark | `group-hover:-translate-y-1` | 4px hop instead of a glide |

Name the individual property. `transform` is correct only when something really sets it: a class with a literal declaration (`.card-lift`'s `transform: translate3d(0,-6px,0)`, used by `TemplateCard` and `VoicesWall`), an arbitrary `[transform:…]` value, or an inline style. `Navbar`'s mobile menu items list `opacity,transform,translate` and all three are right — they carry an arbitrary `[transform:perspective(600px)…]` *and* a `translate-y-6`.

**A layout property that survives is named out loud, so the bargain is visible.** Three do:

- The FAQ answer and the order form's customization panel both animate `grid-template-rows` `0fr → 1fr`. That is the auto-height idiom — it reaches the content's intrinsic height without measuring it in JS — and it is permitted because it is click-driven, scoped to one panel, and 500ms. Not welded to scroll.
- The nav pill keeps `padding` in its list. It is `position: fixed`, so the relayout is confined to its own out-of-flow subtree.
- `FeaturedShowcase`'s indicator keeps `width`. `scaleX` is the obvious substitute and is wrong: the bar is `rounded-full`, so squeezing a 40px pill to 6px squeezes its 3px corner radius with it and the inactive dots stop being round, while reserving a constant footprint would leave four dots 74px apart. The row does not shift while it runs — both bars share a duration and easing, so the outgoing one loses exactly what the incoming one gains.

**Two of those panels replaced a `max-height` animation, and the fix was a correctness fix as much as a performance one.** The order form transitioned `max-height` to a hardcoded `900px` under `overflow: hidden`. Measured on the shipped panel: **700px** open at 390px wide and **724px** at 320px, rising to **748px** and **788px** once both of its validating fields show their error message — 112px of headroom on a cap that *content*, not layout, decides when to reach. Whatever passed 900px would have been clipped with no way to scroll to it, so a customer could have been left with a required field unreachable on the page that closes the sale. `grid-template-rows` has no cap to hit: it reaches the content's intrinsic height without measuring it, so there is no guessed number to outgrow.

One detail there is easy to get wrong in the other direction: **padding on the grid item is not clipped by `overflow: hidden`.** A `pt-2` on it held the collapsed panel 8px open (measured), so the gap is a margin on the first child instead, which sits inside the box the zero-height row clips. Collapsed measures 0px and open measures its intrinsic height with nothing clipped.

**`backdrop-filter` is down to one element on the whole storefront** — the first-visit currency panel's `.glass-blur`, verified by walking every node's computed style. The rest were blurring behind paint that was already 95% opaque, so they resolved about 5% of their own surface: the currency dropdown, and both sticky bars of the order review dialog, which were the worst case going — a sticky element's backdrop changes on every frame of every scroll, so nothing can be cached and the blur is recomputed the whole way down.

`StatsRibbon`'s counters bloom a `text-shadow` when their count lands, which interpolates a blur radius from 0 → 32px and so recomputes a Gaussian every frame for 700ms — the banned pattern at four small elements instead of one 820px orb. It is kept on desktop and switched off through `:root:not([data-quality='high']) .stat-glow`, because all four counters finish together and the band arrives while the visitor is still scrolling and the canvas is still drawing. The class exists only so there is something to select; see the reading-progress rail for what happens when there isn't.

### Two layout traps worth knowing

**`position: sticky` dies inside an `overflow: hidden` ancestor.** Sticky binds to its nearest ancestor with a *scrolling mechanism*; `hidden` creates one, that ancestor never scrolls, so the element silently behaves as `position: relative`. This had already killed the sticky FAQ title and the sticky product-page preview. Sections that need to contain bleeding elements *and* hold a sticky child use **`overflow-x: clip`** — `clip` does not create a scroll container.

**But don't "simplify" `overflow-x: clip` to `hidden`, and never add `overflow-y` to `html`/`body`.** If one axis is `clip` and the other is anything but `visible` or `clip`, the `clip` is coerced to `hidden` — which would turn `<html>` into a scroll container and break every pin on the site. `index.css` sets only `overflow-x`, leaving `overflow-y: visible`, which is why it works.

### The stage — one rAF loop for the whole site

`src/lib/stage.js` is the single `requestAnimationFrame` conductor. It owns pointer position, scroll velocity, viewport size, device tier and the blended "atmosphere", and every ambient effect subscribes to it. Do **not** add a component-level rAF loop or a second `pointermove`/`scroll` listener — subscribe to the stage instead.

**The frame loop performs no layout reads.** Zone geometry is cached in document space and refreshed only when something changes size (a shared `ResizeObserver`, window resize), so blending the atmosphere is arithmetic against `scroll.y`. This matters because a rAF callback is *not* always preceded by a clean layout: anything mutating the DOM between frames (a React render, an IntersectionObserver adding `.is-in`) leaves the tree dirty, and the next `getBoundingClientRect()` forces a full synchronous recalc. The one exception is a focus element, which can sit inside a sticky container and so genuinely moves — it is re-read at ~10Hz, and only while a focus zone is on screen.

Subscriber callbacks must only write. Anything needing a rect caches it outside the loop (see `useScene`, `useMagnetic`, `Tilt`).

**The loop stops when nothing is moving.** `isSettled()` checks scroll velocity, pointer engagement and both smoothed pointer deltas, every term of the blended air, and focus strength against their targets; once all of them hold still for `IDLE_SLEEP_S` (2s), `frame()` stops scheduling. A page left open costs nothing, which on a weak phone is the difference between a warm battery and a cool one. Waking is event-driven — scroll, pointer, resize, visibility — plus a **1 Hz `setTimeout` heartbeat** while asleep, so a wake source nobody thought of costs at most ~1s of staleness instead of a permanently frozen page. The 2s delay is not a debounce; it is there so a visitor who stops to read a paragraph and then carries on doesn't pay a stop and a start for it.

**That 2s is real seconds: `idleClock += dt`, never a nominal `1 / 60`.** A per-frame constant only agrees with the documented figure on a 60Hz display actually holding 60fps, and it gets the sign of the error backwards everywhere else — 120Hz would sleep after 1s, while a phone managing 30fps would wait 4s and one managing 20fps 6s. That put the weakest devices, the entire reason sleeping exists, last in line to start saving. `dt` is already clamped to 0.05, so a stall cannot overshoot. Measured headlessly against `IDLE_SLEEP_S = 2`: 3.15s to sleep at a 50ms cadence and 3.16s at 16.7ms (the extra ~1.15s is pointer and air settling), where the per-frame constant had accumulated only 1.05s of `idleClock` over the same 20fps run.

**The loop's run state is `rafId` and `heartbeatId` — never a flag mirroring them.** Asleep is `rafId === null` with a heartbeat pending; fully halted is both null; running is `rafId !== null`. `wake()` therefore keys on `if (rafId !== null) return`, and calls `stop()` before `start()` because sleeping leaves a timer behind. There used to be a separate `sleeping` boolean, and it shipped a page-breaking bug: `onVisibilityChange`'s hidden branch halts the loop through `stop()`, which cleared the flag, so `wake()`'s `if (!sleeping) return` then saw a stage that was *not asleep* and declined to restart one that was *not running* either. **A single tab switch away and back froze the stage for the rest of the session** — the particle field parked, and with it every scroll-driven custom property (the hero scale-away, `--pps`, drift, the reading-progress rail), since scroll, pointer, resize and visibility all route through `wake()` and the same `stop()` had cleared the heartbeat with nothing left to reschedule it. Reveals kept working, because they are IntersectionObserver-driven, and an incidental `subscribe()` could restart it, which is what made it look intermittent rather than broken. Verified by before/after against a patched control copy: hidden → visible reads 0 frames with no rAF pending on the flag version, 10 frames with rAF pending on the current one, and a subsequent scroll recovers on neither/both respectively.

One consequence worth knowing, because it is the desired behaviour and not an accident: **while the tab is hidden there is no heartbeat either.** `onVisibilityChange` → `stop()` cancels the timer, and `heartbeat()` itself returns without rescheduling if it finds `document.hidden`. So a backgrounded tab runs zero timers and zero frames, and `visibilitychange` is what brings both back. Measured: `rafPending=false, timers=0` while hidden, then a frame delivered on the next resize after returning.

**Sleep is opt-out, and the default is the safe direction.** `subscribe(fn, { continuous: true })` marks a subscriber that must keep receiving frames; `shouldSleep()` returns false only while `continuousCount > 0`. A subscriber that forgets the flag does **not** hold the loop awake — it simply stops being called, which is recoverable and obvious. The inverse default would mean one careless subscriber silently disables the whole feature and nothing looks wrong. `ParticleField`'s live subscription, `StatsRibbon`'s counters and `FeaturedShowcase`'s rotation all pass it.

**Subscribing or unsubscribing from inside a callback is safe, deliberately.** `Set.prototype.forEach` visits entries added during its own iteration, so a subscriber swapped in mid-frame runs once more that frame; and `frame()` re-checks `listeners.size === 0` *after* the write phase, so a set emptied mid-iteration doesn't leave a rAF chain running against nothing. That re-check is a guard rather than a mechanism — no current caller empties the set — but `ParticleField` does swap one subscription for another, and it does it in the order that never passes through zero (subscribe, then unsubscribe), because the unsubscribe closure calls `stop()` at zero and the loop would be torn down and immediately restarted.

**`SETTLE_HUE` is 25× looser than every other air epsilon, and that is the fix for a measured bug, not a fudge.** Air terms settle against `SETTLE_AIR` (0.01), but `hue` is the one term measured in degrees. Zone hues run 316 → 292 → 314 → 322, so an ordinary scroll between sections opens a gap of up to 30, and at the blend rate of 2.2 closing that to 0.01 takes `ln(30 / 0.01) / 2.2` ≈ **3.6s** — on top of `IDLE_SLEEP_S`. Every other term settles inside a second, so hue alone decided when the loop could sleep, and it was caught doing exactly that: a scroll at `min` tier left the stage running at full rate for ~4–5s after the last scroll event. `SETTLE_HUE = 0.25` is still far below the 6° sprite bucket it feeds, so nothing visible can change inside the tolerance.

Anything reading `stage.quality` / `stage.finePointer` *before* it subscribes must call `primeStage()` first, or it reads pre-detection defaults.

**`stage.quality` and `stage.finePointer` are re-derived, never latched.** `onResize` is the single place both are recomputed, and it is wired to `resize`, `orientationchange` **and** a module-scoped `matchMedia('(pointer: fine)')` `change` event, because any of the three can change the answer on its own. The pointer listener is not defensive — without it the tier stuck for the session, and the measured consequence is written up under *The particle field* below. Read them from the stage rather than calling `matchMedia` in a component; a component's own copy is exactly what goes stale.

### Three tiers, and a governor that can only demote

`TIERS` is `['min', 'low', 'high']`, weakest first so demoting is `rank − 1`. `min` inherits everything `low` already gives up — no links, no pointer forces, no scroll smear, 1x DPR — and adds the one thing that distinguishes it: it draws **one frame for the whole session** and then stops.

**`detectQuality()` guesses from specs; the governor corrects from evidence.** Frame time is smoothed over ~400ms (`GOVERNOR_EMA_S`) and has to stay above 28ms — under ~36fps — for a sustained 1.5s before the tier drops one rank. Two filters keep it honest:

- `GOVERNOR_WARMUP_S` (2s) skips mount cost and first image decodes, which are not lag.
- `GOVERNOR_IGNORE_MS` (200ms) skips **discontinuities** rather than slow frames — the 1 Hz heartbeat, a tab returning to the foreground, a debugger pause, a long GC. Feeding one of those into the average would demote a perfectly healthy page, and the heartbeat guarantees at least one such sample per idle second.

**The governor is a ceiling, not a floor, and it only ever moves down.** `qualityCeiling` starts at `'high'`; `clampTier()` applies it to whatever `detectQuality()` returns. So a device that has proven it can't hold 36fps cannot be promoted back by a resize that happens to look capable — verified by demoting at 375px wide and then resizing to 768, where `detectQuality()` would have returned `high` (`finePointer: true`, `coarse: false`) and the tier held at `min`. A healthy low-tier page ran ~25s without demoting; a synthetic 45 ms/frame burn demoted `low → min` at sample 37 of 70, about 1.7s of sustained overrun past warm-up.

**On demote it sets `zonesDirty = true` instead of re-measuring.** `measureViewport()` reads `scrollHeight`, and forcing a synchronous layout is the last thing to do to a device that just proved it is struggling — so the read is deferred to the next frame's read phase, where it is already free. That is also how `stage.view.dpr` gets lowered: `applyQuality` touches only `quality`, `highTier` and `frameInterval`, and the DPR cap is recomputed in `measureViewport`.

`stage.quality` is mirrored onto `<html>` as **`data-quality="min" | "low" | "high"`**, so a stylesheet can gate an effect on the same decision the canvas uses. **Write those gates as `:root:not([data-quality='high'])`, never `[data-quality='low']`** — the negative form is what made adding a third tier a one-line change instead of an audit of every selector, and it fails in the safe direction if a fourth is ever added below. Only `.anim-float` and `.anim-hint` use the positive `[data-quality='min']` form, because they are frozen at the bottom tier alone. Do **not** reach for a media query instead: `detectQuality()` is `cores <= 4 || memory <= 3 || (coarse && narrow)`, and neither `hardwareConcurrency` nor `deviceMemory` has a CSS equivalent, so `(pointer: coarse) and (max-width: 899px)` would catch only the phone branch and silently disagree with the canvas on a 4-core desktop — and it could never see a governor demotion at all. The write is guarded on change, because setting a `dataset` key invalidates style for the whole document and `onResize` fires continuously through a window drag.

### Scenes and atmosphere

`src/components/fx/Scene.jsx` wraps a section and wires it into the stage via three hooks:

- `useZone` — publishes this section's atmosphere (`density`, `hue`, `speed`, `link`, `glow`, `sway`) to the particle field, weighted by how much of the viewport the section covers. Sections therefore cross-fade the air between them rather than snapping. Pass `focusRef` to make particles gather around a specific element.
- `useScene` — exposes scroll progress as CSS vars so the choreography lives in `calc()`, not React state: `--p` (0→1 entering/leaving), `--pc` (−1→1 around viewport centre), `--pp` (pinned progress for tall sticky sections, opt in with `pin`).
- `useRevealRoot` — one IntersectionObserver per section driving every `[data-reveal]` and `.rt` inside it, including nodes that arrive later from Firestore.

**The reveal trigger is `threshold: 0` plus a negative bottom `rootMargin`, never an `intersectionRatio` — and that is load-bearing.** Chromium computes the intersection rect from an element's *clipped* paint box, so the clip-path variants (`mask`, `curtain`, `iris`) report `intersectionRatio: 0` however far on screen they are. A ratio threshold deadlocks them: they hide themselves, so they never qualify to be shown.

`src/components/fx/` also holds `ParticleField` (three-plane canvas, cursor forces, scroll streaks, batched connection lines, sprite-based glow), `CursorAura` (declarative via `data-cursor` / `data-cursor-label`), `Atmosphere` (orbs/beams/dots/vignette), plus `RevealText`, `Magnetic` and `Tilt`.

`CursorAura` and `Tilt` both return early unless the pointer is fine, but both still render their DOM. `.aura` is therefore hidden under `(pointer: coarse), (pointer: none)` — without that, 310x310px of a 620px glow and a 13px arc of the ring sat in the top-left corner of every touch device, above all content, plus two permanent `will-change` layers for motion that never happens. Any new fx component that gates itself in JS needs the matching CSS gate, and the media query must be the exact complement of the JS condition so the two cannot drift.

### The particle field

Three planes on one canvas, subscribed to the stage. Everything expensive is gated on `stage.quality`, and the tier is **re-read every frame** so a mid-session flip takes effect — the component used to read it once at mount, so a page opened at desktop width and then narrowed kept the full field *with* connection lines at phone width, which is precisely the state a phone must never be in. Low tier gets no links, no pointer forces, no scroll smear, and draws at ~32fps through an accumulator. That is a **render** throttle, not a stage throttle: the stage loop stays at full rate because `useScene` and the reading-progress rail are bound to it and would visibly step if they were halved.

**Low tier drops further when nothing is happening.** `frameInterval` starts at `LOW_TIER_FRAME_S` and falls to `IDLE_FRAME_S` after `IDLE_SETTLE_S` of no scroll and no pointer, then snaps back the moment `isActive(s)` is true. Observed in the preview pane (which carries its own instrumentation overhead, so read the ratio rather than the absolutes): **25.71 fps while active** — 62 clears in 2,412 ms, against the 32fps target — falling to **11.02 fps idle**, 229 in 20,786 ms. Roughly 2.3× cheaper to sit still than to scroll, at 38.7–41 blits per frame and 0 stroke calls. `applyQuality` resets to the *active* cadence rather than the idle one, because the callback re-derives from `quietClock` anyway and that counter cannot be stale — it only ever accumulates inside the low-tier branch.

**`min` tier and reduced motion share one path: draw a single frame, then stop.** No subscription to the animation, nothing scheduled, no accumulator. Measured at `min`: **0 `clearRect` and 0 `drawImage` across 18,142 ms**, with 1,047 lit pixels still on the canvas — the composition is simply left where it landed. Anything below `high` also renders at **1x DPR** (the cap was 1.5), which on a 375x812 viewport is a 304,500px backing store instead of 685,116px. Sprites are a 64x64 source drawn at `p.r * 7` — 3.5 to 27px — so they are downsampled at every DPR and the extra resolution buys nothing but fill. That cap is duplicated in `ParticleField` for its pre-first-frame value and in `stage.measureViewport()` for every frame after; change both together.

**A parked frame still has to follow the viewport, and the first version didn't.** The size check lives inside the live subscriber, so when the still-frame path returned without subscribing, nothing was watching — and the canvas carries an inline `width`/`height` that overrides `inset-0`, so coverage depends entirely on that check running. Measured after a governor demotion at 375px and a resize to 768x1024: backing store still `375x812`, `coversViewport: false`, with 393px of width and 212px of height simply empty behind a hard edge. Both still-frame entries (cold `min`/reduced motion, and mid-session demotion) now install `watchViewport()` — a subscriber that compares `s.view` against the last known size, and on a change resizes and redraws exactly once. Three things about it:

- It is deliberately **not** `{ continuous: true }`. `resize` and `orientationchange` are already stage wake sources, so the watcher gets a frame when it matters and the loop is free to sleep the rest of the time. Marking it continuous would keep a rAF chain alive on the weakest devices to watch for something that almost never happens.
- It redraws with a literal `0.016`, not the real `dt`. After a sleep, `dt` can be most of a second, and feeding that to `draw` would slide every particle by a visible distance at the exact moment the visitor is looking at a resize.
- The mid-session swap subscribes the watcher *before* dropping the live subscription, for the reason given under the stage: the other order takes `listeners` through zero and pointlessly stops and restarts the loop.

Re-verified after the fix: `768x1024` backing store, `coversViewport: true`, lit pixels up from 1,047 to 7,337, tier still `min`, and 0 clears / 0 blits / 0 `setProperty` calls over the following 7,732 ms with rAF scheduling at 0.905/s — the heartbeat, and nothing else.

**The tier does not change the particle count — viewport area does.** `visible` is `particles.length × (air.density / ALLOC) × areaScale`, where `areaScale` is `clamp(w·h / REFERENCE_AREA, AREA_FLOOR, 1)` against a 1440x900 reference. Sprite size is a per-particle constant, so additively-blended fill is proportional to the count drawn; holding *overdraw* constant therefore means scaling linearly with area. What this replaced was a flat `quality === 'high' ? 1 : 0.28` at seed time — a guess about the *device* that says nothing about how much screen there is to fill.

The measurement that settles it, taken at the hero zone in both cases: a 375x812 viewport rendering **173 sprite blits and 46 link segments per frame**, against **173 blits and 33 segments at 1440x900**. Identical fill on a quarter of the area (304,500px² against 1,296,000px²) — because the count had no area term — and *more* links, since a fixed 132px radius reaches proportionally further across a smaller field. On top of that the phone was drawing at 60fps onto a 1,218,000px canvas. After: **41 blits, 0 links, 32fps, 685,734px** — about 1,300 blits per second where the same page was pushing 10,400. Desktop cannot regress, because `areaScale` is exactly 1 at the reference viewport and the expression reduces algebraically to the old one.

Three things follow from scaling `visible` rather than the seeded count, and all three are the reason it goes there:

- **Nothing is ever re-seeded.** A tier flip costs three assignments. It used to rebuild all three layers, which mattered because the flip arrives *on a resize* — exactly when the device can least absorb 245 fresh allocations.
- **`resize()` needs no count handling at all**, so live-narrowing a window thins the field continuously. Measured at constant `high` tier: 1440 → 173 blits, 1200 → 144, 800 → 97, and links 32.8 → 16.1 → 10.1.
- **A wrong tier is survivable.** It costs cadence and links, not 4.2× the fill. This matters because the tier is a heuristic and it *has* been wrong (see below).

**`LINK_RADIUS` is deliberately still a fixed 132px.** Expected links go as `n² · r²/A`; once `n` scales with area that is `∝ A · r²`, so a smaller viewport now produces *fewer* links at a fixed radius — verified by the sweep above. The link explosion at phone width was a symptom of the count not scaling, not of the radius.

**`detectQuality()` must stay reactive, and it was not.** It reads `hardwareConcurrency`, `deviceMemory`, `innerWidth` and pointer capability, and it is called from `bind()` and `onResize()` only — so `stage.js` subscribes `onResize` to a module-scoped `matchMedia('(pointer: fine)')` **`change` event** as well as to `resize`/`orientationchange`. Without that listener the tier latched for the session: switching on DevTools device emulation fires `resize` *before* the emulated touch pointer is reported, so `coarse` was still false, the tier stuck at `'high'`, and nothing could ever re-run detection because a resize was the only trigger and it had already been and gone. That is the state the 173-blit measurement above was taken in. `stage.finePointer` was stale for the same reason — set once in `bind()` — which is why `ParticleField` now reads `s.finePointer` per frame instead of caching its own `matchMedia` result at mount.

Note that `detectQuality`'s condition is `cores <= 4 || memory <= 3 || (coarse && narrow)`, so `narrow` alone never downgrades: **a 375px-wide desktop window with a mouse stays `'high'` by design**, and real visitors are there (split screens, small laptops). That is left alone on purpose — forcing low tier under 900px would strip links and halve the frame rate on capable machines. Area scaling is what makes the case safe, not the tier.

**Pointer and focus forces use a shell force with a real equilibrium** — `(t − rest/radius) · (1 − t)`, zero *at* `rest`, negative inside it, and zero again at `radius` so a particle entering the field of influence is not kicked. What this replaced was a hard sign flip at a fixed radius with a different magnitude on each side (`dist < REPEL_RADIUS ? -1.7 : 1`), which has no distance at which the net force is zero — so there was no rest state to reach, and a particle was pulled 1.40px inward at 58.01px and shoved 2.38px outward at 57.99px forever. Measured as a permanent 3.8px oscillation at 60fps and **7.5px at 30fps**: the displacement is scaled by `dt`, so the amplitude was a direct readout of frame time, which is exactly why it read as lag rather than as motion. The continuous form converges with zero residual jitter because the step size goes to zero as the particle approaches the fixed point — no damping or velocity term needed. Both forces are additionally **capped to a share of each layer's budget** (`reactShare` / `focusShare`) over a fixed random subset, because the old unbounded pull reached 82px/s against a particle's own 20px/s drift and had no way to release anything it captured, so the count near the cursor only ever went up. That is what knotted the field around the closing CTA.

**`resize()` rescales particle positions on a *width* change only.** This is the fix for the phone shake and it is the whole reason the two concerns are split. Hiding or showing the mobile URL bar changes `innerHeight`, which fires `resize`, which updates `stage.view.h`, which reaches the field — and the previous version multiplied every particle's `y` by `nextHeight / height` on any change at all. Measured across a six-toggle scroll session, the **mean** on-screen particle moved **38–50px** and the worst moved **75–98px**, on every single change of scroll direction (the bar hides on scroll-down and returns on scroll-up, so it fires both ways *within one gesture*), each pass also clearing the canvas and reallocating ~2.5MB of backing store. Same sequence after the split: **0.00px**, with 1.2–1.5% of the field relocated and all of it already below the fold. A width change is different in kind — an orientation flip or a real window resize, where the composition genuinely has to be reshaped and which never happens mid-scroll — so there both axes rescale as before. Canvas dimensions and the inline `width`/`height` style still update unconditionally; the inline size overrides `inset-0`, so coverage depends on it. `detectQuality()` reads `innerWidth`, cores, memory and pointer — never height — so a URL-bar toggle cannot flip the tier, and therefore cannot move the tier-derived DPR cap and force a fresh backing store on top of everything else.

**Glow sprites are cached by hue bucket, not rebuilt on a threshold.** The predecessor rebuilt all four 64x64 radial gradients whenever the blended hue drifted more than 5° from the set in hand. Zone hues run 316 → 292 → 314 → 322, so an ordinary scroll crosses that threshold repeatedly and scrolling back up crosses every one again — each crossing allocating four canvases and dropping the previous four for the collector, *during* a scroll. Keyed on a 6° bucket instead, the page needs ~6 sets, each built on first reach and reused for the session; steady state is one `Map.get`. The cache is module-scoped so StrictMode's double mount doesn't rebuild it, and each bucket is built from its own centre so it looks identical whichever side it was reached from.

**Two things that look like the shake and are not — do not re-fix them.** Both were investigated and refuted by measurement:

- *The 10Hz focus re-measure.* `stage.js` re-reads the focus element's rect only every `FOCUS_REMEASURE_S`, so the gather target does step 10× a second. But peak focus force is only ~20px/s while the anchor sweeps past at 500–3000px/s — the particles cannot chase it at all, so the stepping can perturb them by at most ~2px. A real minor defect; not the shake.
- *The scroll-velocity parallax term.* `p.y -= s.scroll.velocity * dt * layer.depth * 0.32` looks like it should jitter, since the velocity comes from a bursty scroll delta divided by `dt`. Simulated against the shipped constants: proportionality error is **0.00px** whenever scroll events arrive every frame, including at jittery 16/26/33/50ms frame times and throttled to 32fps — an EMA of a constant velocity *is* that constant. Only pathological every-third-frame delivery breaks it (8–13px). A proposed replacement deriving offset from a raw scroll-position delta measured strictly **worse** (8.53–68.27px vs 0.64–10.92px), because on frames with no scroll event the delta is 0 and the next is double. Note also that "peak-to-peak displacement per draw" is the wrong metric here — it conflates legitimate parallax with shake, since a 50ms frame *should* move the plane 3× further. Use proportionality error.

### Page composition

`src/pages/Home.jsx` is **marketplace-first**: the catalog is the second section, roughly 0.9 screens from the top. It used to be the fifth, behind ~5.5 screens of scrolling. Persuasion happens after the browsing, not instead of it.

`HeroScene` (`#home`, 135vh with a recede) → `TemplateUniverse` (`#templates`) → `FeaturedShowcase` (`#featured`, pinned) → `ProcessSequence` (`#how-it-works`, pinned horizontal) → `VoicesWall` (`#testimonials`) → `StatsRibbon` (`#stats`) → `FaqScene` (`#faq`) → `ClosingScene` (contains `SiteFooter`).

`PersonalizationStudio` (`#studio`, an interactive name/occasion/palette preview) and `StoryBreak` (a quiet full-height "why it works" valley) were **deleted** at the owner's request — they sat between the sequence and the testimonials and added two screens of persuasion between the catalog and the close. Their eyebrows were `004` and `005`, so the sections after them were renumbered down by two: voices `004`, faq `005`, closing `006`. Their only unique CSS (`.vertical-label`, `.anim-line-rise` and the `line-rise` keyframe) went with them. `Studio` is also gone from `NAV_ITEMS`.

Section spacing comes from `.band` / `.band--tall` / `.band--tight` and the container from `.shell` — don't reintroduce per-section `py-[clamp(...)]` and `mx-auto max-w-[1480px] px-6`.

Pinned sections are a tall `Scene` with `pin` plus an inner `sticky top-0 h-[100svh]`. `FeaturedShowcase` is 150–160vh, `ProcessSequence` 560vh (~153vh of travel per step) and `HeroScene` 135vh. Never put `overflow: hidden` on the Scene itself; it would break the sticky.

**Every pinned section must carry `.pin-scene` on the tall wrapper and `.pin-viewport` on the inner sticky box.** These are hooks with no styles of their own; the `prefers-reduced-motion` block uses them to set `height: auto` and `position: static`. This is not tidiness — omitting them is a page-destroying bug. A fixed `lg:h-[280vh]` stays in force under reduced motion while the choreography is off, so `ProcessSequence`'s stacked fallback (≈5900px of content at desktop width) overflowed a section locked to 2800px and painted straight over the studio, the story break and the testimonial wall. It shipped that way and was only caught from a user screenshot, because every automated check was running with animations enabled.

**Only `StatsRibbon` has an opaque background** (a `.slab--diag-up` plate). Every other section is fully transparent over the single `fixed inset-0 z-0` particle canvas — which is why any "next section slides over the previous" effect has to fade the outgoing section rather than making the incoming one opaque.

**A sticky child can only stick within its containing block.** `ProcessSequence` wraps its desktop track in `<div className="seq-pinned hidden h-full lg:block">`, and that `h-full` is load-bearing: without it the wrapper collapses to the height of its only in-flow child (the `100svh` sticky div), so the pin has no travel and the choreography never advances.

### Scroll-driven choreography — the process sequence

`ProcessSequence` is the reference implementation for scroll-linked motion. Copy it rather than inventing a second approach.

`useScene` publishes three values for pinned sections: `--pp` (raw pinned progress), **`--pps`** (the same, eased toward `--pp` at a rate the Scene picks via the `smooth` prop — default 6) and **`--vel`** (normalized scroll velocity). Bind transforms to **`--pps`, not `--pp`** — welding a transform to the raw value means every jitter in the wheel shows up in the output, which is what makes scroll animation feel like a dragged carousel. `--vel` gives each plane a small vertical lag proportional to its depth.

**Pin height and `smooth` are the two pacing dials, and both were once too fast.** Pin travel is `height − 100vh`, so `ProcessSequence` at 280vh gave 60vh per step — holding the Down arrow (~1200px/s) ran all three steps past in ~1.35s. It is now 560vh (~153vh per step, ~3.4s) with `smooth={3}`, which doubles the settle time so the planes keep gliding for a beat after the key comes up. Neither dial can disturb the solved plane geometry below: `PLANES` and the trapezoid `WINDOWS` are functions of `--pps` over 0→1, and `approach` only ever moves toward an already-clamped target, so `--pps` never leaves that range.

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

### Scroll drift — per-element, and why amplitude rather than phase

`.drift` translates an element by `--pc * --drift`; `.drift-media` parallaxes an image inside its frame. Amplitudes come from `src/lib/drift.js`.

**One value published per Scene cannot animate its children independently.** The predecessor of this system read a single `--pcs` off the section and applied an identical 3D tilt to every card, which measured as **8 sampled cards producing only 3 distinct `matrix3d` values** — cards in the same row were byte-identical. A grid moving as one body reads as a hinged plane, which is the "cheap build" tell this codebase is written against. It also put `perspective` + `transform-style: preserve-3d` on 24 wrappers (24 permanent 3D layers) and `rotateX(-12deg)` on body text, which renders it soft.

**Differentiate by amplitude, never by phase.** `(var(--pc) - i * k) * var(--drift)` looks like differentiation and is not: it gives every element the same slope plus a *constant* vertical offset present at every scroll position — including when the section is centred and being read. `StatsRibbon`'s four-up row would sit on four permanently different baselines. Per-element `--drift` instead means everything is exactly aligned at `--pc: 0` and separates only while in motion.

This is **not** the same mechanism as `--focus` + `--lag` in `ProcessSequence`, and copying that pattern here is the trap. There the stagger comes from the **saturating `clamp()`**, not the subtraction — subtracting `--lag` shifts where in a ramp an element sits, and the clamp turns that into a real phase difference. A bare linear transform has no ramp to shift.

**`--drift` is registered `inherits: false`, and that is load-bearing.** `VoicesWall` drifts whole columns by setting `--drift` on the column, and every card inside carries its own `.drift` wrapper. While the property still inherited, each card picked up the column's amplitude on top of the column's own travel — measured as `70px` leaking into six nested wrappers, doubling the drift. Not inheriting means a nested `.drift` that sets nothing falls back to `0px` and simply does not move.

Amplitudes cycle with period **5**, coprime to every column count the catalog uses (1/2/3/4 — driven by both the breakpoint and the result count), so neighbours always differ and therefore row-mates always differ at 2, 3 and 4 up. A period sharing a factor with the column count would hand whole columns the same amplitude and bring the rigid-plane look straight back.

`.drift` must sit on **its own element** — not on the `[data-reveal]` node, whose `[data-reveal].is-in { transform: none }` is more specific and would silently kill the drift after entry, and not on a `.card-lift` node, whose 500ms transform transition would restart on every frame. `TemplateCard` is the reference: reveal on the outer node, drift on the middle, hover lift on the `<article>`. Don't collapse those three.

`--pc` is raw rather than smoothed here on purpose. Amplitudes stay under ~32px, so over a section's full travel the motion is well under a pixel per frame and there is no jitter to smooth away; only the pinned sequence, where a transform is welded to scroll at full viewport scale, needs the eased `--pps`.

**Drift is high-tier only, gated on both sides.** CSS resolves `.drift` and `.drift-media` to `transform: none` under `:root:not([data-quality='high'])`, and `useScene` skips the `--pc` write entirely unless `s.quality === 'high'` — so below high tier there is neither a transform to composite nor a custom-property write to invalidate style for. Measured at low tier: 24 `.drift` nodes and 2 `.drift-media` all at `transform: none` with `willChange: auto`, and `--pc` unwritten on all 8 sections. High tier is untouched — 3 distinct transforms across 5 sampled elements, so the amplitude differentiation above still holds.

One subtlety in that gate: **`lastPc` is deliberately not updated while skipping.** If it tracked the value it wasn't writing, a flip back to high tier would find the new `pc` within `EPSILON` of the stored one, the guard would swallow the write, and the drift would stay frozen at whatever offset it held when the tier changed. Leaving `lastPc` stale guarantees the first post-flip frame differs by more than `EPSILON` and writes.

### The headline settle

`.settle` opens a headline's tracking and firms its weight as it reaches the middle of the screen, toggled by `useSettleRoot`. It needs the Sora **variable** axis (`index.html` requests `wght@500..800`); with the four static faces requested before, weight snapped between steps instead of interpolating.

Three things are deliberate:

- **Threshold-driven, not scroll-linked**, because tracking and weight are layout properties (see the performance contract). A transition runs layout for its own duration, twice per pass — the same bargain the 620ms entrance reveals already make.
- **`useSettleRoot` is a separate observer from `useRevealRoot` and cannot be folded into it.** That observer `unobserve`s on first intersection and only ever *adds* a class, because an entrance happens once; a settle has to keep firing and toggle both ways, and it triggers on centre-proximity rather than "properly on screen". Retuning the reveal `rootMargin` toward centre would retime every reveal on the site, since there is one observer per Scene shared by all of them. It is still `threshold: 0` with a symmetric negative `rootMargin` — pure geometry, never an `intersectionRatio`, for the same clipped-paint-box reason.
- **The settled state is the plain type-scale value; the unsettled state is strictly *narrower*.** Nothing is ever wider than the design, so no state can push a balanced line break or wrap inside `.rt__line`'s clipped block — verified as identical headline heights in both states at 320, 390 and 1440. Reduced motion therefore resolves `.settle` to exactly the original typography; without that explicit resolution the universal `transition-duration: 0.001ms` would snap tracking on every pass.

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

`TemplateUniverse` shows up to `PREVIEW_LIMIT` (6) stories; beyond that a "See all N stories" button expands the grid in place. **That button is a placeholder for a dedicated `/templates` route** which is planned but not built — when it lands, swap the button for a `<Link>` and move filter state to `useSearchParams` (`?q=&occasion=&price=&sort=`).

**One fixed grid at every result count — three explicit columns and no width cap.** Two earlier versions both failed, in opposite directions. The first cycled four hand-tuned card shapes (`col-span-7`/`5`) with vertical offsets and a negative-margin bleed, which only resolves cleanly at multiples of four — at 2, 3, 5, 6, 10 or 11 items it left holes that read as broken layout. The second drove *both* the column count and an inline `maxWidth` of `count * 21.25rem` off the result count; that resolved at every count but shrank the whole storefront to fit a short one, so a catalog of two rendered 680px of merchandise under a full-width header and read as a page that hadn't finished loading. A fixed track needs no width cap: three columns mean one result occupies one third and cannot balloon, and N results fill the first N cells the way a storefront does. Three rather than four because the homepage shows six — at 5 or 6 a four-up grid leaves an orphan row of one or two, while three gives 6 as two full rows and 5 as 3 + 2, on cards wide enough to read.

`src/components/TemplateCard.jsx` is shared by the catalog and the related-stories rail on `TemplatePage`. The whole card links to `/template/:id` via a stretched link (`after:inset-0` on the title anchor, so assistive tech sees one link named by the title); the takeover is an explicit secondary "Preview" button layered above it. Don't go back to making the image open the modal — that split the primary action three ways.

### Firestore data model

Two collections. **Public reads go over REST; writes and everything in admin go through the `firebase/firestore` SDK** (see *First paint and the bundle* for why):

- **`templates`** — the catalog. Fields: `title`, `description`, `price` (a *string* like `"$19.99"`), `discount` (percent, e.g. `"20"`), `category`, `thumbnail`, `videoLink`, `liveDemoUrl`, `gradient` (Tailwind gradient fragment used as thumbnail fallback), `accent` (badge text). Read through `src/lib/templatesStore.js` — a module store with `useSyncExternalStore` so the five sections that need the catalog share **one** fetch, and which now consumes the `index.html` prefetch through a one-shot `takePrefetch()` before it would issue its own request. `TemplatePage` still reads its single doc directly, via `fetchTemplate(id)`.
- **`orders`** — appended by `OrderForm` on confirm through `saveOrder()` in `src/lib/ordersStore.js`, read by `AdminDashboard` with `orderBy('createdAt', 'desc')`. Includes `option: 'none' | 'custom'`, `status: 'New' | 'Contacted' | 'Delivered'`, `createdAt: serverTimestamp()`. Customization-only fields are written empty/null when `option === 'none'`.

Security rules are **not in this repo** — they live in the Firebase console. Failures are surfaced by checking `error.code === 'permission-denied'`; keep that pattern when adding Firestore calls, including on the REST path, which translates HTTP 403 into that same `code` precisely so call sites don't have to know which transport they got.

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

**`auth` lives in `src/firebaseAuth.js`, not `src/firebase.js`** — that split is what keeps `firebase/auth` (and the reCAPTCHA it bundles) off the storefront, so don't move it back or import it from a shared module. `src/firebase.js` uses `browserSessionPersistence` and includes a duplicated-tab guard: `window.name` (not copied on tab duplication) is compared against a sessionStorage tab id, and any copied `firebase:authUser*` keys are wiped. Don't remove this when touching auth setup. Admin accounts are created in the Firebase console — there is no signup UI.

## Conventions

- Two easings only, `--ease-cinema` and `--ease-drama`, so the whole site feels choreographed. Palette: `#04040a` void, `#0b0b0f` ink, `#12121a` surfaces, `#232335` edges, pink-500 → purple-600 accent. Type: Sora (display), Inter (body), Instrument Serif (`.type-editorial`, used for emotional beats) — all loaded in `index.html` and mapped in `@theme`.
- **Three reveal variants, not nine:** `data-reveal="rise"` (entrance), `"mask"` (headline emphasis), `"fade"` (decorative light that shouldn't travel), with `--reveal-delay`. `blur`, `scale`, `iris`, `curtain`, `fall`, `left` and `right` were removed — they were the expensive ones and the least legible. Duration is 620ms; at 1150ms an entrance hadn't resolved before the eye moved on. Multi-line headlines use `RevealText`.
- Two `.ghost` words per page maximum. Six of them is wallpaper, not emphasis.
- Every new animation must also be neutralized in the `prefers-reduced-motion` block at the bottom of `src/index.css`. That block is comprehensive by design — the spectacular version and the still version are both first-class. **Scroll-driven transforms must live in a class, never an inline `style`:** not because an inline style beats `!important` — it does not, and that was measured. With `transform: scaleX(0) !important` in a class rule the computed value held while the inline attribute read `scaleX(0.73)` and JS rewrote it every frame; only an *inline* `!important` outranks an author one. The real reason is simpler and just as fatal: **an element styled only inline usually has no class for the still path to select at all.** That is exactly how the reading-progress rail shipped animating under reduced motion — `Navbar` wrote `transform` to a classless div, so there was no selector to write a rule against (it now carries `.progress-rail`). Pass per-element values in as custom properties instead (see `.hero-floater`, `.featured-lift`). **And verify with reduced motion actually on** — every automated check here ran with animations enabled, which is exactly why a page-breaking still-path bug shipped.
- **A pin that is media-gated must have its choreography gated to the same breakpoint.** `useScene` publishes `--pps` regardless, and outside the pin the Scene is `height: auto` — so `span = max(height - vh, 1)` floors at **1px** whenever the content is shorter than the viewport, turning `--pps` into a step function that reads 0 for the entire time the section is on screen. Bound unconditionally, that parked `FeaturedShowcase`'s centrepiece at `rotateX(10deg) scale(0.92)` — its pre-entrance pose — on every phone in portrait (measured `span: 1` at 390x844). The hero has always done this correctly: its `--pps` rules sit inside `@media (width >= 64rem)` to match its `lg:` pin. `.featured-lift` now sits inside `@media (width >= 40rem)` to match its `sm:` one.
- **A hover-only affordance is an absent affordance on touch.** A coarse pointer has no hover state, so the catalog's Preview button measured `opacity: 0` on every phone viewport and the takeover was unreachable. `.hover-reveal` handles this: hover on fine pointers, always visible under `@media (hover: none)`.
- Above-the-fold images load eagerly. The hero's three preview frames were `loading="lazy"`, so the centrepiece arrived as black rectangles and filled in afterwards.
- Interactive affordances stay real buttons/links with `aria-pressed` / `aria-expanded`; `focus-visible` is styled globally in `@layer base`.
- Expensive effects are gated, not assumed. Particle count scales with viewport area; `stage.quality` (`'min' | 'low' | 'high'`) additionally drops the draw cadence and disables links, pointer forces, the scroll smear and scroll drift, and at `min` stops drawing after one frame; `backdrop-filter` is opt-in via `.glass-blur` (plain `.glass` has none). **A JS gate and its CSS gate must be exact complements** — write the CSS as `:root:not([data-quality='high'])` so a tier added below is covered by default, and if a new fx component returns early in JS, give it the matching CSS rule in the same commit (`.aura` under `(pointer: coarse)` is the precedent for what happens otherwise).
- **A new stage subscriber that must animate continuously has to say so:** `subscribe(fn, { continuous: true })`. Without it the loop is allowed to sleep after ~2s of stillness and the subscriber simply stops being called. The default is deliberately the recoverable failure — see *The stage*.
- Commits use Conventional Commit prefixes (`feat:`, `fix:`).

## Notes

- `README.md` is the stock Vite template README, not project documentation.
- `.dbg/` holds an ad-hoc debug capture from an old admin-login investigation.
- `public/icons.svg` is unused.
- **Locking page scroll needs the overlay, not `body`.** `body { overflow: hidden }` does not hold the page still here — measured with the mobile menu open, a wheel gesture still moved scrollY from 0 to 600. The viewport's scrolling box comes from the root element, and `html` carries only `overflow-x: clip` with `overflow-y: visible`, so `html` scrolls and clipping `body` changes nothing. Adding `overflow-y: hidden` to `html` is the one repair the layout traps above forbid. `Navbar` instead cancels `wheel`/`touchmove` on the open overlay with non-passive listeners — no layout change, no risk to the scroll offset.
- The category list is duplicated: `CATEGORIES` in `AdminDashboard.jsx` and in `TemplateUniverse.jsx` (with a leading `'All'`), plus the occasion lists in `Navbar`/`SiteFooter`. Adding an occasion means touching all of them.
- **`VoicesWall.jsx` and `StatsRibbon.jsx` ship invented content** — 11 placeholder testimonials with names and star ratings, a fabricated average, and figures like "1500+ stories crafted" / "850+ proposals said yes" / "Since 2024". The owner has been told and chose to keep them for now. Don't present them as verified.
- **What the low-end work has and hasn't been verified against.** Every number in *First paint and the bundle*, *The stage*, *Three tiers* and *The particle field* was measured in DevTools emulation and the preview pane — **nothing has run on real low-end hardware.** The governor exists partly as the hedge for that gap: if `detectQuality()` guesses wrong on a real device, sustained frame time corrects it. Treat it as a hedge, not as evidence.
- **The `min` tier and reduced motion share the still-frame path, but only `min` has been exercised.** The preview pane can emulate `colorScheme` and viewport but not `prefers-reduced-motion`, so the branch was reached by demoting the tier rather than by the media query. Same code, different trigger — and per the reduced-motion convention above, that is exactly the class of check that has let a still-path bug ship here before. Verify it with the flag actually on when a tool that can set it is available.
