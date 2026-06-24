import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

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
export const db = getFirestore(app);
