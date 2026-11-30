import {
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'
import type { AppData } from '../types'

// ---------------------------------------------------------------------------
// Firestore service — per-user data stored as a single document.
// Structure: users/{uid} → { ...AppData, updatedAt: timestamp }
// ---------------------------------------------------------------------------

function userDoc(uid: string) {
  return doc(db, 'users', uid)
}

/** Load user data from Firestore. Returns null if no document exists. */
export async function loadUserData(uid: string): Promise<AppData | null> {
  const snap = await getDoc(userDoc(uid))
  if (!snap.exists()) return null
  const data = snap.data()
  // Strip Firestore metadata fields
  const { updatedAt, createdAt, ...appData } = data
  return appData as AppData
}

/** Subscribe to live real-time updates for user data across devices. */
export function subscribeUserData(
  uid: string,
  onData: (data: AppData | null) => void,
  onError?: (err: unknown) => void,
): () => void {
  return onSnapshot(
    userDoc(uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null)
        return
      }
      const data = snap.data()
      const { updatedAt, createdAt, ...appData } = data
      onData(appData as AppData)
    },
    (err) => {
      console.error('[Fiscora] Firestore sync error:', err)
      if (onError) onError(err)
    },
  )
}

/** Clean object of undefined values before saving to Firestore. */
function sanitizeData(obj: unknown): unknown {
  return JSON.parse(
    JSON.stringify(obj, (_, v) => (v === undefined ? null : v)),
  )
}

/** Save user data to Firestore (full overwrite). */
export async function saveUserData(uid: string, data: AppData): Promise<void> {
  const clean = sanitizeData(data) as Record<string, unknown>
  await setDoc(userDoc(uid), {
    ...clean,
    updatedAt: serverTimestamp(),
  }, { merge: true })
}

/** Delete user data from Firestore. */
export async function deleteUserData(uid: string): Promise<void> {
  await deleteDoc(userDoc(uid))
}
