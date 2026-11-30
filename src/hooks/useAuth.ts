import { useEffect, useState } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth } from '../lib/firebase'

export function useAuth() {
  const [user, setUser] = useState<User | null>(() => auth.currentUser)
  const [loading, setLoading] = useState(() => !auth.currentUser)

  useEffect(() => {
    let mounted = true

    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        if (mounted) {
          setUser(firebaseUser)
          setLoading(false)
        }
      },
      (err) => {
        console.error('[Fiscora] onAuthStateChanged error:', err)
        if (mounted) setLoading(false)
      }
    )

    // Safety fallback: maximum 1 second check on initial auth state
    const timer = setTimeout(() => {
      if (mounted) setLoading(false)
    }, 1000)

    return () => {
      mounted = false
      clearTimeout(timer)
      unsubscribe()
    }
  }, [])

  return { user, loading }
}
