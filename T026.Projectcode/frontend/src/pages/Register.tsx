import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  AlertCircle,
  CheckCircle2,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { GoogleSignInButton } from '@/components/GoogleSignInButton'

export default function Register() {
  const { signUp, signInWithGoogle, user, loading: authLoading, isAdmin, roleLoading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!authLoading && !roleLoading && user) {
      navigate(isAdmin ? '/admin' : '/dashboard', { replace: true })
    }
  }, [authLoading, roleLoading, user, isAdmin, navigate])

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  async function handleGoogleSignUp() {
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

    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all required fields.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    const { error: signUpError } = await signUp(email, password, fullName)
    setLoading(false)

    if (signUpError) {
      setError(signUpError)
      return
    }

    setSuccess(true)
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
            Create Your Account
          </span>
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight text-white leading-[1.15]">
            Join the Lost&amp;Found AI community in seconds.
          </h1>
          <p className="text-ui-body font-normal text-slate-300 leading-relaxed">
            Upload photos of lost or found belongings, receive instant AI match alerts, and confirm
            ownership safely.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 mb-2" />
              <p className="text-caption font-semibold text-white">Quick Reports</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Upload Lost or Found photos
              </p>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-indigo-300 mb-2" />
              <p className="text-caption font-semibold text-white">AI Match Alerts</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Automatic candidate notifications
              </p>
            </div>
            <div className="rounded-[12px] border border-white/10 bg-obsidian-card p-4">
              <CheckCircle2 className="h-5 w-5 text-cyan-300 mb-2" />
              <p className="text-caption font-semibold text-white">Safe Return</p>
              <p className="text-badge font-normal text-slate-300 mt-0.5">
                Proof checked before recovery
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-caption font-normal text-slate-300">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
          <span>Protected by Supabase Auth &amp; Row Level Security</span>
        </div>
      </div>

      {/* Right Sign-Up Form Panel */}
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

          {success ? (
            <Card className="text-center py-6 space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-found-bg border border-found-border text-found-text">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="text-section-title font-semibold text-ink-heading">Account Created</h2>
              <p className="text-caption font-normal text-ink-small leading-relaxed">
                Check your email for a confirmation link if required, or sign in right away.
              </p>
              <Button size="lg" className="w-full" onClick={() => navigate('/login')}>
                Continue to Sign In
              </Button>
            </Card>
          ) : (
            <>
              <div>
                <h2 className="text-page-title font-bold text-ink-heading tracking-tight leading-tight">
                  Create account
                </h2>
                <p className="mt-1.5 text-ui-body font-medium text-ink-small">
                  Sign up with Google or create your account below.
                </p>
              </div>

              {error && (
                <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-lost-border bg-lost-bg p-3 text-caption font-normal text-lost-text">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-lost-text" />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-5">
                <GoogleSignInButton
                  onClick={handleGoogleSignUp}
                  loading={googleLoading}
                  disabled={loading}
                />
              </div>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-line" />
                </div>
                <div className="relative flex justify-center text-badge font-semibold uppercase tracking-wider">
                  <span className="bg-surface px-3 text-ink-small">Or register with email</span>
                </div>
              </div>

              <Card className="p-5 sm:p-6 bg-page border-line">
                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <label className="block text-badge font-semibold uppercase tracking-wider text-ink-heading mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-small" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Jane Doe"
                        autoComplete="name"
                        required
                        className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface pl-10 pr-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      />
                    </div>
                  </div>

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
                        placeholder="At least 6 characters"
                        autoComplete="new-password"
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

                  <div>
                    <label className="block text-badge font-semibold uppercase tracking-wider text-ink-heading mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-ink-small" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        autoComplete="new-password"
                        required
                        className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface pl-10 pr-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                      />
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
                    Create Account
                  </Button>
                </form>
              </Card>

              <p className="mt-5 text-center text-caption font-normal text-ink-small">
                Already have an account?{' '}
                <Link to="/login" className="font-semibold text-primary hover:text-primary-hover">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
