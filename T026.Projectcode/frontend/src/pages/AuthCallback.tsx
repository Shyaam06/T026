import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Loader2, Sparkles } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/services/supabaseClient'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'

function getOAuthErrorFromUrl(): string | null {
  const searchParams = new URLSearchParams(window.location.search)
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  return (
    searchParams.get('error_description') ||
    hashParams.get('error_description') ||
    searchParams.get('error') ||
    hashParams.get('error')
  )
}

export default function AuthCallback() {
  const { user, loading, isAdmin, roleLoading, refreshRole } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(() => getOAuthErrorFromUrl())

  useEffect(() => {
    if (error) return

    const searchParams = new URLSearchParams(window.location.search)
    const code = searchParams.get('code')

    if (code) {
      supabase.auth
        .exchangeCodeForSession(code)
        .then(({ error: exchangeError }) => {
          if (exchangeError) {
            setError(exchangeError.message)
          }
        })
    }
  }, [error])

  useEffect(() => {
    if (error || loading) return

    if (user) {
      if (!roleLoading) {
        navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
      }
      return
    }

    const timer = setTimeout(() => {
      supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
        if (sessionError) {
          setError(sessionError.message)
        } else if (data.session) {
          const role = await refreshRole()
          navigate(role.is_admin ? '/admin' : '/dashboard', { replace: true })
        } else {
          setError('Could not complete Google sign-in. Please try again.')
        }
      })
    }, 1200)

    return () => clearTimeout(timer)
  }, [user, loading, isAdmin, roleLoading, refreshRole, error, navigate])

  return (
    <div className="min-h-screen bg-page flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-sans">
      <div className="sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="flex items-center justify-center gap-2.5 font-bold text-ink-heading tracking-tight mb-8">
          <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary text-white">
            <Sparkles className="h-6 w-6" />
          </span>
          <span className="text-section-title font-semibold leading-none text-ink-heading">
            Lost&amp;Found <span className="text-primary">AI</span>
          </span>
        </div>

        <Card className="text-center">
          {error ? (
            <div className="space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-lost-bg border border-lost-border text-lost-text">
                <AlertCircle className="h-6 w-6" />
              </div>
              <h1 className="text-section-title font-semibold text-ink-heading">Google Sign-In Failed</h1>
              <p className="text-caption font-normal text-lost-text leading-relaxed">{error}</p>
              <Link to="/login" className="block pt-2">
                <Button size="md" className="w-full">
                  Back to Sign In
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3 py-4">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
              <h1 className="text-section-title font-semibold text-ink-heading">Completing sign-in...</h1>
              <p className="text-caption font-normal text-ink-small">
                Verifying your Google account and loading your dashboard.
              </p>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
