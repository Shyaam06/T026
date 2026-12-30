import { type ReactNode, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Package,
  ClipboardCheck,
  BarChart3,
  ScrollText,
  Sparkles,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { to: '/admin/users', label: 'Users', icon: Users, exact: false },
  { to: '/admin/items', label: 'Items', icon: Package, exact: false },
  { to: '/admin/claims', label: 'Claims', icon: ClipboardCheck, exact: false },
  { to: '/admin/insights', label: 'Insights', icon: BarChart3, exact: false },
  { to: '/admin/logs', label: 'Activity Log', icon: ScrollText, exact: false },
]

export function AdminLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [signOutConfirmOpen, setSignOutConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const adminName =
    (user?.user_metadata?.full_name as string | undefined) ||
    user?.email?.split('@')[0] ||
    'Administrator'
  const adminInitial = adminName.charAt(0).toUpperCase() || 'A'

  function isNavActive(to: string, exact: boolean) {
    if (exact) return location.pathname === to
    return location.pathname === to || location.pathname.startsWith(`${to}/`)
  }

  async function confirmSignOut() {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
    setSignOutConfirmOpen(false)
    navigate('/login')
  }

  function renderNavLinks(onSelect?: () => void) {
    return (
      <nav aria-label="Admin navigation" className="flex flex-col gap-1.5">
        {ADMIN_NAV.map((item) => {
          const active = isNavActive(item.to, item.exact)
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onSelect}
              className={`flex min-h-[44px] items-center gap-3 rounded-[10px] px-3.5 py-2.5 text-ui-body font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                active
                  ? 'bg-primary text-white shadow-xs'
                  : 'text-ink-body hover:bg-page hover:text-ink-heading'
              }`}
            >
              <item.icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-ink-small'}`} />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>
    )
  }

  return (
    <div className="min-h-screen bg-page text-ink-body flex flex-col lg:flex-row font-sans overflow-x-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col border-r border-line bg-surface sticky top-0 h-screen">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5 shrink-0">
          <Link
            to="/admin"
            className="flex items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-w-0"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
              <Sparkles className="h-4.5 w-4.5" />
            </span>
            <span className="text-item-name font-semibold tracking-tight text-ink-heading truncate">
              Lost&amp;Found <span className="text-primary">AI</span>
            </span>
          </Link>
          <Badge variant="primary" size="sm">
            Admin
          </Badge>
        </div>

        <div className="flex-1 overflow-y-auto px-3.5 py-5">
          <p className="px-3 mb-2 text-badge font-semibold uppercase tracking-wider text-ink-small">
            Moderation Menu
          </p>
          {renderNavLinks()}
        </div>

        <div className="border-t border-line p-4 bg-surface shrink-0">
          <div className="flex items-center justify-between gap-2.5 rounded-[12px] border border-line bg-page px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-caption font-semibold text-white">
                {adminInitial}
              </div>
              <div className="min-w-0">
                <p className="text-caption font-semibold text-ink-heading truncate">{adminName}</p>
                <p className="text-badge font-semibold text-ink-small truncate">{user?.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSignOutConfirmOpen(true)}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-lost-text hover:bg-lost-bg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface lg:hidden">
        <div className="flex h-16 items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin navigation menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-line bg-surface text-ink-heading hover:bg-page cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/admin" className="flex items-center gap-2 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-primary text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="text-item-name font-semibold text-ink-heading truncate">
                Lost&amp;Found
              </span>
            </Link>
            <Badge variant="primary" size="sm">
              Admin
            </Badge>
          </div>

          <button
            type="button"
            onClick={() => setSignOutConfirmOpen(true)}
            aria-label="Sign out"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[10px] border border-lost-border bg-lost-bg px-3 text-caption font-semibold text-lost-text hover:bg-rose-100 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/45 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface border-r border-line h-full shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-primary text-white">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <span className="text-item-name font-semibold text-ink-heading">Admin Menu</span>
                <Badge variant="primary" size="sm">
                  Admin
                </Badge>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close admin menu"
                className="flex h-11 w-11 items-center justify-center rounded-[10px] text-ink-small hover:bg-page hover:text-ink-heading cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-3.5 py-4">
              {renderNavLinks(() => setMobileOpen(false))}
            </div>

            <div className="border-t border-line p-4">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false)
                  setSignOutConfirmOpen(true)
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] border border-lost-border bg-lost-bg px-3.5 text-ui-body font-medium text-lost-text hover:bg-rose-100 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 w-full min-w-0 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>

      {/* Sign Out Confirmation Modal */}
      {signOutConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-signout-title"
        >
          <div className="w-full max-w-sm rounded-[16px] border border-line bg-surface p-6 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-lost-bg border border-lost-border text-lost-text">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h2 id="admin-signout-title" className="text-section-title font-semibold text-ink-heading">
                  Sign out?
                </h2>
                <p className="text-caption font-normal text-ink-small mt-0.5">
                  Are you sure you want to leave the admin dashboard?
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
                onClick={() => void confirmSignOut()}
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
