import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase, fetchOwnProfile, type Profile } from './supabase'

type AuthState = {
  loading: boolean
  profile: Profile | null
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState>({ loading: true, profile: null, signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)

  async function refreshProfile() {
    const next = await fetchOwnProfile()
    setProfile(next)
    setLoading(false)
  }

  useEffect(() => {
    refreshProfile()
    const { data: sub } = supabase.auth.onAuthStateChange(() => {
      setLoading(true)
      refreshProfile()
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  async function signOut() {
    await supabase.auth.signOut()
    setProfile(null)
  }

  return <AuthContext.Provider value={{ loading, profile, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
