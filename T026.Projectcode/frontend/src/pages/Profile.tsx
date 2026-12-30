import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  User,
  Mail,
  ShieldCheck,
  Calendar,
  LogOut,
  CheckCircle,
  Search,
  PackageSearch,
  Shield,
  AlertCircle,
  Edit3,
  CheckCircle2,
  Phone,
  Loader2,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { useAuth } from '@/hooks/useAuth'
import { api } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Skeleton } from '@/components/ui/Skeleton'
import type { DashboardStats, Profile as ProfileType } from '@/types'

export default function Profile() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const [profile, setProfile] = useState<ProfileType | null>(null)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const [isEditing, setIsEditing] = useState(false)
  const [fullNameInput, setFullNameInput] = useState('')
  const [phoneInput, setPhoneInput] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.allSettled([
      api.get<ProfileType>('/auth/me'),
      api.get<DashboardStats>('/dashboard/stats'),
    ]).then(([profileRes, statsRes]) => {
      if (!cancelled) {
        if (profileRes.status === 'fulfilled') {
          const prof = profileRes.value.data
          setProfile(prof)
          setFullNameInput(prof.full_name || '')
          setPhoneInput(prof.phone || '')
        } else {
          setError(profileRes.reason?.message || 'Could not load profile details.')
        }
        if (statsRes.status === 'fulfilled') {
          setStats(statsRes.value.data)
        }
        setLoading(false)
      }
    })

    return () => {
      cancelled = true
    }
  }, [])

  function handleStartEditing() {
    setFullNameInput(
      profile?.full_name ||
        (user?.user_metadata?.full_name as string | undefined) ||
        (user?.user_metadata?.name as string | undefined) ||
        ''
    )
    setPhoneInput(profile?.phone || '')
    setEditError(null)
    setIsEditing(true)
  }

  function handleCancelEditing() {
    setIsEditing(false)
    setEditError(null)
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault()
    if (!fullNameInput.trim()) {
      setEditError('Full name cannot be empty.')
      return
    }

    setSavingProfile(true)
    setEditError(null)
    try {
      const res = await api.patch<ProfileType>('/auth/me', {
        full_name: fullNameInput.trim(),
        phone: phoneInput.trim() || null,
      })
      setProfile(res.data)
      setIsEditing(false)
      setSuccessMsg('Profile updated successfully!')
      setTimeout(() => setSuccessMsg(null), 4000)
    } catch (err: any) {
      setEditError(err?.message || 'Failed to update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function confirmSignOut() {
    await signOut()
    navigate('/login')
  }

  const userName =
    profile?.full_name ||
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : 'Member')
  const userInitial = (userName || user?.email || 'U').charAt(0).toUpperCase()

  return (
    <AppLayout>
      <div className="w-full space-y-8 pb-12">
        {/* Header */}
        <div className="border-b border-line pb-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-badge font-semibold uppercase tracking-wider text-primary">
              Account Management
            </span>
            <span className="text-ink-small">•</span>
            <span className="text-caption font-normal text-ink-small">Security &amp; Preferences</span>
          </div>
          <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading leading-tight">
            User Profile
          </h1>
          <p className="mt-1 text-ui-body font-medium text-ink-small">
            View your authenticated identity, security credentials, and activity metrics.
          </p>
        </div>

        {/* Success Banner */}
        {successMsg && (
          <div className="flex items-start gap-3 rounded-[16px] border border-found-border bg-found-bg p-4 text-ui-body text-found-text">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-found-text mt-0.5" />
            <div>
              <p className="font-semibold">Success</p>
              <p className="text-caption font-normal text-found-text mt-0.5">{successMsg}</p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Unable to load complete profile data</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Profile Card Showcase */}
        <Card>
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-[16px] bg-primary text-page-title font-bold text-white ring-4 ring-primary-light">
              {userInitial}
              <span className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full bg-found-text ring-2 ring-surface" />
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-section-title font-semibold text-ink-heading">{userName}</h2>
                <Badge variant="success" size="sm" dot>
                  Verified User
                </Badge>
              </div>

              <p className="text-ui-body font-medium text-ink-small flex items-center gap-2 break-all">
                <Mail className="h-4 w-4 text-ink-small shrink-0" />
                {user?.email}
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3 text-caption font-normal text-ink-small">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-found-text" />
                  Supabase RLS Protected
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-ink-small" />
                  Joined {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Recently'}
                </span>
              </div>
            </div>

            <div className="shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSignOutConfirmOpen(true)}
                className="text-lost-text border-lost-border hover:bg-lost-bg"
                icon={<LogOut className="h-4 w-4 text-lost-text" />}
              >
                Sign Out
              </Button>
            </div>
          </div>
        </Card>

        {/* Activity Summary Grid */}
        <div>
          <h2 className="text-section-title font-semibold text-ink-heading mb-4">
            Activity Summary
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <div className="flex items-center justify-between text-caption font-normal text-ink-small">
                <span>Lost Reports</span>
                <Search className="h-4 w-4 text-lost-text" />
              </div>
              <p className="mt-2 text-card-num font-bold text-ink-heading tabular-nums">
                {loading ? <Skeleton className="h-9 w-12" /> : stats?.total_lost ?? 0}
              </p>
              <p className="text-caption font-normal text-ink-small mt-1">Belongings being tracked</p>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-caption font-normal text-ink-small">
                <span>Found Reports</span>
                <PackageSearch className="h-4 w-4 text-found-text" />
              </div>
              <p className="mt-2 text-card-num font-bold text-ink-heading tabular-nums">
                {loading ? <Skeleton className="h-9 w-12" /> : stats?.total_found ?? 0}
              </p>
              <p className="text-caption font-normal text-ink-small mt-1">Items turned in for recovery</p>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-caption font-normal text-ink-small">
                <span>Recovered Items</span>
                <CheckCircle className="h-4 w-4 text-recovered-text" />
              </div>
              <p className="mt-2 text-card-num font-bold text-ink-heading tabular-nums">
                {loading ? <Skeleton className="h-9 w-12" /> : stats?.recovered_items ?? 0}
              </p>
              <p className="text-caption font-normal text-ink-small mt-1">Successfully returned</p>
            </Card>
          </div>
        </div>

        {/* Account Details & Security Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {/* Editable Contact Details */}
          <Card className="flex flex-col justify-between min-w-0">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-section-title font-semibold text-ink-heading flex items-center gap-2">
                  <User className="h-5 w-5 text-primary" />
                  Profile Details
                </h2>

                {!isEditing && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleStartEditing}
                    icon={<Edit3 className="h-4 w-4 text-primary" />}
                  >
                    Edit Profile
                  </Button>
                )}
              </div>

              {editError && (
                <div className="mb-4 flex items-center gap-2 rounded-[10px] bg-lost-bg p-3 text-caption font-normal text-lost-text border border-lost-border">
                  <AlertCircle className="h-4 w-4 shrink-0 text-lost-text" />
                  <span>{editError}</span>
                </div>
              )}

              {isEditing ? (
                <form onSubmit={handleSaveProfile} className="space-y-4">
                  <div>
                    <label className="text-caption font-normal font-semibold text-ink-heading block mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={fullNameInput}
                      onChange={(e) => setFullNameInput(e.target.value)}
                      placeholder="Your full name"
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                      required
                    />
                  </div>

                  <div>
                    <label className="text-caption font-normal font-semibold text-ink-heading block mb-1.5">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. +1 555-0199"
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="text-caption font-normal text-ink-small block mb-1.5">
                      Email Address (Auth Protected)
                    </label>
                    <input
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-page px-3.5 py-2.5 text-ui-body font-medium text-ink-small cursor-not-allowed"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-line">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleCancelEditing}
                      disabled={savingProfile}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={savingProfile}
                      icon={
                        savingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : undefined
                      }
                    >
                      {savingProfile ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div>
                    <span className="text-caption font-normal text-ink-small block mb-0.5">Full Name</span>
                    <p className="text-item-name font-semibold text-ink-heading">{userName}</p>
                  </div>

                  <div>
                    <span className="text-caption font-normal text-ink-small flex items-center gap-1.5 mb-0.5">
                      <Phone className="h-3.5 w-3.5 text-ink-small" />
                      Phone Number
                    </span>
                    <p className="text-item-name font-semibold text-ink-heading">
                      {profile?.phone || <span className="text-ink-small font-normal">Not provided</span>}
                    </p>
                  </div>

                  <div>
                    <span className="text-caption font-normal text-ink-small block mb-0.5">Email Address</span>
                    <p className="text-item-name font-semibold text-ink-heading break-all">{user?.email}</p>
                  </div>

                  <div>
                    <span className="text-caption font-normal text-ink-small block mb-1">User UUID</span>
                    <p className="font-mono text-caption font-normal text-ink-body bg-page p-2.5 rounded-[10px] border border-line truncate">
                      {user?.id}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Security & Authentication */}
          <Card className="min-w-0">
            <h2 className="text-section-title font-semibold text-ink-heading mb-4 flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              Security &amp; Encryption
            </h2>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3 p-3.5 rounded-[10px] bg-page border border-line">
                <div className="min-w-0">
                  <p className="text-ui-body font-medium text-ink-heading">Token Verification</p>
                  <p className="text-caption font-normal text-ink-small">Supabase Auth JWKS / ES256</p>
                </div>
                <Badge variant="success" size="sm">
                  Active
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5 rounded-[10px] bg-page border border-line">
                <div className="min-w-0">
                  <p className="text-ui-body font-medium text-ink-heading">Storage Protection</p>
                  <p className="text-caption font-normal text-ink-small">RLS item-images bucket</p>
                </div>
                <Badge variant="success" size="sm">
                  Enforced
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-3 p-3.5 rounded-[10px] bg-page border border-line">
                <div className="min-w-0">
                  <p className="text-ui-body font-medium text-ink-heading">API Connection</p>
                  <p className="text-caption font-normal text-ink-small">Bearer Token Auth</p>
                </div>
                <Badge variant="success" size="sm">
                  Healthy
                </Badge>
              </div>
            </div>
          </Card>
        </div>

        {/* Sign Out Confirmation Modal */}
        {signOutConfirmOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm rounded-[16px] border border-line bg-surface p-6 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-lost-bg border border-lost-border text-lost-text">
                  <LogOut className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-section-title font-semibold text-ink-heading">Sign out?</h2>
                  <p className="text-caption font-normal text-ink-small mt-0.5">
                    Are you sure you want to sign out of your account?
                  </p>
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSignOutConfirmOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={confirmSignOut}
                  icon={<LogOut className="h-4 w-4" />}
                >
                  Yes, Sign Out
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
