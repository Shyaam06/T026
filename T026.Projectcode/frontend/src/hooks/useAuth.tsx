import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/services/supabaseClient'
import { api } from '@/services/api'
import type { UserRole } from '@/types'

interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  isAdmin: boolean
  isBlocked: boolean
  roleLoading: boolean
  refreshRole: () => Promise<UserRole>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>
  signIn: (email: string, password: string) => Promise<{ error: string | null; isAdmin: boolean }>
  signInWithGoogle: () => Promise<{ error: string | null }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

async function ensureProfileExists(user: User) {
  const email = user.email ?? ''
  const rawName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    (email ? email.split('@')[0] : 'User')

  const { error } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      full_name: rawName,
      email,
    },
    { onConflict: 'id', ignoreDuplicates: true }
  )

  if (error) {
    console.warn('Could not auto-ensure profile row:', error.message)
  }
}

async function fetchRoleForToken(accessToken?: string, userId?: string): Promise<UserRole> {
  try {
    const res = await api.get<UserRole>(
      '/me/role',
      accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined
    )
    return {
      is_admin: Boolean(res.data?.is_admin),
      is_blocked: Boolean(res.data?.is_blocked),
    }
  } catch (err) {
    console.warn('Role check via /api/me/role failed, checking Supabase row directly:', err)
    if (userId) {
      const { data: adminRow } = await supabase
        .from('admins')
        .select('user_id')
        .eq('user_id', userId)
        .maybeSingle()
      const { data: profileRow } = await supabase
        .from('profiles')
        .select('is_blocked')
        .eq('id', userId)
        .maybeSingle()
      return {
        is_admin: Boolean(adminRow?.user_id),
        is_blocked: Boolean((profileRow as { is_blocked?: boolean } | null)?.is_blocked),
      }
    }
    return { is_admin: false, is_blocked: false }
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)
  const [isBlocked, setIsBlocked] = useState(false)
  const [roleLoading, setRoleLoading] = useState(true)

  const syncRole = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.access_token) {
      setIsAdmin(false)
      setIsBlocked(false)
      setRoleLoading(false)
      return { is_admin: false, is_blocked: false }
    }

    setRoleLoading(true)
    const role = await fetchRoleForToken(activeSession.access_token, activeSession.user?.id)
    setIsAdmin(role.is_admin)
    setIsBlocked(role.is_blocked)
    setRoleLoading(false)
    return role
  }, [])

  const refreshRole = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    return syncRole(data.session)
  }, [syncRole])

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      setSession(data.session)
      if (data.session?.user) {
        void ensureProfileExists(data.session.user)
        await syncRole(data.session)
      } else {
        setIsAdmin(false)
        setIsBlocked(false)
        setRoleLoading(false)
      }
      if (mounted) {
        setLoading(false)
      }
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession)
      if (event === 'SIGNED_IN' && newSession?.user) {
        void ensureProfileExists(newSession.user)
      }
      void syncRole(newSession)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [syncRole])

  async function signUp(email: string, password: string, fullName: string) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    if (error) return { error: error.message }

    // Create the profile row explicitly in case a DB trigger isn't set up yet.
    if (data.user) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        full_name: fullName,
        email,
      })
    }
    return { error: null }
  }

  async function signIn(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      return { error: error.message, isAdmin: false }
    }
    const role = await syncRole(data.session)
    return { error: null, isAdmin: role.is_admin }
  }

  async function signInWithGoogle() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    return { error: error ? error.message : null }
  }

  async function signOut() {
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        isAdmin,
        isBlocked,
        roleLoading,
        refreshRole,
        signUp,
        signIn,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
