import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCs7PH6U6GIzJVlZ49MY2NoVmnDkURs5tk",
  authDomain: "linklore-v1.firebaseapp.com",
  projectId: "linklore-v1",
  storageBucket: "linklore-v1.firebasestorage.app",
  messagingSenderId: "91415121884",
  appId: "1:91415121884:web:fc5cb5ca8a4114ac398919"
};

// Auth lives in `./firebaseAuth` — importing it here would put ~90kB of
// `firebase/auth` (reCAPTCHA and all) into the storefront bundle for a feature
// only the three React.lazy admin routes use. Nothing on the storefront's
// *static* import graph may reach this module either: the two catalog reads go
// through `lib/firestoreRest.js` (plain fetch, no SDK) and the single order
// write dynamically imports this file via `lib/ordersStore.js`. A static import
// from anywhere on the storefront would hoist the whole SDK back into the entry
// chunk, silently undoing the split.
export const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
