
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Firebase JS SDK v7.20.0 and later, measurementId is optional

const firebaseConfig = {
    apiKey: "AIzaSyDehfEFGmCWFd1FlX_czhI2hVsEyDISCGU",
    authDomain: "solruf-demo.firebaseapp.com",
    projectId: "solruf-demo",
    storageBucket: "solruf-demo.firebasestorage.app",
    messagingSenderId: "643869839544",
    appId: "1:643869839544:web:76097f1a2b5515c143244d",
    measurementId: "G-46MDB933WR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Enable test mode for localhost - required for test phone numbers to work
if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    auth.settings.appVerificationDisabledForTesting = true;
}

// Helper to check if configured
export const isFirebaseConfigured = () => {
    return firebaseConfig.apiKey !== "YOUR_API_KEY_HERE" &&
        firebaseConfig.projectId !== "YOUR_PROJECT_ID";
};
