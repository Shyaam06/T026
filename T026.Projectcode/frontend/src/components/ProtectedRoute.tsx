import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading, isAdmin, roleLoading } = useAuth()

  if (loading || (user && roleLoading)) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-3 bg-page">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
        <p className="text-caption font-normal text-ink-small">Loading account workspace...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (isAdmin) {
    return <Navigate to="/admin" replace />
  }

  return <>{children}</>
}
