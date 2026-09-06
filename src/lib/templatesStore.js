import { decodeTemplateList, fetchTemplateList } from './firestoreRest';

/**
 * The template catalog, fetched once and shared.
 *
 * Three sections on the homepage need this collection (featured showcase, the
 * gallery, and the closing scene). A module-level store means one Firestore read
 * instead of three, and no provider tree to thread through the page.
 *
 * The read itself is plain `fetch` (see `firestoreRest.js`), which means
 * `index.html` can fire it from an inline script before a single module is
 * parsed. This store adopts that in-flight request when it finds one.
 */

let snapshot = { templates: [], loading: true, error: null };
const listeners = new Set();
let started = false;

function emit(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach((listener) => listener());
}

export function subscribeTemplates(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getTemplatesSnapshot() {
  return snapshot;
}

/**
 * Claim the prefetch started by `index.html`, exactly once.
 *
 * The reference is dropped synchronously and never restored, because
 * `retryTemplates()` exists: a retry that re-awaited the same settled promise
 * would replay the original failure forever and the button would do nothing.
 * After this returns, every subsequent load does real network work.
 */
function takePrefetch() {
  if (typeof window === 'undefined') return null;
  const inFlight = window.__LL_TEMPLATES__;
  if (inFlight) window.__LL_TEMPLATES__ = null;
  return inFlight;
}

export async function loadTemplates(force = false) {
  if (started && !force) return;
  started = true;
  emit({ loading: true, error: null });

  const inFlight = takePrefetch();

  try {
    let templates = null;

    // The prefetch resolves to raw REST JSON, or to null if it failed — it
    // swallows its own errors so a dead prefetch degrades to "no prefetch"
    // rather than to a permanent error state. A genuinely empty collection
    // decodes to `[]`, which is truthy, so it is honoured rather than refetched.
    if (!force && inFlight) {
      const payload = await inFlight;
      if (payload) templates = decodeTemplateList(payload);
    }

    if (!templates) templates = await fetchTemplateList();

    emit({ templates, loading: false, error: null });
  } catch (error) {
    console.error('Error fetching templates: ', error);
    emit({
      loading: false,
      error:
        error?.code === 'permission-denied'
          ? "We couldn't load the gallery right now. Please try again in a moment."
          : 'Something went wrong loading the stories. Check your connection and try again.',
    });
  }
}

export function retryTemplates() {
  return loadTemplates(true);
}
