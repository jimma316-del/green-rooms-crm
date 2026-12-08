'use client'

import { useState } from 'react'
import { Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'

interface Lead {
  id: string
  name: string
  mobile: string | null
  address: string | null
  city: string | null
  postcode: string | null
  stage: string
  pipeline: string
  site_visit_date: string | null
  job_date: string | null
  job_end_date: string | null
}

export function LeadDates({ lead }: { lead: Lead }) {
  const router = useRouter()

  const toLocalInput = (iso: string | null) => {
    if (!iso) return ''
    const d = new Date(iso)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }

  const [siteVisit, setSiteVisit] = useState(toLocalInput(lead.site_visit_date))
  const [jobDate, setJobDate] = useState(lead.job_date ?? '')
  const [jobEndDate, setJobEndDate] = useState(lead.job_end_date ?? '')
  const [saving, setSaving] = useState<'site' | 'job' | null>(null)

  async function save(field: 'site_visit_date' | 'job_date', value: string) {
    setSaving(field === 'site_visit_date' ? 'site' : 'job')

    const body = field === 'site_visit_date'
      ? { field, site_visit_date: value || null }
      : { field, job_date: jobDate || null, job_end_date: jobEndDate || null }

    const res = await fetch(`/api/leads/${lead.id}/dates`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (!res.ok) {
      toast.error('Failed to save date')
      setSaving(null)
      return
    }

    toast.success(field === 'site_visit_date' && value ? 'Date saved — team notified' : 'Date saved')
    router.refresh()
    setSaving(null)
  }

  return (
    <div className="bg-white rounded-xl border border-border p-4">
      <h2 className="text-sm font-semibold text-[var(--primary)] mb-3 flex items-center gap-2">
        <Calendar className="w-4 h-4 text-gray-400" /> Dates
      </h2>

      <div className="space-y-4">
        {/* Site visit */}
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">Site Visit</p>
          <input
            type="datetime-local"
            value={siteVisit}
            onChange={e => setSiteVisit(e.target.value)}
            className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
          />
          <div className="mt-2">
            <button
              onClick={() => save('site_visit_date', siteVisit)}
              disabled={saving === 'site'}
              className="text-xs px-3 py-1.5 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
            >
              {saving === 'site' ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>

        {/* Job date */}
        <div>
          <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-1">Job Dates</p>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[10px] text-gray-400 mb-1">Start</p>
              <input
                type="date"
                value={jobDate}
                onChange={e => setJobDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
            <div>
              <p className="text-[10px] text-gray-400 mb-1">End</p>
              <input
                type="date"
                value={jobEndDate}
                min={jobDate}
                onChange={e => setJobEndDate(e.target.value)}
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
              />
            </div>
          </div>
          <div className="mt-2">
            <button
              onClick={() => save('job_date', jobDate)}
              disabled={saving === 'job'}
              className="text-xs px-3 py-1.5 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
            >
              {saving === 'job' ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
