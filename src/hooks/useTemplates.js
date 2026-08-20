import { useEffect, useSyncExternalStore } from 'react';
import {
  getTemplatesSnapshot,
  loadTemplates,
  retryTemplates,
  subscribeTemplates,
} from '../lib/templatesStore';

/** Shared view of the `templates` collection — see lib/templatesStore.js. */
export default function useTemplates() {
  const snapshot = useSyncExternalStore(
    subscribeTemplates,
    getTemplatesSnapshot,
    getTemplatesSnapshot
  );

  useEffect(() => {
    loadTemplates();
  }, []);

  return { ...snapshot, retry: retryTemplates };
}
