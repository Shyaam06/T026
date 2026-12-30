import { type ReactNode, useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Search,
  PackageSearch,
  ClipboardList,
  Sparkles,
  Bell,
  LogOut,
  Menu,
  X,
  User,
  ChevronDown,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import type { AppNotification } from '@/types'
import { api } from '@/services/api'
import { Button } from '@/components/ui/Button'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/report/lost', label: 'Report Lost', icon: Search },
  { to: '/report/found', label: 'Report Found', icon: PackageSearch },
  { to: '/my-items', label: 'My Reports', icon: ClipboardList },
]

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userDropdownOpen, setUserDropdownOpen] = useState(false)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!user) return
    let cancelled = false

    api
      .get<AppNotification[]>('/notifications')
      .then((res) => {
        if (!cancelled) {
          const unread = (res.data || []).filter((n) => !n.is_read).length
          setUnreadCount(unread)
        }
      })
      .catch(() => {
        // Non-fatal
      })

    return () => {
      cancelled = true
    }
  }, [user, location.pathname])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
    setUserDropdownOpen(false)
  }, [location.pathname])

  function requestSignOut() {
    setUserDropdownOpen(false)
    setMobileOpen(false)
    setSignOutConfirmOpen(true)
  }

  async function confirmSignOut() {
    setSigningOut(true)
    try {
      await signOut()
      navigate('/login')
    } finally {
      setSigningOut(false)
      setSignOutConfirmOpen(false)
    }
  }

  const userName =
    (user?.user_metadata?.full_name as string | undefined) ||
    (user?.user_metadata?.name as string | undefined) ||
    (user?.email ? user.email.split('@')[0] : 'User')
  const userInitial = (userName || user?.email || 'U').charAt(0).toUpperCase()
  const isNotificationsActive = location.pathname.startsWith('/notifications')
  const isProfileActive = location.pathname.startsWith('/profile')

  return (
    <div className="min-h-screen overflow-x-hidden bg-page text-ink-body flex flex-col font-sans selection:bg-primary selection:text-white">
      {/* Edge-to-edge Floating Header */}
      <header className="sticky top-0 z-40 bg-page/90 backdrop-blur-md border-b border-line/70">
        <div className="flex min-h-[76px] w-full items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link
            to="/dashboard"
            className="group flex shrink-0 items-center gap-2.5 font-bold text-ink-heading tracking-tight rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-xs group-hover:bg-primary-hover transition-colors">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-item-name font-semibold leading-none text-ink-heading flex items-center gap-1">
              Lost&amp;Found <span className="text-primary">AI</span>
            </span>
          </Link>

          {/* Center Floating Pill Navigation (Sample Reference Style) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-1 rounded-full bg-surface p-1.5 border border-line shadow-[0_1px_3px_rgba(15,23,42,0.04)]"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                item.to === '/dashboard'
                  ? location.pathname === '/dashboard'
                  : location.pathname.startsWith(item.to)

              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-ui-body font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? 'bg-obsidian text-white shadow-xs'
                      : 'text-ink-body hover:text-ink-heading hover:bg-page'
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 transition-colors ${
                      active ? 'text-white' : 'text-ink-small'
                    }`}
                  />
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* Right Controls: Circular Notification Bell + Pill Account Menu */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            {/* Circular Notification Bell */}
            <Link
              to="/notifications"
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-colors shadow-[0_1px_2px_rgba(15,23,42,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isNotificationsActive
                  ? 'bg-primary text-white border-primary'
                  : 'border-line bg-surface text-ink-heading hover:bg-slate-50'
              }`}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-badge font-semibold text-white ring-2 ring-surface">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            {/* Pill Account Dropdown */}
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setUserDropdownOpen((prev) => !prev)}
                aria-expanded={userDropdownOpen}
                className={`flex min-h-[44px] items-center gap-2.5 rounded-full border pl-1.5 pr-3.5 py-1 text-left transition-all shadow-[0_1px_2px_rgba(15,23,42,0.04)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  userDropdownOpen || isProfileActive
                    ? 'border-primary bg-surface ring-2 ring-primary/15'
                    : 'border-line bg-surface hover:border-slate-300'
                }`}
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-caption font-semibold text-white shrink-0">
                  {userInitial}
                </div>
                <div className="flex flex-col">
                  <span className="text-caption font-semibold text-ink-heading leading-tight max-w-[140px] truncate">
                    {userName}
                  </span>
                  <span className="text-badge font-semibold text-ink-small leading-tight max-w-[140px] truncate">
                    {user?.email}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-ink-small transition-transform duration-200 ${
                    userDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {userDropdownOpen && (
                <div className="absolute right-0 mt-2 w-60 origin-top-right rounded-[16px] border border-line bg-surface p-2 shadow-xl">
                  <div className="px-3 py-2 border-b border-line">
                    <p className="text-caption font-semibold text-ink-heading truncate">{userName}</p>
                    <p className="text-badge font-semibold text-ink-small truncate">{user?.email}</p>
                  </div>

                  <div className="pt-1.5 space-y-1">
                    <Link
                      to="/profile"
                      className="flex min-h-[44px] items-center gap-2.5 rounded-[10px] px-3 py-2 text-ui-body font-medium text-ink-body hover:bg-primary-light hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      onClick={() => setUserDropdownOpen(false)}
                    >
                      <User className="h-4 w-4 text-primary" />
                      View Profile
                    </Link>

                    <button
                      type="button"
                      onClick={requestSignOut}
                      className="flex w-full min-h-[44px] items-center gap-2.5 rounded-[10px] px-3 py-2 text-ui-body font-medium text-lost-text hover:bg-lost-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <LogOut className="h-4 w-4 text-lost-text" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Header Controls */}
          <div className="flex items-center gap-2 lg:hidden">
            <Link
              to="/notifications"
              className={`relative flex h-11 w-11 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isNotificationsActive
                  ? 'bg-primary text-white border-primary'
                  : 'border-line bg-surface text-ink-heading hover:bg-slate-50'
              }`}
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-badge font-semibold text-white ring-2 ring-surface">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink-heading hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Toggle Navigation Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="border-t border-line bg-surface px-4 py-4 lg:hidden">
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[16px] bg-page p-3 border border-line">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-ui-body font-semibold text-white">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <p className="text-caption font-semibold text-ink-heading truncate">{userName}</p>
                  <p className="text-badge font-semibold text-ink-small truncate">{user?.email}</p>
                </div>
              </div>
              <Link
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className="shrink-0 inline-flex min-h-[44px] items-center rounded-[10px] border border-line bg-surface px-3.5 text-ui-body font-medium text-ink-heading hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Profile
              </Link>
            </div>

            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.to === '/dashboard'
                    ? location.pathname === '/dashboard'
                    : location.pathname.startsWith(item.to)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex min-h-[44px] items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-ui-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? 'bg-obsidian text-white'
                        : 'text-ink-body hover:bg-page hover:text-ink-heading'
                    }`}
                  >
                    <item.icon
                      className={`h-4 w-4 ${active ? 'text-white' : 'text-ink-small'}`}
                    />
                    <span>{item.label}</span>
                  </Link>
                )
              })}

              <div className="border-t border-line my-2 pt-2">
                <button
                  type="button"
                  onClick={requestSignOut}
                  className="flex w-full min-h-[44px] items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-ui-body font-medium text-lost-text hover:bg-lost-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <LogOut className="h-4 w-4 text-lost-text" />
                  Sign Out
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content Area — Full Edge-to-Edge Width */}
      <main className="flex-1 w-full min-w-0 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-line bg-surface py-5 text-ink-small">
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-caption font-normal">
          <div className="flex items-center gap-2 font-semibold text-ink-heading">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Lost&amp;Found AI</span>
          </div>
          <div className="flex items-center gap-4 text-ink-small">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-found-text" />
              Secure Supabase Auth
            </span>
            <span className="hidden md:inline text-ink-small">•</span>
            <span>FastAPI Backend</span>
          </div>
        </div>
      </footer>

      {/* Sign Out Confirmation Modal */}
      {signOutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="signout-dialog-title"
        >
          <div className="w-full max-w-sm rounded-[16px] border border-line bg-surface p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-lost-bg border border-lost-border text-lost-text">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h2 id="signout-dialog-title" className="text-section-title font-semibold text-ink-heading">
                  Sign out?
                </h2>
                <p className="text-caption font-normal text-ink-small mt-0.5">
                  Are you sure you want to sign out of your account?
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <Button
                variant="outline"
                size="sm"
                disabled={signingOut}
                onClick={() => setSignOutConfirmOpen(false)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={signingOut}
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
  )
}
