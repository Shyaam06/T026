import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import {
  Sparkles,
  ArrowLeft,
  AlertCircle,
  ImageOff,
  MapPin,
  Calendar,
  Eye,
  Inbox,
  RefreshCw,
  Camera,
  FileText,
  Clock,
  Check,
  X,
  ShieldCheck,
  Send,
  CheckCircle2,
  Loader2,
  Info,
  User as UserIcon,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { api } from '@/services/api'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { MatchStatusBadge, ReportTypeBadge, StatusBadge } from '@/components/StatusBadge'
import { Skeleton } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { Badge } from '@/components/ui/Badge'
import type { Item, Match, MatchingConfig } from '@/types'

export default function Matches() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [targetItem, setTargetItem] = useState<Item | null>(null)
  const [matches, setMatches] = useState<Match[]>([])
  const [matchingConfig, setMatchingConfig] = useState<MatchingConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [recalculating, setRecalculating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successBanner, setSuccessBanner] = useState<string | null>(null)

  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null)

  const [claimingItem, setClaimingItem] = useState<Item | null>(null)
  const [submittingClaim, setSubmittingClaim] = useState(false)
  const [claimError, setClaimError] = useState<string | null>(null)
  const [claimSuccess, setClaimSuccess] = useState(false)
  const [claimForm, setClaimForm] = useState({
    uniqueMarks: '',
    contents: '',
    timeLocation: '',
    additionalNotes: '',
  })

  useEffect(() => {
    if (!id) {
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)
    setError(null)

    Promise.allSettled([
      api.get<Item>(`/items/${id}`),
      api.get<Match[]>(`/matching/item/${id}`),
      api.get<MatchingConfig>('/matching/config'),
    ])
      .then(([itemRes, matchRes, configRes]) => {
        if (!cancelled) {
          if (itemRes.status === 'fulfilled') {
            setTargetItem(itemRes.value.data)
          } else {
            setError(itemRes.reason?.message || 'Item not found.')
          }

          if (matchRes.status === 'fulfilled') {
            setMatches(matchRes.value.data || [])
          }

          if (configRes.status === 'fulfilled') {
            setMatchingConfig(configRes.value.data)
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleRecalculate() {
    if (!id) return
    setRecalculating(true)
    setError(null)
    try {
      const res = await api.post<Match[]>(`/matching/recalculate/${id}`)
      setMatches(res.data || [])
      setSuccessBanner('Matches successfully recalculated!')
      setTimeout(() => setSuccessBanner(null), 4000)
    } catch (err: any) {
      setError(err?.message || 'Failed to recalculate matches.')
    } finally {
      setRecalculating(false)
    }
  }

  async function handleConfirmMatch(matchId: string) {
    setActionInProgressId(matchId)
    setError(null)
    try {
      const res = await api.patch<Match>(`/matching/${matchId}/confirm`)
      setMatches((prev) =>
        prev.map((m) =>
          m.id === matchId
            ? { ...m, match_status: 'CONFIRMED', matched_item: res.data.matched_item || m.matched_item }
            : m
        )
      )
      if (targetItem) {
        setTargetItem({ ...targetItem, status: 'MATCHED' })
      }
      setSuccessBanner('Match confirmed! Item status has been set to Matched.')
      setTimeout(() => setSuccessBanner(null), 4000)
    } catch (err: any) {
      setError(err?.message || 'Could not confirm match.')
    } finally {
      setActionInProgressId(null)
    }
  }

  async function handleRejectMatch(matchId: string) {
    setActionInProgressId(matchId)
    setError(null)
    try {
      await api.patch<Match>(`/matching/${matchId}/reject`)
      setMatches((prev) =>
        prev.map((m) => (m.id === matchId ? { ...m, match_status: 'REJECTED' } : m))
      )
      setSuccessBanner('Match rejected.')
      setTimeout(() => setSuccessBanner(null), 3000)
    } catch (err: any) {
      setError(err?.message || 'Could not reject match.')
    } finally {
      setActionInProgressId(null)
    }
  }

  function openClaimModal(candidateItem: Item) {
    setClaimingItem(candidateItem)
    setClaimError(null)
    setClaimSuccess(false)
    setClaimForm({
      uniqueMarks: '',
      contents: '',
      timeLocation: '',
      additionalNotes: '',
    })
  }

  function closeClaimModal() {
    setClaimingItem(null)
    setClaimError(null)
    setClaimSuccess(false)
  }

  async function handleSubmitClaim(e: React.FormEvent) {
    e.preventDefault()
    if (!claimingItem) return

    const verificationSummary = [
      claimForm.uniqueMarks.trim() && `Unique Features/Marks: ${claimForm.uniqueMarks.trim()}`,
      claimForm.contents.trim() && `Contents/Accessories: ${claimForm.contents.trim()}`,
      claimForm.timeLocation.trim() && `Time & Specific Location: ${claimForm.timeLocation.trim()}`,
      claimForm.additionalNotes.trim() && `Additional Verification: ${claimForm.additionalNotes.trim()}`,
    ]
      .filter(Boolean)
      .join('\n\n')

    if (!verificationSummary.trim()) {
      setClaimError('Please provide at least one verification detail to prove ownership.')
      return
    }

    setSubmittingClaim(true)
    setClaimError(null)

    try {
      await api.post('/claims', {
        item_id: claimingItem.id,
        verification_details: verificationSummary,
      })
      setClaimSuccess(true)
      setTimeout(() => {
        closeClaimModal()
        setSuccessBanner('Ownership verification claim submitted! The reporter will review your details.')
        setTimeout(() => setSuccessBanner(null), 5000)
      }, 1500)
    } catch (err: any) {
      setClaimError(err?.message || 'Failed to submit ownership claim.')
    } finally {
      setSubmittingClaim(false)
    }
  }

  const strongThreshold = matchingConfig?.match_threshold_strong ?? 80
  const possibleThreshold = matchingConfig?.match_threshold_possible ?? 60

  function getScoreBadgeColor(score: number) {
    if (score >= strongThreshold) return 'bg-found-bg text-found-text border-found-border'
    if (score >= possibleThreshold) return 'bg-primary-light text-primary border-indigo-200'
    return 'bg-amber-50 text-amber-800 border-amber-200'
  }

  return (
    <AppLayout>
      <div className="w-full space-y-6 pt-2 pb-12">
        {/* Header with breadcrumb spacing */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line pb-6">
          <div className="min-w-0">
            <div className="mb-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => navigate(-1)}
                className="-ml-2"
                icon={<ArrowLeft className="h-4 w-4" />}
              >
                Back to Reports
              </Button>
            </div>
            <p className="text-badge font-semibold uppercase tracking-wider text-primary">
              AI Multi-Modal Hub
            </p>
            <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading leading-tight">
              Item Match Results
            </h1>
            <p className="mt-1 text-ui-body font-medium text-ink-small">
              Multi-modal similarity matches computed using CLIP Vision + NLP semantics + spatio-temporal decay.
            </p>
          </div>

          {targetItem && (
            <Button
              variant="outline"
              size="md"
              onClick={handleRecalculate}
              disabled={recalculating}
              className="shrink-0"
              icon={
                <RefreshCw
                  className={`h-4 w-4 text-primary ${
                    recalculating ? 'animate-spin' : ''
                  }`}
                />
              }
            >
              {recalculating ? 'Scanning Database...' : 'Recalculate Matches'}
            </Button>
          )}
        </div>

        {/* Success Banner */}
        {successBanner && (
          <div className="flex items-start gap-3 rounded-[16px] border border-found-border bg-found-bg p-4 text-ui-body text-found-text">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-found-text mt-0.5" />
            <div>
              <p className="font-semibold">Success</p>
              <p className="text-caption font-normal text-found-text mt-0.5">{successBanner}</p>
            </div>
          </div>
        )}

        {/* Global Error Banner */}
        {error && (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Unable to process matching request</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Dynamic Match Category Legend Bar */}
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-ui-body font-medium text-ink-heading">
              <Info className="h-4 w-4 text-primary shrink-0" />
              <span>Match Confidence Legend</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-found-bg px-3 py-1 border border-found-border text-found-text text-badge font-semibold">
                <span className="h-2 w-2 rounded-full bg-found-text" />
                Strong Match (≥{strongThreshold}%)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-light px-3 py-1 border border-indigo-200 text-primary text-badge font-semibold">
                <span className="h-2 w-2 rounded-full bg-primary" />
                Possible Match ({possibleThreshold}–{strongThreshold - 1}%)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 border border-amber-200 text-amber-800 text-badge font-semibold">
                <span className="h-2 w-2 rounded-full bg-amber-600" />
                Low Match (&lt;{possibleThreshold}%)
              </span>
            </div>
          </div>
        </Card>

        {/* Loading State */}
        {loading ? (
          <div className="space-y-6">
            <Skeleton className="h-28 w-full rounded-[16px]" />
            <Skeleton className="h-64 w-full rounded-[16px]" />
            <Skeleton className="h-64 w-full rounded-[16px]" />
          </div>
        ) : targetItem ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* Target Item Overview Card (Left 4 cols) */}
            <div className="lg:col-span-4 space-y-4 min-w-0">
              <Card>
                <div className="flex flex-col gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-line bg-page">
                      {targetItem.image_url ? (
                        <img
                          src={targetItem.image_url}
                          alt={targetItem.item_name}
                          className="h-14 w-14 object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center text-ink-small">
                          <ImageOff className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h2 className="text-item-name font-semibold text-ink-heading">
                        {targetItem.item_name}
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <ReportTypeBadge reportType={targetItem.report_type} />
                        <StatusBadge status={targetItem.status} size="sm" />
                        <Badge variant="default" size="sm">
                          {targetItem.category}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <p className="text-ui-body font-medium text-ink-body leading-relaxed">
                    {targetItem.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-caption font-normal text-ink-small border-t border-line pt-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-ink-small" />
                      {targetItem.location}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-ink-small" />
                      {new Date(targetItem.date_reported).toLocaleDateString()}
                    </span>
                  </div>

                  <Link to={`/items/${targetItem.id}`} className="block">
                    <Button variant="outline" size="sm" className="w-full" icon={<Eye className="h-4 w-4" />}>
                      View Item
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>

            {/* Matches Section (Right 8 cols) */}
            <div className="lg:col-span-8 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <h2 className="text-section-title font-semibold text-ink-heading">
                    Matched Candidates ({matches.length})
                  </h2>
                </div>
                <span className="text-caption font-normal text-ink-small">
                  Ranked by 4-factor hybrid confidence
                </span>
              </div>

              {matches.length > 0 ? (
                <div className="grid gap-5">
                  {matches.map((match) => {
                    const candidate = match.matched_item
                    const isProcessing = actionInProgressId === match.id
                    const isConfirmed = match.match_status === 'CONFIRMED'
                    const isRejected = match.match_status === 'REJECTED'
                    const isPotential = match.match_status === 'POTENTIAL'
                    const canClaim =
                      candidate &&
                      (isConfirmed || match.final_score >= strongThreshold)

                    return (
                      <Card
                        key={match.id}
                        className={
                          isConfirmed
                            ? 'border-found-border bg-found-bg/40'
                            : isRejected
                            ? 'border-line bg-page opacity-85'
                            : 'hover:border-slate-300'
                        }
                      >
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
                          {/* Candidate Left: 56px Thumbnail & Info */}
                          <div className="flex items-start gap-4 min-w-0 flex-1">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border border-line bg-page">
                              {candidate?.image_url ? (
                                <img
                                  src={candidate.image_url}
                                  alt={candidate.item_name}
                                  className="h-14 w-14 object-cover"
                                />
                              ) : (
                                <div className="flex h-14 w-14 items-center justify-center text-ink-small">
                                  <ImageOff className="h-5 w-5" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-item-name font-semibold text-ink-heading">
                                  {candidate?.item_name || 'Matched Item'}
                                </h3>
                                {candidate && <ReportTypeBadge reportType={candidate.report_type} />}
                                {candidate && <StatusBadge status={candidate.status} size="sm" />}
                                <MatchStatusBadge status={match.match_status} />
                              </div>
                              <p className="text-ui-body font-medium text-ink-body line-clamp-2 leading-relaxed">
                                {candidate?.description || 'No description provided.'}
                              </p>
                              <div className="flex flex-wrap items-center gap-3 text-caption font-normal text-ink-small pt-1">
                                <span className="flex items-center gap-1 font-medium text-ink-body">
                                  <UserIcon className="h-3.5 w-3.5 text-primary" />
                                  Uploaded by {candidate?.reporter_name || 'Community Member'}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-ink-small" />
                                  {candidate?.location || 'Unknown Location'}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3.5 w-3.5 text-ink-small" />
                                  {candidate?.date_reported
                                    ? new Date(candidate.date_reported).toLocaleDateString()
                                    : 'N/A'}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Overall Score Badge */}
                          <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                            <div
                              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] border text-ui-body font-semibold ${getScoreBadgeColor(
                                match.final_score
                              )}`}
                            >
                              <Sparkles className="h-4 w-4" />
                              <span>{match.final_score}% Match</span>
                            </div>
                            <span className="text-badge font-semibold text-ink-small uppercase tracking-wider">
                              {match.final_score >= strongThreshold
                                ? 'Strong Match'
                                : match.final_score >= possibleThreshold
                                ? 'Possible Match'
                                : 'Low Match'}
                            </span>
                          </div>
                        </div>

                        {/* Multi-Modal Breakdown Progress Bars */}
                        <div className="mt-5 pt-4 border-t border-line grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                          <div
                            className="rounded-[10px] bg-page p-3 border border-line"
                            title="CLIP ViT-B/32 vision embedding cosine similarity (45% weight)"
                          >
                            <div className="flex items-center justify-between text-ink-body mb-2">
                              <span className="flex items-center gap-1.5 text-badge font-semibold">
                                <Camera className="h-3.5 w-3.5 text-primary" /> Vision (45%)
                              </span>
                              <span className="text-caption font-semibold text-ink-heading">
                                {match.image_similarity}%
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-line overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.min(100, match.image_similarity)}%` }}
                              />
                            </div>
                          </div>

                          <div
                            className="rounded-[10px] bg-page p-3 border border-line"
                            title="SBERT all-MiniLM-L6-v2 text embedding cosine similarity (35% weight)"
                          >
                            <div className="flex items-center justify-between text-ink-body mb-2">
                              <span className="flex items-center gap-1.5 text-badge font-semibold">
                                <FileText className="h-3.5 w-3.5 text-primary" /> Text (35%)
                              </span>
                              <span className="text-caption font-semibold text-ink-heading">{match.text_similarity}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-line overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${Math.min(100, match.text_similarity)}%` }}
                              />
                            </div>
                          </div>

                          <div
                            className="rounded-[10px] bg-page p-3 border border-line"
                            title="Token set fuzzy string similarity (10% weight)"
                          >
                            <div className="flex items-center justify-between text-ink-body mb-2">
                              <span className="flex items-center gap-1.5 text-badge font-semibold">
                                <MapPin className="h-3.5 w-3.5 text-recovered-text" /> Location (10%)
                              </span>
                              <span className="text-caption font-semibold text-ink-heading">
                                {match.location_similarity}%
                              </span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-line overflow-hidden">
                              <div
                                className="h-full rounded-full bg-recovered-text"
                                style={{ width: `${Math.min(100, match.location_similarity)}%` }}
                              />
                            </div>
                          </div>

                          <div
                            className="rounded-[10px] bg-page p-3 border border-line"
                            title="Exponential temporal proximity decay (10% weight)"
                          >
                            <div className="flex items-center justify-between text-ink-body mb-2">
                              <span className="flex items-center gap-1.5 text-badge font-semibold">
                                <Clock className="h-3.5 w-3.5 text-found-text" /> Date (10%)
                              </span>
                              <span className="text-caption font-semibold text-ink-heading">{match.date_similarity}%</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-line overflow-hidden">
                              <div
                                className="h-full rounded-full bg-found-text"
                                style={{ width: `${Math.min(100, match.date_similarity)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Match Actions & Controls */}
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-line">
                          <div className="flex flex-wrap items-center gap-2.5">
                            {candidate && (
                              <Link to={`/items/${candidate.id}`}>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  icon={<Eye className="h-4 w-4" />}
                                >
                                  View Details
                                </Button>
                              </Link>
                            )}

                            {canClaim && (
                              <Button
                                variant="secondary"
                                size="sm"
                                onClick={() => openClaimModal(candidate)}
                                icon={<ShieldCheck className="h-4 w-4 text-primary" />}
                              >
                                Claim this item
                              </Button>
                            )}
                          </div>

                          {isPotential && (
                            <div className="flex flex-wrap items-center gap-2.5">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isProcessing}
                                onClick={() => handleRejectMatch(match.id)}
                                className="text-lost-text border-lost-border hover:bg-lost-bg"
                                icon={<X className="h-4 w-4" />}
                              >
                                Not a match
                              </Button>

                              <Button
                                variant="found"
                                size="sm"
                                disabled={isProcessing}
                                onClick={() => handleConfirmMatch(match.id)}
                                icon={
                                  isProcessing ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Check className="h-4 w-4" />
                                  )
                                }
                              >
                                {isProcessing ? 'Updating...' : 'This is mine'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </Card>
                    )
                  })}
                </div>
              ) : (
                <Card className="text-center">
                  <div className="flex flex-col items-center justify-center py-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-page text-ink-small mb-3 border border-line">
                      <Inbox className="h-6 w-6" />
                    </div>
                    <h3 className="text-item-name font-semibold text-ink-heading">
                      No matches found for this item yet
                    </h3>
                    <p className="mt-1.5 text-caption font-normal text-ink-small max-w-sm leading-relaxed">
                      As complementary{' '}
                      {targetItem.report_type === 'LOST' ? 'found' : 'lost'} items are reported,
                      AI-generated matches will appear here automatically.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleRecalculate}
                        disabled={recalculating}
                        icon={
                          <RefreshCw
                            className={`h-4 w-4 ${recalculating ? 'animate-spin' : ''}`}
                          />
                        }
                      >
                        {recalculating ? 'Recalculating...' : 'Scan For Matches'}
                      </Button>
                      <Link to="/my-items">
                        <Button variant="ghost" size="sm">
                          Back to My Reports
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          </div>
        ) : (
          <EmptyState
            icon={<Sparkles className="h-7 w-7 text-primary" />}
            title="Select an Item to View Matches"
            description="Go to My Reports and click on any reported item to inspect its matching candidates."
            action={
              <Link to="/my-items">
                <Button size="md">Go to My Reports</Button>
              </Link>
            }
          />
        )}

        {/* Ownership Claim Modal */}
        {claimingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
            <div className="relative w-full max-w-lg rounded-[16px] border border-line bg-surface p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-primary-light text-primary border border-indigo-200">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-section-title font-semibold text-ink-heading">
                      Verify Ownership Claim
                    </h3>
                    <p className="text-caption font-normal text-ink-small truncate">
                      Claiming: {claimingItem.item_name}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeClaimModal}
                  aria-label="Close modal"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-[10px] text-ink-small hover:bg-page hover:text-ink-heading transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <p className="text-caption font-normal text-ink-body leading-relaxed bg-page p-3.5 rounded-[10px] border border-line">
                To protect rightful owners, please specify non-public identifying details. The item reporter will review your submission before releasing the item.
              </p>

              {claimError && (
                <div className="flex items-center gap-2 rounded-[10px] bg-lost-bg p-3 text-caption font-normal text-lost-text border border-lost-border">
                  <AlertCircle className="h-4 w-4 shrink-0 text-lost-text" />
                  <span>{claimError}</span>
                </div>
              )}

              {claimSuccess ? (
                <div className="flex flex-col items-center justify-center py-6 text-center space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-found-text" />
                  <p className="text-item-name font-semibold text-ink-heading">Claim Submitted Successfully!</p>
                  <p className="text-caption font-normal text-ink-small">The reporter has been notified to verify your claim.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmitClaim} className="space-y-4">
                  <div>
                    <label className="block text-caption font-normal font-semibold text-ink-heading mb-1.5">
                      1. Unique Marks, Engravings, or Serial Numbers
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Scratches on bottom, blue sticker, engraving initials..."
                      value={claimForm.uniqueMarks}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, uniqueMarks: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-normal font-semibold text-ink-heading mb-1.5">
                      2. Contents or Internal Items
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. 3 keys on ring, USB drive inside pocket, student ID card name..."
                      value={claimForm.contents}
                      onChange={(e) => setClaimForm({ ...claimForm, contents: e.target.value })}
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-normal font-semibold text-ink-heading mb-1.5">
                      3. Approximate Time &amp; Specific Spot Lost/Found
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Around 2:30 PM near 2nd floor library bench..."
                      value={claimForm.timeLocation}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, timeLocation: e.target.value })
                      }
                      className="w-full min-h-[44px] rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-caption font-normal font-semibold text-ink-heading mb-1.5">
                      4. Additional Verification Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Any additional notes or preferred contact info..."
                      value={claimForm.additionalNotes}
                      onChange={(e) =>
                        setClaimForm({ ...claimForm, additionalNotes: e.target.value })
                      }
                      className="w-full rounded-[10px] border border-line bg-surface px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-3 border-t border-line">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={closeClaimModal}
                      disabled={submittingClaim}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      variant="primary"
                      size="sm"
                      disabled={submittingClaim}
                      icon={
                        submittingClaim ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )
                      }
                    >
                      {submittingClaim ? 'Submitting Claim...' : 'Submit Claim'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
