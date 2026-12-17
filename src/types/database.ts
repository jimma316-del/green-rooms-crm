export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type R = { foreignKeyName: string; columns: string[]; isOneToOne: boolean; referencedRelation: string; referencedColumns: string[] }

type TableDef<Row extends Record<string, unknown>, Insert extends Record<string, unknown>, Update extends Record<string, unknown>> = {
  Row: Row
  Insert: Insert
  Update: Update
  Relationships: R[]
}

type UsersRow = { id: string; email: string; full_name: string; role: string; avatar_url: string | null; phone: string | null; created_at: string }
type UsersInsert = { id: string; email: string; full_name: string; role?: string; avatar_url?: string | null; phone?: string | null; created_at?: string }
type UsersUpdate = Partial<UsersInsert>

type LeadsRow = {
  id: string; created_at: string; updated_at: string; name: string; mobile: string | null; email: string | null
  address: string | null; address_line_2: string | null; city: string | null; postcode: string | null; project_type: string | null; budget_min: number | null
  budget_max: number | null; approx_size_sqm: number | null; notes: string | null; stage: string; pipeline: string
  lost_reason: string | null; lost_notes: string | null; lead_source: string | null; source_referrer: string | null
  utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; assigned_to: string | null
  calculator_data: Json | null; is_hot: boolean; tags: string[]; marketing_consent: boolean; brochures_sent: boolean
  site_visit_date: string | null; job_date: string | null; job_end_date: string | null
  first_contact_at: string | null; is_newsletter: boolean
  xero_quote_url: string | null; xero_invoice_url: string | null
  sms_sent_at: string | null
  distance_miles: number | null
  signed_off_at: string | null
  snagging_signed_off_at: string | null
  snagging_date: string | null
  sign_off_satisfied: boolean | null
  sign_off_details: string | null
  sign_off_comments: string | null
  customer_sig_url: string | null
  pm_sig_url: string | null
  job_files: Json
  delivery_info: Json
}
type LeadsInsert = {
  id?: string; created_at?: string; updated_at?: string; name: string; mobile?: string | null; email?: string | null
  address?: string | null; address_line_2?: string | null; city?: string | null; postcode?: string | null; project_type?: string | null; budget_min?: number | null
  budget_max?: number | null; approx_size_sqm?: number | null; notes?: string | null; stage?: string; pipeline?: string
  lost_reason?: string | null; lost_notes?: string | null; lead_source?: string | null; source_referrer?: string | null
  utm_source?: string | null; utm_medium?: string | null; utm_campaign?: string | null; assigned_to?: string | null
  calculator_data?: Json | null; is_hot?: boolean; tags?: string[]; marketing_consent?: boolean
  site_visit_date?: string | null; job_date?: string | null; job_end_date?: string | null
  first_contact_at?: string | null; is_newsletter?: boolean
  xero_quote_url?: string | null; xero_invoice_url?: string | null
  sms_sent_at?: string | null
  distance_miles?: number | null
  signed_off_at?: string | null
  snagging_signed_off_at?: string | null
  snagging_date?: string | null
  sign_off_satisfied?: boolean | null
  sign_off_details?: string | null
  sign_off_comments?: string | null
  customer_sig_url?: string | null
  pm_sig_url?: string | null
  job_files?: Json
  delivery_info?: Json
}
type LeadsUpdate = Partial<LeadsInsert>

type ActivitiesRow = { id: string; lead_id: string; created_at: string; created_by: string; type: string; body: string | null; metadata: Json | null }
type ActivitiesInsert = { id?: string; lead_id: string; created_at?: string; created_by?: string | null; type: string; body?: string | null; metadata?: Json | null }
type ActivitiesUpdate = Partial<ActivitiesInsert>

type TasksRow = { id: string; lead_id: string; created_by: string; assigned_to: string; title: string; notes: string | null; due_date: string | null; completed_at: string | null; completed_by: string | null; priority: string; type: string }
type TasksInsert = { id?: string; lead_id: string; created_by: string; assigned_to: string; title: string; notes?: string | null; due_date?: string | null; completed_at?: string | null; completed_by?: string | null; priority?: string; type?: string }
type TasksUpdate = Partial<TasksInsert>

type QuotesRow = { id: string; lead_id: string; created_by: string; created_at: string; quote_number: string; status: string; total_amount: number; line_items: Json; notes: string | null; sent_at: string | null; viewed_at: string | null; responded_at: string | null; file_url: string | null }
type QuotesInsert = { id?: string; lead_id: string; created_by: string; created_at?: string; quote_number: string; status?: string; total_amount?: number; line_items?: Json; notes?: string | null; sent_at?: string | null; viewed_at?: string | null; responded_at?: string | null; file_url?: string | null }
type QuotesUpdate = Partial<QuotesInsert>

type PaymentsRow = { id: string; lead_id: string; type: string; amount: number; received_at: string; recorded_by: string; notes: string | null }
type PaymentsInsert = { id?: string; lead_id: string; type: string; amount: number; received_at?: string; recorded_by: string; notes?: string | null }
type PaymentsUpdate = Partial<PaymentsInsert>

type StageHistoryRow = { id: string; lead_id: string; from_stage: string | null; to_stage: string; changed_by: string; changed_at: string; note: string | null }
type StageHistoryInsert = { id?: string; lead_id: string; from_stage?: string | null; to_stage: string; changed_by?: string | null; changed_at?: string; note?: string | null }
type StageHistoryUpdate = Partial<StageHistoryInsert>

type StockItemRow = { id: string; name: string; needs_reorder: boolean; order_index: number }
type StockItemInsert = { id?: string; name: string; needs_reorder?: boolean; order_index?: number }
type StockItemUpdate = Partial<StockItemInsert>

type StockNotesRow = { id: number; notes: string }
type StockNotesInsert = { id?: number; notes: string }
type StockNotesUpdate = Partial<StockNotesInsert>

type XeroConnectionRow = {
  id: number
  access_token: string
  refresh_token: string
  token_expires_at: string
  tenant_id: string
  org_name: string
  connected_at: string
  last_sync_at: string | null
  last_sync_error: string | null
}
type XeroConnectionInsert = {
  id?: number
  access_token: string
  refresh_token: string
  token_expires_at: string
  tenant_id: string
  org_name: string
  connected_at?: string
  last_sync_at?: string | null
  last_sync_error?: string | null
}
type XeroConnectionUpdate = Partial<XeroConnectionInsert>

type XeroAccountRow = {
  account_id: string
  code: string | null
  name: string
  type: string
  class: string | null
  status: string
  updated_at: string
}
type XeroAccountInsert = {
  account_id: string
  code?: string | null
  name: string
  type: string
  class?: string | null
  status?: string
  updated_at?: string
}
type XeroAccountUpdate = Partial<XeroAccountInsert>

type XeroAccountMappingRow = { account_id: string; treatment: string; updated_at: string }
type XeroAccountMappingInsert = { account_id: string; treatment: string; updated_at?: string }
type XeroAccountMappingUpdate = Partial<XeroAccountMappingInsert>

type XeroFinancialCacheRow = {
  id: string
  period: string
  account_id: string | null
  account_name: string
  account_type: string | null
  net_amount_pence: number
  synced_at: string
}
type XeroFinancialCacheInsert = {
  id?: string
  period: string
  account_id?: string | null
  account_name: string
  account_type?: string | null
  net_amount_pence?: number
  synced_at?: string
}
type XeroFinancialCacheUpdate = Partial<XeroFinancialCacheInsert>

export interface Database {
  public: {
    Tables: {
      users: TableDef<UsersRow, UsersInsert, UsersUpdate>
      leads: TableDef<LeadsRow, LeadsInsert, LeadsUpdate>
      activities: TableDef<ActivitiesRow, ActivitiesInsert, ActivitiesUpdate>
      tasks: TableDef<TasksRow, TasksInsert, TasksUpdate>
      quotes: TableDef<QuotesRow, QuotesInsert, QuotesUpdate>
      payments: TableDef<PaymentsRow, PaymentsInsert, PaymentsUpdate>
      stage_history: TableDef<StageHistoryRow, StageHistoryInsert, StageHistoryUpdate>
      stock_items: TableDef<StockItemRow, StockItemInsert, StockItemUpdate>
      stock_notes: TableDef<StockNotesRow, StockNotesInsert, StockNotesUpdate>
      xero_connection: TableDef<XeroConnectionRow, XeroConnectionInsert, XeroConnectionUpdate>
      xero_accounts: TableDef<XeroAccountRow, XeroAccountInsert, XeroAccountUpdate>
      xero_account_mappings: TableDef<XeroAccountMappingRow, XeroAccountMappingInsert, XeroAccountMappingUpdate>
      xero_financial_cache: TableDef<XeroFinancialCacheRow, XeroFinancialCacheInsert, XeroFinancialCacheUpdate>
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
  }
}
