/**
 * The one Firestore *write* on the storefront, on the real SDK, loaded lazily.
 *
 * Reads go over REST (`firestoreRest.js`) because they are on the critical path.
 * The order write is not: it happens once, after a customer has filled in a form,
 * and it is fire-and-forget. So it keeps `addDoc` + `serverTimestamp()` — a
 * server-resolved timestamp has no REST equivalent worth hand-rolling — and pays
 * for the SDK only at that moment, in a chunk nobody else downloads.
 *
 * Both imports must stay dynamic. A static `import` of either would put the
 * whole SDK back into the entry chunk.
 */

function loadSdk() {
  return Promise.all([import('firebase/firestore'), import('../firebase')]);
}

/**
 * Start fetching the SDK chunk ahead of the confirm click.
 *
 * Called when the review dialog opens rather than on mount: mount would make
 * every visitor to a product page download the SDK, including everyone who never
 * orders, which is the cost this split exists to remove. By the time someone has
 * read the review dialog and pressed confirm, the chunk has long since landed —
 * and if it somehow hasn't, `saveOrder` just awaits it, which is invisible
 * because the write is already fire-and-forget.
 */
export function warmOrderWriter() {
  loadSdk().catch(() => {});
}

export async function saveOrder(payload) {
  const [{ addDoc, collection, serverTimestamp }, { db }] = await loadSdk();

  return addDoc(collection(db, 'orders'), {
    ...payload,
    status: 'New',
    createdAt: serverTimestamp(),
  });
}
