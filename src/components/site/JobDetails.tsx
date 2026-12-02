'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Upload, FileText, Trash2, Loader2, ExternalLink, Save, PoundSterling, Phone, CalendarDays } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

type FileEntry = { url: string; name: string; uploaded_at: string }
type Category = 'cut_list' | 'elevation'

type DeliveryKey = 'doors_windows' | 'champion' | 'sips' | 'cladding' | 'rubber_roof' | 'plasterboard'
type DeliveryInfo = Partial<Record<DeliveryKey, string | null>> & { notes?: string }

const DELIVERY_ITEMS: { key: DeliveryKey; label: string }[] = [
  { key: 'doors_windows', label: 'Doors & Windows' },
  { key: 'champion',      label: 'Champion' },
  { key: 'sips',          label: 'SIPs' },
  { key: 'cladding',      label: 'Cladding' },
  { key: 'rubber_roof',   label: 'Rubber Roof' },
  { key: 'plasterboard',  label: 'Plasterboard' },
]

interface Props {
  leadId: string
  name: string
  address: string
  mobile: string | null
  canUpload: boolean
  jobFiles: Partial<Record<Category, FileEntry[]>>
  deliveryInfo: DeliveryInfo
  jobSpecUrl: string | null
  jobDate: string | null
  jobEndDate: string | null
  payment1Amount: number | null
  payment1Due: string | null
  payment2Amount: number | null
  payment2Due: string | null
}

const SECTIONS: { key: Category; label: string; description: string }[] = [
  { key: 'cut_list',  label: 'Cut List',            description: 'Timber and materials cut list' },
  { key: 'elevation', label: 'Elevation Drawings',  description: 'Site elevation and layout drawings' },
]

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function FileSection({
  section,
  files,
  leadId,
  canUpload,
  onFilesChange,
}: {
  section: typeof SECTIONS[0]
  files: FileEntry[]
  leadId: string
  canUpload: boolean
  onFilesChange: (cat: Category, files: FileEntry[]) => void
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  async function handleFile(file: File) {
    setUploading(true)
    setError(null)
    try {
      const res = await fetch(`/api/leads/${leadId}/job-file?filename=${encodeURIComponent(file.name)}&category=${section.key}`)
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Failed to get upload URL'); return }

      const { error: uploadErr } = await supabase.storage
        .from('job-files')
        .uploadToSignedUrl(data.path, data.token, file, { contentType: file.type })
      if (uploadErr) { setError(uploadErr.message); return }

      const recordRes = await fetch(`/api/leads/${leadId}/job-file`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category: section.key, filename: file.name, url: data.publicUrl }),
      })
      if (!recordRes.ok) { setError('Upload succeeded but failed to save'); return }

      onFilesChange(section.key, [...files, { url: data.publicUrl, name: file.name, uploaded_at: new Date().toISOString() }])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  async function removeFile(entry: FileEntry) {
    await fetch(`/api/leads/${leadId}/job-file`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: section.key, url: entry.url }),
    })
    onFilesChange(section.key, files.filter(f => f.url !== entry.url))
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">{section.label}</p>
          <p className="text-xs text-gray-400 mt-0.5">{section.description}</p>
        </div>
        {canUpload && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.dwg,.dxf"
              className="hidden"
              onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            />
            <button
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 disabled:opacity-50 shrink-0"
            >
              {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {uploading ? 'Uploading…' : 'Upload'}
            </button>
          </>
        )}
      </div>

      {error && <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{error}</p>}

      {files.length === 0 ? (
        <p className="text-xs text-gray-400 py-2">No files uploaded yet</p>
      ) : (
        <div className="space-y-2">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 p-2.5 bg-gray-50 rounded-lg">
              <FileText className="w-4 h-4 text-gray-400 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-gray-800 truncate">{f.name}</p>
                <p className="text-[10px] text-gray-400">{formatDate(f.uploaded_at)}</p>
              </div>
              <a
                href={f.url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 text-gray-400 hover:text-[var(--primary)]"
                title="Open file"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {canUpload && (
                <button
                  onClick={() => removeFile(f)}
                  className="p-1.5 text-gray-300 hover:text-red-500"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function JobSpecSection({
  leadId,
  canUpload,
  initialUrl,
}: {
  leadId: string
  canUpload: boolean
  initialUrl: string | null
}) {
  const [url, setUrl] = useState(initialUrl ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function save() {
    setSaving(true)
    await fetch(`/api/leads/${leadId}/xero-link`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: url.trim() || null }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">Job Spec</p>
          <p className="text-xs text-gray-400 mt-0.5">Xero link for the project specification</p>
        </div>
      </div>

      {canUpload ? (
        <div className="space-y-2">
          <input
            type="url"
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="https://go.xero.com/..."
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600"
          />
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[var(--brand-header)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? 'Saved!' : saving ? 'Saving…' : 'Save link'}
          </button>
        </div>
      ) : url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-blue-600 hover:underline"
        >
          <ExternalLink className="w-4 h-4 shrink-0" /> Open Job Spec
        </a>
      ) : (
        <p className="text-xs text-gray-400">No link added yet</p>
      )}
    </div>
  )
}

function PaymentsSection({
  leadId,
  canEdit,
  initialP1Amount,
  initialP1Due,
  initialP2Amount,
  initialP2Due,
}: {
  leadId: string
  canEdit: boolean
  initialP1Amount: number | null
  initialP1Due: string | null
  initialP2Amount: number | null
  initialP2Due: string | null
}) {
  const [p1Amount, setP1Amount] = useState(initialP1Amount ? String(initialP1Amount) : '')
  const [p1Due, setP1Due]       = useState(initialP1Due ?? '')
  const [p2Amount, setP2Amount] = useState(initialP2Amount ? String(initialP2Amount) : '')
  const [p2Due, setP2Due]       = useState(initialP2Due ?? '')
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)

  async function save() {
    setSaving(true)
    await fetch(`/api/leads/${leadId}/staged-payments`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        payment_1_amount: p1Amount ? Math.round(parseFloat(p1Amount)) : null,
        payment_1_due:    p1Due || null,
        payment_2_amount: p2Amount ? Math.round(parseFloat(p2Amount)) : null,
        payment_2_due:    p2Due || null,
      }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function formatDisplayDate(iso: string) {
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
  }

  const stages = [
    { label: 'Stage 1', amount: p1Amount, setAmount: setP1Amount, due: p1Due, setDue: setP1Due },
    { label: 'Stage 2', amount: p2Amount, setAmount: setP2Amount, due: p2Due, setDue: setP2Due },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <PoundSterling className="w-4 h-4 text-gray-400" />
        <p className="text-sm font-semibold text-gray-900">Staged Payments</p>
      </div>

      <div className="space-y-4">
        {stages.map(({ label, amount, setAmount, due, setDue }) => (
          <div key={label}>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-2">{label}</p>
            {canEdit ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[10px] text-gray-400 mb-1">Amount</p>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">£</span>
                    <input
                      type="number" min="0" step="1"
                      value={amount}
                      onChange={e => setAmount(e.target.value)}
                      placeholder="0"
                      className="w-full pl-7 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]"
                    />
                  </div>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 mb-1">Due date</p>
                  <input
                    type="date"
                    value={due}
                    onChange={e => setDue(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30 focus:border-[var(--primary)]"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-[10px] text-gray-400 mb-1">Amount</p>
                  <p className="text-sm font-medium text-gray-800">
                    {amount ? `£${Number(amount).toLocaleString('en-GB')}` : <span className="text-gray-300">Not set</span>}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-400 mb-1">Due date</p>
                  <p className="text-sm text-gray-700">
                    {due ? formatDisplayDate(due) : <span className="text-gray-300">Not set</span>}
                  </p>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {canEdit && (
        <button
          onClick={save}
          disabled={saving}
          className="mt-4 flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[var(--brand-header)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {saved ? 'Saved!' : saving ? 'Saving…' : 'Save payments'}
        </button>
      )}
    </div>
  )
}

function JobDatesSection({
  leadId,
  canEdit,
  initialJobDate,
  initialJobEndDate,
}: {
  leadId: string
  canEdit: boolean
  initialJobDate: string | null
  initialJobEndDate: string | null
}) {
  const router = useRouter()
  const [jobDate, setJobDate] = useState(initialJobDate ?? '')
  const [jobEndDate, setJobEndDate] = useState(initialJobEndDate ?? '')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  function formatDisplay(d: string) {
    const [y, m, day] = d.split('-')
    return `${day}/${m}/${y}`
  }

  async function save() {
    setSaving(true)
    await fetch(`/api/leads/${leadId}/dates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field: 'job_date', job_date: jobDate || null, job_end_date: jobEndDate || null }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => { setSaved(false); router.refresh() }, 1500)
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-center gap-2 mb-4">
        <CalendarDays className="w-4 h-4 text-gray-400" />
        <p className="text-sm font-semibold text-gray-900">Job Dates</p>
      </div>

      {canEdit ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">Start</p>
              <input
                type="date"
                value={jobDate}
                onChange={e => setJobDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">End</p>
              <input
                type="date"
                value={jobEndDate}
                min={jobDate}
                onChange={e => setJobEndDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
          </div>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[var(--brand-header)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saved ? 'Saved!' : saving ? 'Saving…' : 'Save & notify team'}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">Start</p>
            <p className="text-sm text-gray-800">{jobDate ? formatDisplay(jobDate) : <span className="text-gray-300">Not set</span>}</p>
          </div>
          <div>
            <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">End</p>
            <p className="text-sm text-gray-800">{jobEndDate ? formatDisplay(jobEndDate) : <span className="text-gray-300">Not set</span>}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function DeliverySection({
  leadId,
  canUpload,
  initialInfo,
}: {
  leadId: string
  canUpload: boolean
  initialInfo: DeliveryInfo
}) {
  const [info, setInfo] = useState<DeliveryInfo>(initialInfo)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function save(updated: DeliveryInfo) {
    setSaving(true)
    await fetch(`/api/leads/${leadId}/delivery-info`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function setDate(key: DeliveryKey, val: string) {
    const updated = { ...info, [key]: val || null }
    setInfo(updated)
  }

  function setNotes(val: string) {
    setInfo(prev => ({ ...prev, notes: val }))
  }

  function formatDisplay(iso: string) {
    const [y, m, d] = iso.split('-')
    return `${d}/${m}/${y}`
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <p className="text-sm font-semibold text-gray-900 mb-4">Delivery Dates</p>

      <div className="space-y-3">
        {DELIVERY_ITEMS.map(item => (
          <div key={item.key} className="flex items-center justify-between gap-3">
            <span className="text-sm text-gray-700 min-w-0 flex-1">{item.label}</span>
            {canUpload ? (
              <input
                type="date"
                value={info[item.key] ?? ''}
                onChange={e => setDate(item.key, e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-2 py-1 text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600 shrink-0"
              />
            ) : (
              <span className="text-sm text-gray-500 shrink-0">
                {info[item.key] ? formatDisplay(info[item.key]!) : <span className="text-gray-300">Not set</span>}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
        {canUpload ? (
          <textarea
            value={info.notes ?? ''}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder="Any other delivery notes…"
            className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600/30 focus:border-green-600 resize-none"
          />
        ) : (
          <p className="text-sm text-gray-500 whitespace-pre-wrap">
            {info.notes || <span className="text-gray-300">No notes</span>}
          </p>
        )}
      </div>

      {canUpload && (
        <button
          onClick={() => save(info)}
          disabled={saving}
          className="mt-3 flex items-center gap-1.5 text-xs px-3 py-1.5 bg-[var(--brand-header)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          {saved ? 'Saved!' : saving ? 'Saving…' : 'Save'}
        </button>
      )}
    </div>
  )
}

export function JobDetails({ leadId, name, address, mobile, canUpload, jobFiles: initialJobFiles, deliveryInfo, jobSpecUrl, jobDate, jobEndDate, payment1Amount, payment1Due, payment2Amount, payment2Due }: Props) {
  const router = useRouter()
  const [jobFiles, setJobFiles] = useState(initialJobFiles)

  function onFilesChange(cat: Category, files: FileEntry[]) {
    setJobFiles(prev => ({ ...prev, [cat]: files }))
  }

  const whatsappNumber = mobile?.replace(/\D/g, '').replace(/^0/, '44')

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-[var(--brand-header)] text-white px-4 py-3 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1 hover:opacity-70">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <span className="font-semibold text-sm">Job Details</span>
      </header>

      <div className="max-w-lg mx-auto px-4 py-6 space-y-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="font-bold text-gray-900 text-lg">{name}</p>
          {address && <p className="text-sm text-gray-500 mt-0.5">{address}</p>}
          {mobile && (
            <div className="flex items-center gap-2 mt-3">
              <a
                href={`tel:${mobile}`}
                className="flex items-center gap-1.5 text-sm px-3 py-1.5 border border-gray-200 rounded-lg text-gray-700 hover:bg-gray-50"
              >
                <Phone className="w-3.5 h-3.5 text-gray-400" /> {mobile}
              </a>
              {whatsappNumber && (
                <a
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm px-3 py-1.5 bg-[#25D366] text-white rounded-lg hover:opacity-90"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  WhatsApp
                </a>
              )}
            </div>
          )}
        </div>

        <JobDatesSection
          leadId={leadId}
          canEdit={canUpload}
          initialJobDate={jobDate}
          initialJobEndDate={jobEndDate}
        />

        <PaymentsSection
          leadId={leadId}
          canEdit={canUpload}
          initialP1Amount={payment1Amount}
          initialP1Due={payment1Due}
          initialP2Amount={payment2Amount}
          initialP2Due={payment2Due}
        />

        <JobSpecSection leadId={leadId} canUpload={canUpload} initialUrl={jobSpecUrl} />

        <DeliverySection leadId={leadId} canUpload={canUpload} initialInfo={deliveryInfo} />

        {SECTIONS.map(section => (
          <FileSection
            key={section.key}
            section={section}
            files={jobFiles[section.key] ?? []}
            leadId={leadId}
            canUpload={canUpload}
            onFilesChange={onFilesChange}
          />
        ))}
      </div>
    </div>
  )
}
