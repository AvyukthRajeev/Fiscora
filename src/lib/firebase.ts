import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// Use the current hosting domain as authDomain when deployed on Firebase Hosting.
// This ensures the OAuth popup is same-origin (fiscora-students.web.app/__/auth/handler)
// which completely prevents cross-origin postMessage and storage blocking in modern browsers.
const authDomain =
  typeof window !== 'undefined' && window.location.hostname.endsWith('web.app')
    ? window.location.hostname
    : (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'fiscora-b40f8.firebaseapp.com')

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
