import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * The template catalog, fetched once and shared.
 *
 * Three sections on the homepage need this collection (featured showcase, the
 * gallery, and the closing scene). A module-level store means one Firestore read
 * instead of three, and no provider tree to thread through the page.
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

export async function loadTemplates(force = false) {
  if (started && !force) return;
  started = true;
  emit({ loading: true, error: null });

  try {
    const querySnapshot = await getDocs(collection(db, 'templates'));
    const templates = [];
    querySnapshot.forEach((docSnap) => {
      templates.push({ id: docSnap.id, ...docSnap.data() });
    });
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
