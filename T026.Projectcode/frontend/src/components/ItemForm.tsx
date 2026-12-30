import {
  useRef,
  useState,
  useEffect,
  type ChangeEvent,
  type FormEvent,
  type DragEvent,
} from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  X,
  UploadCloud,
  MapPin,
  Calendar,
  Sparkles,
  Smartphone,
  Watch,
  FileText,
  Glasses,
  Shirt,
  BookOpen,
  Key,
  Briefcase,
  Layers,
  Eye,
  RefreshCw,
} from 'lucide-react'
import { AppLayout } from '@/layouts/AppLayout'
import { api } from '@/services/api'
import { useAuth } from '@/hooks/useAuth'
import { uploadItemImage } from '@/utils/imageUpload'
import {
  ITEM_CATEGORIES,
  MAX_IMAGE_SIZE_MB,
  isFormValid,
  validateItemForm,
  type ItemFormErrors,
  type ItemFormValues,
} from '@/utils/itemValidation'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ReportTypeBadge } from '@/components/StatusBadge'
import type { Item, ItemCategory, ReportType } from '@/types'

function emptyValues(): ItemFormValues {
  return {
    item_name: '',
    category: '',
    description: '',
    location: '',
    date_reported: new Date().toISOString().slice(0, 10),
    imageFile: null,
  }
}

const CATEGORY_ICONS: Record<ItemCategory, typeof Smartphone> = {
  Electronics: Smartphone,
  'Personal Items': Watch,
  Documents: FileText,
  Accessories: Glasses,
  Clothing: Shirt,
  Books: BookOpen,
  Keys: Key,
  Bags: Briefcase,
  Other: Layers,
}

interface ItemFormProps {
  reportType: ReportType
}

type SubmitStage = 'idle' | 'uploading' | 'saving'

export function ItemForm({ reportType }: ItemFormProps) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [values, setValues] = useState<ItemFormValues>(emptyValues)
  const [errors, setErrors] = useState<ItemFormErrors>({})
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [stage, setStage] = useState<SubmitStage>('idle')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [success, setSuccess] = useState<Item | null>(null)

  const isLost = reportType === 'LOST'
  const busy = stage !== 'idle'

  useEffect(() => {
    setErrors({})
    setSubmitError(null)
    setSuccess(null)
  }, [reportType])

  function updateField<K extends keyof ItemFormValues>(key: K, value: ItemFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    processFile(file)
  }

  function processFile(file: File | null) {
    if (!file) return
    updateField('imageFile', file)
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(URL.createObjectURL(file))
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    if (!busy) setIsDragging(true)
  }

  function handleDragLeave(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    if (busy) return

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      processFile(files[0])
    }
  }

  function clearImage() {
    updateField('imageFile', null)
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function resetForm() {
    setValues(emptyValues())
    setErrors({})
    setSubmitError(null)
    if (imagePreview) URL.revokeObjectURL(imagePreview)
    setImagePreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitError(null)

    const validationErrors = validateItemForm(values)
    setErrors(validationErrors)
    if (!isFormValid(validationErrors) || !user || !values.imageFile) return

    try {
      setStage('uploading')
      const imageUrl = await uploadItemImage(values.imageFile, user.id, reportType)

      setStage('saving')
      const res = await api.post<Item>('/items', {
        report_type: reportType,
        item_name: values.item_name.trim(),
        category: values.category,
        description: values.description.trim(),
        location: values.location.trim(),
        date_reported: values.date_reported,
        image_url: imageUrl,
      })

      setSuccess(res.data)
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setStage('idle')
    }
  }

  if (success) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-xl py-8">
          <Card className="border-found-border text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[10px] bg-found-bg text-found-text border border-found-border">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h2 className="mt-4 text-page-title font-bold tracking-tight text-ink-heading">
              {isLost ? 'Lost Item' : 'Found Item'} Registered
            </h2>
            <p className="mt-2 text-ui-body font-medium text-ink-small max-w-md mx-auto">
              <span className="font-semibold text-ink-heading">"{success.item_name}"</span> has been saved and indexed for AI matching.
            </p>

            {/* Summary Preview */}
            <div className="mt-6 rounded-[16px] border border-line bg-page p-4 text-left flex items-center gap-4">
              {success.image_url && (
                <img
                  src={success.image_url}
                  alt={success.item_name}
                  className="h-14 w-14 shrink-0 rounded-[10px] object-cover border border-line"
                />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-item-name font-semibold text-ink-heading truncate">
                    {success.item_name}
                  </span>
                  <ReportTypeBadge reportType={success.report_type} />
                </div>
                <p className="text-caption font-normal text-ink-small mt-1">
                  {success.category} • {success.location}
                </p>
              </div>
            </div>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-2.5">
              <Button
                onClick={() => navigate(`/matches/${success.id}`)}
                className="w-full sm:w-auto"
                icon={<Sparkles className="h-4 w-4" />}
              >
                Check AI Matches
              </Button>
              <Button
                variant="outline"
                onClick={() => navigate(`/items/${success.id}`)}
                className="w-full sm:w-auto"
                icon={<Eye className="h-4 w-4" />}
              >
                View Details
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setSuccess(null)
                  resetForm()
                }}
                className="w-full sm:w-auto"
              >
                Report Another
              </Button>
            </div>
          </Card>
        </div>
      </AppLayout>
    )
  }

  return (
    <AppLayout>
      <div className="w-full pb-12 space-y-6">
        {/* Header + Report Type Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-line pb-5">
          <div>
            <p
              className={`text-badge font-semibold uppercase tracking-wider ${
                isLost ? 'text-lost-text' : 'text-found-text'
              }`}
            >
              {isLost ? 'Lost Item Report' : 'Found Item Report'}
            </p>
            <h1 className="mt-1 text-page-title font-bold tracking-tight text-ink-heading leading-tight">
              Report {isLost ? 'a Lost' : 'a Found'} Item
            </h1>
            <p className="mt-1 text-ui-body font-medium text-ink-small">
              {isLost
                ? 'Add clear item details and a photo so our AI can alert you on matching found reports.'
                : 'Log the item you found so the rightful owner can recognize and claim it.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
            <Button
              type="button"
              variant={isLost ? 'primary' : 'outline'}
              disabled={busy}
              onClick={() => navigate('/report/lost')}
            >
              Report Lost
            </Button>
            <Button
              type="button"
              variant={!isLost ? 'found' : 'outline'}
              disabled={busy}
              onClick={() => navigate('/report/found')}
            >
              Report Found
            </Button>
          </div>
        </div>

        {/* Submit Error */}
        {submitError && (
          <div className="flex items-start gap-3 rounded-[16px] border border-lost-border bg-lost-bg p-4 text-ui-body text-lost-text">
            <AlertCircle className="h-5 w-5 shrink-0 text-lost-text mt-0.5" />
            <div>
              <p className="font-semibold">Could not submit report</p>
              <p className="text-caption font-normal text-lost-text mt-0.5">{submitError}</p>
            </div>
          </div>
        )}

        {/* Balanced 2-Column Form Layout */}
        <form onSubmit={handleSubmit} noValidate className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Left Column (5 cols): Photo Upload + Tips */}
          <div className="lg:col-span-5 space-y-4 min-w-0">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider">
                  Item Photo <span className="text-lost-text">*</span>
                </label>
                <span className="text-badge font-semibold text-ink-small">
                  JPG, PNG, WebP • Max {MAX_IMAGE_SIZE_MB}MB
                </span>
              </div>

              {imagePreview ? (
                <div className="space-y-3">
                  <div className="relative group overflow-hidden rounded-[10px] border border-line bg-page">
                    <img
                      src={imagePreview}
                      alt="Uploaded preview"
                      className="h-60 w-full object-cover"
                    />
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={busy}
                        className="min-h-[44px] rounded-[10px] bg-surface/95 px-3 text-ui-body font-medium text-ink-heading border border-line shadow-sm hover:bg-surface cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={clearImage}
                        disabled={busy}
                        className="min-h-[44px] min-w-[44px] rounded-[10px] bg-surface/95 text-ink-body border border-line shadow-sm hover:text-lost-text hover:bg-surface cursor-pointer inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        aria-label="Remove image"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {values.imageFile && (
                    <div className="flex items-center justify-between gap-2 text-caption font-normal text-ink-small px-1">
                      <span className="truncate font-medium min-w-0 flex-1">
                        {values.imageFile.name}
                      </span>
                      <span className="text-ink-small shrink-0">
                        {(values.imageFile.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`flex h-60 flex-col items-center justify-center rounded-[10px] border-2 border-dashed p-6 text-center cursor-pointer transition-all ${
                    isDragging
                      ? 'border-primary bg-primary-light'
                      : 'border-line bg-page hover:border-primary hover:bg-primary-light/50'
                  } ${errors.imageFile ? 'border-lost-text bg-lost-bg/50' : ''}`}
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-primary-light text-primary mb-3 border border-indigo-200">
                    <UploadCloud className="h-5 w-5" />
                  </div>
                  <p className="text-ui-body font-medium text-ink-heading">
                    Click to upload or drag &amp; drop
                  </p>
                  <p className="mt-1 text-caption font-normal text-ink-small max-w-xs">
                    A clear photo boosts visual AI matching accuracy
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {errors.imageFile && (
                <p className="mt-2 text-caption font-normal text-lost-text flex items-center gap-1">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {errors.imageFile}
                </p>
              )}
            </Card>

            {/* Minimalist AI Matching Tips */}
            <Card className="bg-primary-light border-indigo-200 shadow-none">
              <div className="flex items-center gap-2 text-badge font-semibold text-primary uppercase tracking-wider mb-2">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Tips for better matches</span>
              </div>
              <ul className="space-y-1.5 text-caption font-normal text-ink-body">
                <li>• Mention color, brand, stickers, or unique scratches</li>
                <li>• Use specific campus spots (e.g. "A Block Ground Floor")</li>
                <li>• Avoid blurry backgrounds when photographing small items</li>
              </ul>
            </Card>
          </div>

          {/* Right Column (7 cols): Item Details */}
          <Card className="lg:col-span-7 space-y-5 min-w-0">
            {/* Item Name */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider">
                  Item Name <span className="text-lost-text">*</span>
                </label>
                <span className="text-badge font-semibold text-ink-small">{values.item_name.length}/100</span>
              </div>
              <input
                type="text"
                value={values.item_name}
                onChange={(e) => updateField('item_name', e.target.value)}
                disabled={busy}
                placeholder="e.g. Golden Parker Pen, Black Dell Charger"
                maxLength={100}
                className={`w-full min-h-[44px] rounded-[10px] border px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:outline-none focus:ring-2 transition-all bg-surface ${
                  errors.item_name
                    ? 'border-lost-text focus:border-lost-text focus:ring-rose-500/20'
                    : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
              />
              {errors.item_name && (
                <p className="mt-1 text-caption font-normal text-lost-text">{errors.item_name}</p>
              )}
            </div>

            {/* Compact Category Chips */}
            <div>
              <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider block mb-2">
                Category <span className="text-lost-text">*</span>
              </label>
              <div className="flex flex-wrap gap-2">
                {ITEM_CATEGORIES.map((cat) => {
                  const Icon = CATEGORY_ICONS[cat]
                  const isSelected = values.category === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => updateField('category', cat)}
                      disabled={busy}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[10px] border px-3.5 py-2 text-ui-body font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSelected
                          ? 'border-primary bg-primary-light text-primary'
                          : 'border-line bg-page text-ink-body hover:bg-surface hover:border-slate-300 hover:text-ink-heading'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${isSelected ? 'text-primary' : 'text-ink-small'}`} />
                      <span>{cat}</span>
                    </button>
                  )
                })}
              </div>
              {errors.category && (
                <p className="mt-1.5 text-caption font-normal text-lost-text">{errors.category}</p>
              )}
            </div>

            {/* Location & Date Side-by-Side */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {isLost ? 'Last Seen Location' : 'Found Location'}{' '}
                  <span className="text-lost-text">*</span>
                </label>
                <input
                  type="text"
                  value={values.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  disabled={busy}
                  placeholder="e.g. Library 2nd Floor"
                  maxLength={200}
                  className={`w-full min-h-[44px] rounded-[10px] border px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:outline-none focus:ring-2 transition-all bg-surface ${
                    errors.location
                      ? 'border-lost-text focus:border-lost-text focus:ring-rose-500/20'
                      : 'border-line focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.location && (
                  <p className="mt-1 text-caption font-normal text-lost-text">{errors.location}</p>
                )}
              </div>

              <div>
                <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                  <Calendar className="h-3.5 w-3.5 text-primary" />
                  Date {isLost ? 'Lost' : 'Found'} <span className="text-lost-text">*</span>
                </label>
                <input
                  type="date"
                  value={values.date_reported}
                  max={new Date().toISOString().slice(0, 10)}
                  onChange={(e) => updateField('date_reported', e.target.value)}
                  disabled={busy}
                  className={`w-full min-h-[44px] rounded-[10px] border px-3.5 py-2.5 text-ui-body font-medium text-ink-heading focus:outline-none focus:ring-2 transition-all bg-surface ${
                    errors.date_reported
                      ? 'border-lost-text focus:border-lost-text focus:ring-rose-500/20'
                      : 'border-line focus:border-primary focus:ring-primary/20'
                  }`}
                />
                {errors.date_reported && (
                  <p className="mt-1 text-caption font-normal text-lost-text">{errors.date_reported}</p>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-badge font-semibold text-ink-heading uppercase tracking-wider">
                  Description <span className="text-lost-text">*</span>
                </label>
                <span className="text-badge font-semibold text-ink-small">{values.description.length}/1000</span>
              </div>
              <textarea
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
                disabled={busy}
                rows={3}
                maxLength={1000}
                placeholder="Include color, brand, scratches, contents, or identifying features..."
                className={`w-full rounded-[10px] border px-3.5 py-2.5 text-ui-body font-medium text-ink-heading placeholder:text-ink-small focus:outline-none focus:ring-2 transition-all leading-relaxed bg-surface ${
                  errors.description
                    ? 'border-lost-text focus:border-lost-text focus:ring-rose-500/20'
                    : 'border-line focus:border-primary focus:ring-primary/20'
                }`}
              />
              {errors.description && (
                <p className="mt-1 text-caption font-normal text-lost-text">{errors.description}</p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4 border-t border-line">
              <Button
                type="button"
                variant="ghost"
                size="md"
                disabled={busy}
                onClick={resetForm}
              >
                Clear
              </Button>
              <Button
                type="submit"
                variant={isLost ? 'primary' : 'found'}
                size="md"
                loading={busy}
                className="flex-1 sm:flex-none sm:min-w-[220px]"
                icon={!busy ? <Sparkles className="h-4 w-4" /> : undefined}
              >
                {stage === 'uploading'
                  ? 'Uploading Photo...'
                  : stage === 'saving'
                    ? 'Saving & Running AI Match...'
                    : `Submit ${isLost ? 'Lost' : 'Found'} Report`}
              </Button>
            </div>
          </Card>
        </form>
      </div>
    </AppLayout>
  )
}
