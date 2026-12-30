import { Link } from 'react-router-dom'
import {
  Sparkles,
  ArrowRight,
  Camera,
  FileText,
  MapPin,
  ShieldCheck,
  Search,
  PackageSearch,
  CheckCircle2,
  Cpu,
  ChevronRight,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Card } from '@/components/ui/Card'
import { useAuth } from '@/hooks/useAuth'

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'Report Item',
    description: 'Upload a photo, category, location, and date in seconds.',
    icon: Camera,
    color: 'bg-primary-light text-primary border-indigo-200',
  },
  {
    step: '02',
    title: 'AI Indexing',
    description: 'Extracts visual embeddings, text semantics, and location signals.',
    icon: Cpu,
    color: 'bg-primary-light text-primary border-indigo-200',
  },
  {
    step: '03',
    title: 'Smart Matching',
    description: 'Cross-references lost and found reports automatically.',
    icon: Sparkles,
    color: 'bg-recovered-bg text-recovered-text border-cyan-200',
  },
  {
    step: '04',
    title: 'Verified Return',
    description: 'Confirm ownership proof securely before marking items recovered.',
    icon: CheckCircle2,
    color: 'bg-found-bg text-found-text border-found-border',
  },
]

export default function Landing() {
  const { user, isAdmin, loading, roleLoading } = useAuth()

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-page text-ink-body font-sans selection:bg-primary selection:text-white">
      {/* Full-Width Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="flex min-h-[72px] w-full items-center justify-between px-4 py-2 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-primary text-white">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="text-item-name font-semibold tracking-tight text-ink-heading leading-none">
              Lost&amp;Found <span className="text-primary">AI</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!loading && !roleLoading && user ? (
              <Link to={isAdmin ? '/admin' : '/dashboard'}>
                <Button size="sm" icon={<ArrowRight className="h-4 w-4" />}>
                  {isAdmin ? 'Admin Console' : 'Dashboard'}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm" icon={<ArrowRight className="h-4 w-4" />}>
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Full-Width Bento Workspace */}
      <main className="flex-1 w-full px-4 py-6 sm:px-6 lg:px-8 flex flex-col justify-between gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Left Hero Bento Card (7 cols) */}
          <Card className="lg:col-span-7 flex flex-col justify-between gap-6 p-6 sm:p-8">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-primary-light px-3.5 py-1 text-badge font-semibold text-primary">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Intelligent Multi-Modal Recovery</span>
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-ink-heading sm:text-5xl leading-[1.1]">
                Lost something?{' '}
                <span className="text-primary block sm:inline">Let&apos;s help you find it.</span>
              </h1>

              <p className="text-ui-body sm:text-lg text-ink-body leading-relaxed font-medium max-w-3xl">
                Report lost or found belongings with a photo and description. Our AI pipeline matches
                visual features, text meaning, campus location, and dates to reunite items with their
                rightful owners.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link to={user ? (isAdmin ? '/admin' : '/report/lost') : '/login'} className="sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto"
                    icon={<Search className="h-5 w-5" />}
                  >
                    Report Lost Item
                  </Button>
                </Link>

                <Link to={user ? (isAdmin ? '/admin' : '/report/found') : '/login'} className="sm:w-auto">
                  <Button
                    variant="found"
                    size="lg"
                    className="w-full sm:w-auto"
                    icon={<PackageSearch className="h-5 w-5 text-found-text" />}
                  >
                    Report Found Item
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 border-t border-line pt-5">
              <div className="flex items-center gap-2.5 text-caption font-medium text-ink-body">
                <Camera className="h-4 w-4 text-primary shrink-0" />
                <span>CLIP Vision Matching</span>
              </div>
              <div className="flex items-center gap-2.5 text-caption font-medium text-ink-body">
                <FileText className="h-4 w-4 text-primary shrink-0" />
                <span>Semantic Text Scoring</span>
              </div>
              <div className="flex items-center gap-2.5 text-caption font-medium text-ink-body">
                <MapPin className="h-4 w-4 text-primary shrink-0" />
                <span>Location &amp; Ownership Proof</span>
              </div>
            </div>
          </Card>

          {/* Right Platform Overview Bento Card (5 cols) */}
          <Card className="lg:col-span-5 flex flex-col justify-between gap-4 p-6">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-found-text animate-pulse" />
                <span className="text-section-title font-semibold text-ink-heading">
                  Platform Overview
                </span>
              </div>
              <Badge variant="primary" size="sm">
                Active System
              </Badge>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3 rounded-[12px] border border-lost-border bg-lost-bg p-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface text-lost-text border border-lost-border shrink-0">
                  <Search className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-item-name font-semibold text-ink-heading">
                    Report Lost Belongings
                  </p>
                  <p className="text-caption font-normal text-ink-small mt-0.5">
                    File instant reports with photos, category, and location.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[12px] border border-found-border bg-found-bg p-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface text-found-text border border-found-border shrink-0">
                  <PackageSearch className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-item-name font-semibold text-ink-heading">
                    Turn in Found Items
                  </p>
                  <p className="text-caption font-normal text-ink-small mt-0.5">
                    Help reunite items with their rightful owners safely and quickly.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-[12px] border border-indigo-200 bg-primary-light p-3.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-surface text-primary border border-indigo-200 shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-item-name font-semibold text-ink-heading">
                    Multi-Modal Matching
                  </p>
                  <p className="text-caption font-normal text-ink-small mt-0.5">
                    Cross-references visual features, descriptions, and timestamps.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between text-caption font-normal text-ink-small border-t border-line">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-found-text" />
                Authenticated &amp; Encrypted
              </span>
              <Link
                to={user ? (isAdmin ? '/admin' : '/dashboard') : '/login'}
                className="font-semibold text-primary hover:text-primary-hover flex items-center gap-0.5"
              >
                {user ? (isAdmin ? 'Open Admin Console' : 'Open Dashboard') : 'Sign in now'}
                <ChevronRight className="h-4 w-4" />
              </Link>
            </div>
          </Card>
        </div>

        {/* Full-Width 4-Step Pipeline Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => (
            <Card key={item.step} hover className="flex flex-col justify-between group bg-surface p-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-[10px] border ${item.color}`}
                  >
                    <item.icon className="h-5 w-5" />
                  </span>
                  <span className="text-section-title font-semibold text-ink-small group-hover:text-primary transition-colors">
                    {item.step}
                  </span>
                </div>
                <h2 className="text-item-name font-semibold text-ink-heading">{item.title}</h2>
                <p className="mt-1 text-caption font-normal text-ink-body leading-relaxed">
                  {item.description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </main>

      {/* Full-Width Footer */}
      <footer className="border-t border-line bg-surface py-5 text-ink-small">
        <div className="flex flex-col sm:flex-row w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 text-caption font-normal">
          <div className="flex items-center gap-2 font-semibold text-ink-heading">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>Lost&amp;Found AI</span>
          </div>
          <div className="flex items-center gap-4 text-ink-small">
            <span>Google SSO &amp; Supabase Auth</span>
            <span>•</span>
            <span>FastAPI &amp; AI Matching</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
