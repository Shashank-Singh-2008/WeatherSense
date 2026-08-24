/**
 * ============================================================================
 * WeatherSense AI — Google Firebase Backend Integration Module
 * ============================================================================
 * 
 * This module connects WeatherSense to Google Firebase services:
 *  - Firebase Authentication (Anonymous & Persistent User Sessions)
 *  - Cloud Firestore (Live Chat History, User Preferences, Saved Alerts)
 *  - Firebase Analytics (Meteorological Interaction Tracking)
 * 
 * ----------------------------------------------------------------------------
 * 📍 WHERE TO PASTE YOUR FIREBASE CONFIGURATION:
 * ----------------------------------------------------------------------------
 * 1. Go to Google Firebase Console: https://console.firebase.google.com/
 * 2. Select or create your Firebase project (e.g., "WeatherSense").
 * 3. In Project Settings under "Your apps", click the Web icon (</>) to register a Web App.
 * 4. Copy the `firebaseConfig` object given by Firebase and PASTE it below
 *    in the `firebaseConfig` object (Lines 35 - 43).
 * ----------------------------------------------------------------------------
 */

// Official Firebase v10 Modular SDK (Browser Native ES Modules — No Bundler Required)
import { initializeApp, getApps, getApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  serverTimestamp, 
  doc, 
  setDoc, 
  getDoc 
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged 
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

/* ============================================================================
 * ⬇️ PASTE YOUR FIREBASE NPM / SDK CONFIGURATION HERE ⬇️
 * ============================================================================ */
export const firebaseConfig = {
  apiKey: "AIzaSyBAbNFiXpQAaROMigxIokVnJq07wwHSr4c",
  authDomain: "weather-sense-ai.firebaseapp.com",
  projectId: "weather-sense-ai",
  storageBucket: "weather-sense-ai.firebasestorage.app",
  messagingSenderId: "561123367571",
  appId: "1:561123367571:web:26641c007eeb1718650b66",
  measurementId: "G-143CLDS56T"
};
/* ============================================================================
 * ⬆️ END OF FIREBASE CONFIGURATION ⬆️
 * ============================================================================ */

let app = null;
let db = null;
let auth = null;
let currentUser = null;
let isFirebaseReady = false;

/**
 * Check if the user has provided valid Firebase credentials
 */
export function isConfigured() {
  return (
    firebaseConfig.apiKey &&
    firebaseConfig.apiKey !== "YOUR_API_KEY_HERE" &&
    firebaseConfig.projectId &&
    firebaseConfig.projectId !== "YOUR_PROJECT_ID"
  );
}

/**
 * Initialize Google Firebase and authenticate anonymously
 */
export async function initFirebase() {
  if (!isConfigured()) {
    console.info(
      '🌦️ [WeatherSense Firebase Notice]: Firebase credentials not yet configured in js/firebaseConfig.js. Running with local offline storage fallback.'
    );
    return false;
  }

  try {
    if (!getApps().length) {
      app = initializeApp(firebaseConfig);
    } else {
      app = getApp();
    }

    db = getFirestore(app);
    auth = getAuth(app);

    // Sign in anonymously to establish persistent user session
    await new Promise((resolve) => {
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          currentUser = user;
          isFirebaseReady = true;
          console.log('✅ [Firebase Auth]: Logged in as session UID:', user.uid);
          resolve(user);
        } else {
          try {
            const userCredential = await signInAnonymously(auth);
            currentUser = userCredential.user;
            isFirebaseReady = true;
            console.log('✅ [Firebase Auth]: Anonymous session created UID:', currentUser.uid);
            resolve(currentUser);
          } catch (authErr) {
            console.warn('⚠️ [Firebase Auth Warning]:', authErr.message);
            resolve(null);
          }
        }
      });
    });

    return true;
  } catch (error) {
    console.error('❌ [Firebase Init Error]:', error);
    return false;
  }
}

/**
 * Save chat message to Cloud Firestore
 */
export async function saveChatMessageToFirestore(role, text, metadata = {}) {
  if (!isFirebaseReady || !db || !currentUser) {
    // Fallback to localStorage
    saveToLocalChatHistory(role, text, metadata);
    return;
  }

  try {
    const userChatRef = collection(db, 'users', currentUser.uid, 'chat_history');
    await addDoc(userChatRef, {
      role,
      text,
      metadata,
      timestamp: serverTimestamp(),
      clientTimestamp: new Date().toISOString()
    });
  } catch (err) {
    console.warn('⚠️ [Firestore Save Error]:', err.message);
    saveToLocalChatHistory(role, text, metadata);
  }
}

/**
 * Load recent chat history from Cloud Firestore
 */
export async function loadRecentChatHistory(maxMessages = 20) {
  if (!isFirebaseReady || !db || !currentUser) {
    return loadFromLocalChatHistory();
  }

  try {
    const userChatRef = collection(db, 'users', currentUser.uid, 'chat_history');
    const q = query(userChatRef, orderBy('timestamp', 'asc'), limit(maxMessages));
    const querySnapshot = await getDocs(q);
    
    const messages = [];
    querySnapshot.forEach((docSnap) => {
      messages.push({ id: docSnap.id, ...docSnap.data() });
    });
    return messages;
  } catch (err) {
    console.warn('⚠️ [Firestore Load Error]:', err.message);
    return loadFromLocalChatHistory();
  }
}

/**
 * Save user preferences (temperature unit, location, persona) to Cloud Firestore
 */
export async function saveUserPreferencesToFirestore(preferences) {
  if (!isFirebaseReady || !db || !currentUser) {
    localStorage.setItem('ws_user_preferences', JSON.stringify(preferences));
    return;
  }

  try {
    const userDocRef = doc(db, 'users', currentUser.uid);
    await setDoc(userDocRef, {
      preferences,
      updatedAt: serverTimestamp()
    }, { merge: true });
  } catch (err) {
    console.warn('⚠️ [Firestore Preferences Save Error]:', err.message);
    localStorage.setItem('ws_user_preferences', JSON.stringify(preferences));
  }
}

/**
 * Load user preferences from Cloud Firestore
 */
export async function loadUserPreferencesFromFirestore() {
  if (!isFirebaseReady || !db || !currentUser) {
    const stored = localStorage.getItem('ws_user_preferences');
    return stored ? JSON.parse(stored) : null;
  }

  try {
    const userDocRef = doc(db, 'users', currentUser.uid);
    const docSnap = await getDoc(userDocRef);
    if (docSnap.exists()) {
      return docSnap.data().preferences || null;
    }
  } catch (err) {
    console.warn('⚠️ [Firestore Preferences Load Error]:', err.message);
  }
  
  const stored = localStorage.getItem('ws_user_preferences');
  return stored ? JSON.parse(stored) : null;
}

/**
 * Local Storage Fallback Helpers
 */
function saveToLocalChatHistory(role, text, metadata) {
  try {
    const history = JSON.parse(localStorage.getItem('ws_local_chat_history') || '[]');
    history.push({ role, text, metadata, timestamp: new Date().toISOString() });
    if (history.length > 50) history.shift();
    localStorage.setItem('ws_local_chat_history', JSON.stringify(history));
  } catch (e) {}
}

function loadFromLocalChatHistory() {
  try {
    return JSON.parse(localStorage.getItem('ws_local_chat_history') || '[]');
  } catch (e) {
    return [];
  }
}
