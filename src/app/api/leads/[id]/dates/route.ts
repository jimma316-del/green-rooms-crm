import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendEmail } from '@/lib/email'

const pad = (n: number) => String(n).padStart(2, '0')

function fmtUtc(d: Date) {
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth()+1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
}

function fmtDate(d: Date) {
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`
}

function icsEscape(s: string) {
  return s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
}

function buildIcs(opts: {
  uid: string
  summary: string
  location: string
  description: string
  dtstart: string
  dtend: string
  allDay: boolean
  dtstamp: string
  attendeeEmail?: string
  attendeeName?: string
}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//The Green Rooms//CRM//EN',
    'METHOD:REQUEST',
    'BEGIN:VEVENT',
    `UID:${opts.uid}`,
    `DTSTAMP:${opts.dtstamp}`,
    opts.allDay ? `DTSTART;VALUE=DATE:${opts.dtstart}` : `DTSTART:${opts.dtstart}`,
    opts.allDay ? `DTEND;VALUE=DATE:${opts.dtend}` : `DTEND:${opts.dtend}`,
    `SUMMARY:${icsEscape(opts.summary)}`,
    opts.location ? `LOCATION:${icsEscape(opts.location)}` : null,
    opts.description ? `DESCRIPTION:${icsEscape(opts.description)}` : null,
    `ORGANIZER;CN=The Green Rooms:mailto:info@thegreenrooms.com`,
    opts.attendeeEmail
      ? `ATTENDEE;RSVP=TRUE;CN=${icsEscape(opts.attendeeName ?? opts.attendeeEmail)}:mailto:${opts.attendeeEmail}`
      : null,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
  return Buffer.from(lines, 'utf8')
}

function calendarUrl(opts: {
  title: string; start: string; end: string; location: string; details: string
}) {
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: lead } = await (admin as any).from('leads')
    .select('id, name, address, postcode, mobile, stage, pipeline')
    .eq('id', id).single()
  if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const PRE_VISIT_STAGES = ['new_lead', 'showroom_meeting', 'quoting', 'quote_sent', 'followup', 'in_conversation']

  const update: Record<string, unknown> = {}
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

  // Notify all admin + management users, personalised per recipient
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: notifyUsers } = await (admin as any).from('users').select('email, notification_email, full_name, role').in('role', ['admin', 'management'])

  type NotifyUser = { email: string; notification_email?: string | null; full_name?: string | null; role: string }

  // Build list of {email, name} — notification_email gets same name as the user's primary
  const recipients: Array<{ email: string; name: string }> = []
  for (const u of (notifyUsers ?? []) as NotifyUser[]) {
    const name = u.full_name ?? u.email
    if (u.email) recipients.push({ email: u.email, name })
    if (u.notification_email && u.notification_email !== u.email) {
      recipients.push({ email: u.notification_email, name })
    }
  }

  const updaterName = profile?.full_name ?? 'A team member'
  const location = [lead.address, lead.postcode].filter(Boolean).join(', ')
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://green-rooms-crm.vercel.app'
  const leadUrl = `${siteUrl}/leads/${id}`
  const now = new Date()
  const dtstamp = fmtUtc(now)

  if (body.field === 'site_visit_date' && body.site_visit_date) {
    const visitDate = new Date(body.site_visit_date)
    const endDate = new Date(visitDate.getTime() + 60 * 60 * 1000)
    const dtstart = fmtUtc(visitDate)
    const dtend = fmtUtc(endDate)
    const calLink = calendarUrl({
      title: `${lead.name} – Site Visit`,
      start: dtstart,
      end: dtend,
      location,
      details: [lead.mobile, location, leadUrl].filter(Boolean).join(' | '),
    })
    const displayDate = visitDate.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    await Promise.all(recipients.map(({ email, name }) => {
      const ics = buildIcs({
        uid: `green-rooms-sv-${id}@thegreenrooms.com`,
        summary: `${lead.name} – Site Visit`,
        location,
        description: [lead.mobile, leadUrl].filter(Boolean).join(' | '),
        dtstart,
        dtend,
        allDay: false,
        dtstamp,
        attendeeEmail: email,
        attendeeName: name,
      })
      return sendEmail({
        to: email,
        from: `The Green Rooms <info@thegreenrooms.com>`,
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
        attachments: [{ filename: 'site-visit.ics', content: ics, content_type: 'text/calendar; method=REQUEST; charset=UTF-8' }],
      })
    }))
  } else if (body.field === 'job_date' && body.job_date) {
    const startD = new Date(body.job_date + 'T00:00:00')
    const endD = body.job_end_date ? new Date(body.job_end_date + 'T00:00:00') : new Date(startD)
    endD.setDate(endD.getDate() + 1) // ICS/Google all-day end is exclusive
    const dtstart = fmtDate(startD)
    const dtend = fmtDate(endD)
    const calLink = calendarUrl({
      title: `${lead.name} – Job`,
      start: dtstart,
      end: dtend,
      location,
      details: [lead.mobile, location, leadUrl].filter(Boolean).join(' | '),
    })
    const displayStart = startD.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    const displayEnd = body.job_end_date
      ? new Date(body.job_end_date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
      : null
    await Promise.all(recipients.map(({ email, name }) => {
      const ics = buildIcs({
        uid: `green-rooms-job-${id}@thegreenrooms.com`,
        summary: `${lead.name} – Job`,
        location,
        description: [lead.mobile, leadUrl].filter(Boolean).join(' | '),
        dtstart,
        dtend,
        allDay: true,
        dtstamp,
        attendeeEmail: email,
        attendeeName: name,
      })
      return sendEmail({
        to: email,
        from: `The Green Rooms <info@thegreenrooms.com>`,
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
        attachments: [{ filename: 'job-dates.ics', content: ics, content_type: 'text/calendar; method=REQUEST; charset=UTF-8' }],
      })
    }))
  }

  return NextResponse.json({ ok: true, stageChanged: !!update.stage })
}
