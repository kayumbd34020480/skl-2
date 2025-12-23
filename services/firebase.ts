
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDFgSLxqvIIO1F-JfeAsAF-a1BhjzwC0oQ",
  authDomain: "skl-tech-zone.firebaseapp.com",
  projectId: "skl-tech-zone",
  storageBucket: "skl-tech-zone.firebasestorage.app",
  messagingSenderId: "518818634740",
  appId: "1:518818634740:web:95fff6ab1be5a8cd9277a1",
  measurementId: "G-LM4Q764C4F"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const firestore = getFirestore(app);
