import { initializeApp } from "firebase/app";
import { getAuth, setPersistence, browserSessionPersistence } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Detect duplicated tab using window.name vs sessionStorage
// When a tab is duplicated, sessionStorage is copied but window.name is NOT.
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

const firebaseConfig = {
  apiKey: "AIzaSyCs7PH6U6GIzJVlZ49MY2NoVmnDkURs5tk",
  authDomain: "linklore-v1.firebaseapp.com",
  projectId: "linklore-v1",
  storageBucket: "linklore-v1.firebasestorage.app",
  messagingSenderId: "91415121884",
  appId: "1:91415121884:web:fc5cb5ca8a4114ac398919"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Use session persistence so refresh works
setPersistence(auth, browserSessionPersistence)
  .catch((error) => console.error("Auth persistence error:", error));

export const db = getFirestore(app);
