import { getAuth, setPersistence, browserSessionPersistence } from "firebase/auth";
import { app } from "./firebase";

// Detect duplicated tab using window.name vs sessionStorage
// When a tab is duplicated, sessionStorage is copied but window.name is NOT.
//
// This has to run *before* getAuth/setPersistence below, because the copied
// `firebase:authUser*` keys are exactly what session persistence would read
// back. Keep the ordering in this file.
if (typeof window !== "undefined") {
  if (!window.name) {
    window.name = crypto.randomUUID ? crypto.randomUUID() : Math.random().toString();
  }
  const currentTabId = window.name;
  const storedTabId = sessionStorage.getItem("linklore_tab_id");

  if (storedTabId && storedTabId !== currentTabId) {
    // This is a duplicated tab! Wipe the copied Firebase session.
    Object.keys(sessionStorage).forEach((key) => {
      if (key.startsWith("firebase:authUser")) {
        sessionStorage.removeItem(key);
      }
    });
  }
  sessionStorage.setItem("linklore_tab_id", currentTabId);
}

export const auth = getAuth(app);

// Use session persistence so refresh works
setPersistence(auth, browserSessionPersistence)
  .catch((error) => console.error("Auth persistence error:", error));
