import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email'

function calendarUrl(opts: {
  title: string; start: string; end: string; location: string; details: string
}) {
  const pad = (n: number) => String(n).padStart(2, '0')
  const fmt = (d: Date, time: boolean) =>
    time
      ? `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
      : `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: opts.title,
    dates: `${opts.start}/${opts.end}`,
    location: opts.location,
    details: opts.details,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminClient()
  const { data: profile } = await admin.from('users').select('role, full_name').eq('id', user.id).single()

  const body = await req.json() as {
    field: 'site_visit_date' | 'job_date'
    site_visit_date?: string | null
    job_date?: string | null
    job_end_date?: string | null
  }

  // Fetch lead for name/address
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: lead } = await (admin as any).from('leads')
    .select('id, name, address, postcode, mobile, stage, pipeline')
    .eq('id', id).single()
  if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const PRE_VISIT_STAGES = ['new_lead', 'showroom_meeting', 'quoting', 'quote_sent', 'followup', 'in_conversation']

  let update: Record<string, unknown> = {}
  if (body.field === 'site_visit_date') {
    update.site_visit_date = body.site_visit_date ? new Date(body.site_visit_date).toISOString() : null
    if (body.site_visit_date && PRE_VISIT_STAGES.includes(lead.stage)) {
      update.stage = 'site_survey_booked'
      update.pipeline = 'sales'
    }
  } else {
    update.job_date = body.job_date || null
    update.job_end_date = body.job_end_date || null
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (admin as any).from('leads').update(update).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Auto-create/update site visit task
  if (body.field === 'site_visit_date' && body.site_visit_date) {
    const taskTitle = `${lead.name} Site Visit`
    const { data: existing } = await admin.from('tasks').select('id')
      .eq('lead_id', id).eq('title', taskTitle).is('completed_at', null).limit(1)
    if (!existing?.length) {
      await admin.from('tasks').insert({
        lead_id: id, created_by: user.id, assigned_to: user.id,
        title: taskTitle, type: 'in_person_meeting', priority: 'high',
        due_date: new Date(body.site_visit_date).toISOString(),
      })
    } else {
      await admin.from('tasks').update({ due_date: new Date(body.site_visit_date).toISOString() }).eq('id', existing[0].id)
    }
  }

  // Email all admin + management users
  const { data: notifyUsers } = await admin.from('users').select('email, role').in('role', ['admin', 'management'])
  const adminEmails = (notifyUsers ?? []).filter((u: { role: string }) => u.role === 'admin').map((u: { email: string }) => u.email).filter(Boolean)
  const managementEmails = (notifyUsers ?? []).filter((u: { role: string }) => u.role === 'management').map((u: { email: string }) => u.email).filter(Boolean)

  const updaterName = profile?.full_name ?? 'A team member'
  const location = [lead.address, lead.postcode].filter(Boolean).join(', ')
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://green-rooms-crm.vercel.app'
  const leadUrl = `${siteUrl}/leads/${id}`

  if (body.field === 'site_visit_date' && body.site_visit_date) {
    const visitDate = new Date(body.site_visit_date)
    const endDate = new Date(visitDate.getTime() + 60 * 60 * 1000)
    const pad = (n: number) => String(n).padStart(2, '0')
    const fmt = (d: Date, time: boolean) =>
      time
        ? `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`
        : `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`
    const calLink = calendarUrl({
      title: `${lead.name} – Site Visit`,
      start: fmt(visitDate, true),
      end: fmt(endDate, true),
      location,
      details: [lead.mobile, location, leadUrl].filter(Boolean).join(' | '),
    })
    const displayDate = visitDate.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    await Promise.all([...adminEmails, ...managementEmails].map(email => sendEmail({
      to: email,
      subject: `Site visit booked — ${lead.name} — ${displayDate}`,
      html: `
        <p>${updaterName} has set a site visit for <strong>${lead.name}</strong>.</p>
        <p><strong>Date:</strong> ${displayDate}</p>
        ${location ? `<p><strong>Address:</strong> ${location}</p>` : ''}
        ${lead.mobile ? `<p><strong>Mobile:</strong> ${lead.mobile}</p>` : ''}
        <p>
          <a href="${calLink}" style="display:inline-block;background:#16a34a;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;margin-right:8px;">📅 Add to Google Calendar</a>
          <a href="${leadUrl}" style="display:inline-block;background:#f3f4f6;color:#374151;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;">View Lead →</a>
        </p>
      `,
    })))
  } else if (body.field === 'job_date' && body.job_date) {
    const pad = (n: number) => String(n).padStart(2, '0')
    const fmt = (d: Date) => `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`
    const startD = new Date(body.job_date + 'T00:00:00')
    const endD = body.job_end_date ? new Date(body.job_end_date + 'T00:00:00') : startD
    endD.setDate(endD.getDate() + 1) // Google Calendar end is exclusive
    const calLink = calendarUrl({
      title: `${lead.name} – Job`,
      start: fmt(startD),
      end: fmt(endD),
      location,
      details: [lead.mobile, location, leadUrl].filter(Boolean).join(' | '),
    })
    const displayStart = startD.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    const displayEnd = body.job_end_date
      ? new Date(body.job_end_date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      : null
    await Promise.all([...adminEmails, ...managementEmails].map(email => sendEmail({
      to: email,
      subject: `Job dates set — ${lead.name} — ${displayStart}`,
      html: `
        <p>${updaterName} has set job dates for <strong>${lead.name}</strong>.</p>
        <p><strong>Start:</strong> ${displayStart}</p>
        ${displayEnd ? `<p><strong>End:</strong> ${displayEnd}</p>` : ''}
        ${location ? `<p><strong>Address:</strong> ${location}</p>` : ''}
        ${lead.mobile ? `<p><strong>Mobile:</strong> ${lead.mobile}</p>` : ''}
        <p>
          <a href="${calLink}" style="display:inline-block;background:#16a34a;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;margin-right:8px;">📅 Add to Google Calendar</a>
          <a href="${leadUrl}" style="display:inline-block;background:#f3f4f6;color:#374151;padding:10px 20px;border-radius:6px;text-decoration:none;font-weight:600;">View Lead →</a>
        </p>
      `,
    })))
  }

  return NextResponse.json({ ok: true, stageChanged: !!update.stage })
}
