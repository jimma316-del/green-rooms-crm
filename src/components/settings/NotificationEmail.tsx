'use client'

import { useState } from 'react'
import { toast } from 'sonner'

export function NotificationEmail({ current }: { current: string | null }) {
  const [value, setValue] = useState(current ?? '')
  const [saving, setSaving] = useState(false)

  async function save() {
    setSaving(true)
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notification_email: value.trim() || null }),
    })
    setSaving(false)
    if (res.ok) toast.success('Saved')
    else toast.error('Failed to save')
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-gray-500">
        Calendar invites and date notifications will also be sent here (e.g. your personal Gmail).
      </p>
      <div className="flex gap-2">
        <input
          type="email"
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder="e.g. yourname@gmail.com"
          className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[var(--primary)]/30"
        />
        <button
          onClick={save}
          disabled={saving}
          className="text-sm px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save'}
        </button>
      </div>
    </div>
  )
}
