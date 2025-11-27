// frontend/src/firebase.js
import { initializeApp } from "firebase/app";
// CAMBIAMOS ANALYTICS POR AUTH
import { getAuth, GoogleAuthProvider } from "firebase/auth";

//CONFIGURACIÓN REAL
const firebaseConfig = {
  apiKey: "AIzaSyBAe9pngbzUwEZYL6DydjI3RFZU78sqYoc",
  authDomain: "kingburger-auth.firebaseapp.com",
  projectId: "kingburger-auth",
  storageBucket: "kingburger-auth.firebasestorage.app",
  messagingSenderId: "926432372966",
  appId: "1:926432372966:web:8a30f6b5358ea037a1b327",
  measurementId: "G-T42K38MVF8"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

//EXPORTAMOS LA AUTH Y EL PROVIDER
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();