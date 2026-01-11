
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase configuration - these are safe to expose in client-side code
// For additional security, you can use environment variables in your build system
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDehfEFGmCWFd1FlX_czhI2hVsEyDISCGU",
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "solruf-demo.firebaseapp.com",
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "solruf-demo",
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "solruf-demo.firebasestorage.app",
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "643869839544",
    appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:643869839544:web:76097f1a2b5515c143244d",
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-46MDB933WR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Enable test mode ONLY for localhost development with test phone numbers
// This should NEVER be true in production
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    auth.settings.appVerificationDisabledForTesting = true;
}

// Helper to check if configured
export const isFirebaseConfigured = () => {
    return Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);
};
