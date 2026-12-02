export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { SettingsActions } from '@/components/settings/SettingsActions'
import { InviteSiteUser } from '@/components/settings/InviteSiteUser'
import { TeamMembers } from '@/components/settings/TeamMembers'
import { NotificationEmail } from '@/components/settings/NotificationEmail'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function SettingsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: profile } = await supabase.from('users').select('*').eq('id', user!.id).single()

  const admin = createAdminClient()
  const { data: allUsers } = await admin
    .from('users')
    .select('id, full_name, email, role')
    .order('full_name', { ascending: true })

  return (
    <div className="px-4 md:px-6 py-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-100 p-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Your Account</h2>
        <div className="space-y-3 text-sm text-gray-700 mb-5">
          <div><span className="text-gray-400">Name: </span>{profile?.full_name}</div>
          <div><span className="text-gray-400">Email: </span>{user?.email}</div>
          <div><span className="text-gray-400">Role: </span><span className="capitalize">{profile?.role}</span></div>
        </div>
        <h3 className="text-xs font-semibold text-gray-600 mb-2">Secondary notification email</h3>
        <NotificationEmail current={(profile as { notification_email?: string | null } | null)?.notification_email ?? null} />
      </div>

      <div className="bg-white rounded-xl border border-gray-100 p-6 mt-4">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Webhook Configuration</h2>
        <p className="text-sm text-gray-500 mb-3">Use these endpoints in your Webflow site:</p>
        <div className="space-y-2 text-xs font-mono bg-gray-50 p-3 rounded-lg">
          <p className="text-gray-700">POST /api/webhooks/webflow-contact</p>
          <p className="text-gray-700">POST /api/webhooks/webflow-calculator</p>
        </div>
        <p className="text-xs text-gray-400 mt-2">
          Add header: <code className="font-mono">x-webhook-secret: [your secret]</code>
        </p>
      </div>

      {profile?.role === 'admin' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 mt-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Team Accounts</h2>
          <p className="text-xs text-gray-400 mb-4">Manage access levels and remove accounts.</p>
          <TeamMembers
            users={(allUsers ?? []) as { id: string; full_name: string; email: string; role: string }[]}
            currentUserId={user!.id}
            isAdmin={true}
          />
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 mt-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-1">Installer Access</h2>
          <p className="text-xs text-gray-400 mb-4">Invite installers — they can only view jobs and complete sign-off sheets.</p>
          <InviteSiteUser />
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 mt-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Quoting</h2>
          <a
            href="/settings/catalogue"
            className="flex items-center justify-between px-3 py-3 rounded-lg hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xs">P</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">Product Catalogue</p>
                <p className="text-xs text-gray-400">Manage products &amp; pricing used in quotes</p>
              </div>
            </div>
            <span className="text-gray-300 group-hover:text-gray-500 transition-colors">→</span>
          </a>
          <a
            href="/settings/templates"
            className="flex items-center justify-between px-3 py-3 rounded-lg hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xs">T</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">Quote Templates</p>
                <p className="text-xs text-gray-400">Pre-built section structures for new quotes</p>
              </div>
            </div>
            <span className="text-gray-300 group-hover:text-gray-500 transition-colors">→</span>
          </a>
          <a
            href="/settings/terms"
            className="flex items-center justify-between px-3 py-3 rounded-lg hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--primary)] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xs">§</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">Terms &amp; Conditions</p>
                <p className="text-xs text-gray-400">Manage T&amp;Cs included in all PDF quotes</p>
              </div>
            </div>
            <span className="text-gray-300 group-hover:text-gray-500 transition-colors">→</span>
          </a>
        </div>
      )}

      {profile?.role === 'admin' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 mt-4">
          <h2 className="text-sm font-semibold text-gray-700 mb-3">Integrations</h2>
          <a
            href="/settings/xero"
            className="flex items-center justify-between px-3 py-3 rounded-lg hover:bg-gray-50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#13B5EA] flex items-center justify-center shrink-0">
                <span className="text-white font-bold text-xs">X</span>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-800">Xero</p>
                <p className="text-xs text-gray-400">Connect your accounting data</p>
              </div>
            </div>
            <span className="text-gray-300 group-hover:text-gray-500 transition-colors">→</span>
          </a>
        </div>
      )}

      <SettingsActions />
    </div>
  )
}
