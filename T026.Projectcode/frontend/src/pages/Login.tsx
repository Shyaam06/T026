import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  AlertCircle,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { GoogleSignInButton } from '@/components/GoogleSignInButton'

export default function Login() {
  const { signIn, signInWithGoogle, user, loading: authLoading, isAdmin, roleLoading } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  useEffect(() => {
    if (!authLoading && !roleLoading && user) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    }
  }, [authLoading, roleLoading, user, isAdmin, navigate])

  async function handleGoogleSignIn() {
    setError(null)
    setGoogleLoading(true)
    const { error: oauthError } = await signInWithGoogle()
    if (oauthError) {
      setError(oauthError)
      setGoogleLoading(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)

    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)
    const { error: signInError, isAdmin: signedInAsAdmin } = await signIn(email, password)
    setLoading(false)

    if (signInError) {
      setError(signInError)
      return
    }
    navigate(signedInAsAdmin ? '/admin' : '/dashboard')
  }

  return (
    <div className="min-h-screen w-full bg-page font-sans selection:bg-primary selection:text-white grid grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between bg-obsidian text-white p-10 xl:p-14 border-r border-slate-800">
        <Link
          to="/"
          className="inline-flex items-center gap-3 w-fit rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary text-white">
            <Sparkles className="h-6 w-6" />
          </span>
          <span className="text-section-title font-semibold tracking-tight text-white">
            Lost&amp;Found <span className="text-indigo-300">AI</span>
          </span>
        </Link>

        <div className="max-w-xl space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-obsidian-card px-3.5 py-1 text-badge font-semibold text-indigo-200">
            AI-Powered Campus Recovery
          </span>
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.15]">
            Sign in to report, match, and recover belongings.
          </h1>
          <p className="text-ui-body font-normal text-slate-300 leading-relaxed">
            Access community lost and found posts, track automatic AI image and text matches, and
            verify claims securely.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 mb-2" />
              <p className="text-caption font-semibold text-white">Photo + Text AI</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Instant hybrid match scoring
              </p>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-indigo-300 mb-2" />
              <p className="text-caption font-semibold text-white">Community Feed</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Browse reports across accounts
              </p>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-cyan-300 mb-2" />
              <p className="text-caption font-semibold text-white">Verified Claims</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Safe ownership approval
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-caption font-normal text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Protected by Supabase Auth &amp; Row Level Security</span>
        </div>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-5 py-8 sm:px-10 lg:px-12 bg-surface">
        <div className="w-full max-w-md mx-auto">
          <Link
            to="/"
            className="flex lg:hidden items-center justify-center gap-2.5 font-bold text-ink-heading tracking-tight mb-6 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-section-title font-semibold leading-none text-ink-heading">
              Lost&amp;Found <span className="text-primary">AI</span>
            </span>
          </Link>

          <div>
            <h2 className="text-page-title font-bold text-ink-heading tracking-tight leading-tight">
              Sign in
            </h2>
            <p className="mt-1.5 text-ui-body font-medium text-ink-small">
              Continue with Google or enter your email and password.
            </p>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-lost-border bg-lost-bg p-3 text-caption font-normal text-lost-text">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-lost-text" />
              <span>{error}</span>
            </div>
          )}

          <div className="mt-6">
            <GoogleSignInButton
              onClick={handleGoogleSignIn}
              loading={googleLoading}
              disabled={loading}
            />
          </div>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center" aria-hidden="true">
              <div className="w-full border-t border-line" />
            </div>
            <div className="relative flex justify-center text-badge font-semibold uppercase tracking-wider">
              <span className="bg-surface px-3 text-ink-small">Or email &amp; password</span>
            </div>
          </div>

          <Card className="p-5 sm:p-6 bg-page border-line">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-badge font-semibold uppercase tracking-wider text-ink-heading mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-small" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    autoComplete="email"
                    required
                    className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface pl-10 pr-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-badge font-semibold uppercase tracking-wider text-ink-heading mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-small" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                    className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface pl-10 pr-12 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-1.5 top-0.5 min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-ink-small hover:text-ink-heading transition-colors cursor-pointer rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                size="lg"
                loading={loading}
                disabled={googleLoading}
                className="w-full"
                icon={<ArrowRight className="h-4 w-4" />}
              >
                Sign In
              </Button>
            </form>
          </Card>

          <p className="mt-5 text-center text-caption font-normal text-ink-small">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-primary hover:text-primary-hover">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
