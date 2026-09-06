/**
 * The two storefront reads, over the Firestore REST API instead of the SDK.
 *
 * Why: the catalog payload is ~2.7kB, but pulling it through `firebase/firestore`
 * meant the request could not even *start* until the whole SDK had downloaded,
 * parsed and executed and a React effect had run. Plain `fetch` against the REST
 * endpoint has no such prologue, which is what lets `index.html` fire the catalog
 * GET from an inline script before any module is parsed (see `templatesStore`).
 *
 * Only *reads* live here. The single order write still goes through the real SDK
 * so `addDoc` + `serverTimestamp()` are untouched — see `lib/ordersStore.js`.
 */

// Mirrors `firebaseConfig` in `src/firebase.js`. Deliberately duplicated rather
// than imported: importing that module would put the Firestore SDK back on the
// storefront's static graph, which is the entire thing this file exists to avoid.
//
// NOTE: this URL is *also* duplicated in the inline prefetch in `index.html`,
// which by necessity runs before any module can be imported. Change all three
// together. The API key is a public client identifier — it already shipped in
// the bundle — so this is not a new exposure; access is governed by the security
// rules in the Firebase console.
const PROJECT_ID = 'linklore-v1';
const API_KEY = 'AIzaSyCs7PH6U6GIzJVlZ49MY2NoVmnDkURs5tk';
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;

export const TEMPLATES_LIST_URL = `${BASE}/templates?pageSize=300&key=${API_KEY}`;

/**
 * REST returns every field as a single-key typed wrapper. Decode to the same
 * plain shape `docSnap.data()` produces, so callers can't tell the difference.
 *
 * Note `integerValue` arrives as a *string* over the wire while the SDK hands
 * back a number — hence the explicit Number() on the numeric cases.
 */
function decodeValue(value) {
  if (!value || typeof value !== 'object') return null;
  if ('stringValue' in value) return value.stringValue;
  if ('booleanValue' in value) return value.booleanValue;
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('nullValue' in value) return null;
  if ('timestampValue' in value) return new Date(value.timestampValue);
  if ('referenceValue' in value) return value.referenceValue;
  if ('bytesValue' in value) return value.bytesValue;
  if ('geoPointValue' in value) return value.geoPointValue;
  if ('arrayValue' in value) return (value.arrayValue.values || []).map(decodeValue);
  if ('mapValue' in value) return decodeFields(value.mapValue.fields);
  return null;
}

function decodeFields(fields) {
  const out = {};
  Object.entries(fields || {}).forEach(([key, value]) => {
    out[key] = decodeValue(value);
  });
  return out;
}

/** `name` is a full resource path; the document id is its last segment. */
function decodeDoc(doc) {
  return { id: doc.name.split('/').pop(), ...decodeFields(doc.fields) };
}

/**
 * A 401/403 is tagged with `code: 'permission-denied'` so callers can keep
 * branching on the same value the SDK used to throw — see the two-message error
 * copy in `templatesStore`.
 */
async function request(url) {
  const res = await fetch(url);

  if (res.status === 401 || res.status === 403) {
    const error = new Error('Missing or insufficient permissions.');
    error.code = 'permission-denied';
    error.status = res.status;
    throw error;
  }

  if (!res.ok) {
    const error = new Error(`Firestore REST request failed: ${res.status}`);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

/**
 * Decode a `documents.list` payload. Split out so the inline prefetch in
 * `index.html` — which hands back raw JSON, not decoded docs — can reuse it.
 */
export function decodeTemplateList(payload) {
  return (payload?.documents || []).map(decodeDoc);
}

/**
 * The catalog. Paginates even though today's collection is nowhere near a page:
 * a catalog that silently truncates as it grows is not an acceptable failure.
 */
export async function fetchTemplateList() {
  const templates = [];
  let url = TEMPLATES_LIST_URL;

  for (;;) {
    const payload = await request(url);
    templates.push(...decodeTemplateList(payload));
    if (!payload.nextPageToken) break;
    url = `${TEMPLATES_LIST_URL}&pageToken=${encodeURIComponent(payload.nextPageToken)}`;
  }

  return templates;
}

/** One story. Returns null for a missing doc, matching `!snapshot.exists()`. */
export async function fetchTemplate(id) {
  try {
    const payload = await request(
      `${BASE}/templates/${encodeURIComponent(id)}?key=${API_KEY}`
    );
    return decodeDoc(payload);
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}
