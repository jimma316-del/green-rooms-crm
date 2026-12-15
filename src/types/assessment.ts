// ─── Pricing constants (mirrors the website calculator) ─────────────────────
export const PRICING = {
  BASE: 7450,
  SQM:  825,
  ROOF:    { flat: 0, dual_pitched: 200, dual_extended: 275, single_ext: 100 } as Record<string,number>,
  CLADDING:{ thermo_ayous: 245, cedar: 266, charred_spruce: 280, hardie: 255, millboard: 448, thermo_ash: 395 } as Record<string,number>,
  DOORS:   { alu_french: 2052, sliding_2p_sm: 2448, sliding_2p_lg: 3852, sliding_4p: 4200, bifold_3p: 2802, bifold_5p: 4350 } as Record<string,number>,
  WINDOWS: { slot_sm: 678, slot_lg: 798, desk: 756, double: 912, tall_sm: 678, tall_lg: 990, full_height: 990, full_height_top: 1302 } as Record<string,number>,
  ELEC:    { ext_lights: 240, canopy_lights: 280, smart_switch: 75, cat6: 595, smart_socket: 145 } as Record<string,number>,
  CLIMATE: { none: 0, ac_2_5kw: 2190, ac_3_5kw: 2580, ac_5kw: 3070, wall_heater: 330 } as Record<string,number>,
  EXTRAS:  { portaloo: 264, integral_blinds: 360, solar_glass: 114 },
}

export const CLADDING_OPTIONS = [
  { value: 'thermo_ayous',   label: 'Thermo Ayous',                  rate: 245 },
  { value: 'cedar',          label: 'Western Red Cedar',              rate: 266 },
  { value: 'charred_spruce', label: 'Charred Spruce (Shou Sugi Ban)', rate: 280 },
  { value: 'hardie',         label: 'Hardie Plank',                   rate: 255 },
  { value: 'millboard',      label: 'Millboard / Composite',          rate: 448 },
  { value: 'thermo_ash',     label: 'Thermo Ash',                     rate: 395 },
]

export const CLADDING_LABELS: Record<string,string> = Object.fromEntries(CLADDING_OPTIONS.map(o => [o.value, o.label]))

export const DOOR_OPTIONS = [
  { value: 'alu_french',    label: 'Aluminium French (1.5–2m)',       price: 2052 },
  { value: 'sliding_2p_sm', label: '2-panel sliding (1.8–2.6m)',      price: 2448 },
  { value: 'sliding_2p_lg', label: '2-panel sliding (2.7–3m)',        price: 3852 },
  { value: 'sliding_4p',    label: '4-panel sliding (3.6–4m)',        price: 4200 },
  { value: 'bifold_3p',     label: '3-panel bifolds (2.4–3.6m)',      price: 2802 },
  { value: 'bifold_5p',     label: '5-panel bifolds (4.4–5m)',        price: 4350 },
]

export const WINDOW_OPTIONS = [
  { value: 'slot_sm',         label: 'Slot (1m × 0.5m)',             price: 678  },
  { value: 'slot_lg',         label: 'Slot (1.7m × 0.5m)',           price: 798  },
  { value: 'desk',            label: 'Desk (1m × 0.9m)',             price: 756  },
  { value: 'double',          label: 'Double (1.2m × 0.9m)',         price: 912  },
  { value: 'tall_sm',         label: 'Tall (0.5m × 1m)',             price: 678  },
  { value: 'tall_lg',         label: 'Tall (0.6m × 1.6m)',           price: 990  },
  { value: 'full_height',     label: 'Full-height fixed (1m × 2.1m)',price: 990  },
  { value: 'full_height_top', label: 'Full-height top opening (1m × 2.1m)', price: 1302 },
]

export const ROOF_OPTIONS = [
  { value: 'flat',         label: 'Flat',                              sub: 'EPDM rubber membrane',    uplift: 0   },
  { value: 'single_ext',   label: 'Single pitch extended height (3m)', sub: 'Mono-pitch, taller eaves',uplift: 100 },
  { value: 'dual_pitched', label: 'Dual pitched',                      sub: 'A-frame ridge roof',      uplift: 200 },
  { value: 'dual_extended',label: 'Dual pitched extended (4m)',        sub: 'Full-height apex',        uplift: 275 },
]

export const ELEC_OPTIONS = [
  { value: 'ext_lights',    label: 'External up & down lights',  price: 240 },
  { value: 'canopy_lights', label: 'Canopy downlights',          price: 280 },
  { value: 'smart_switch',  label: 'LCD smart light switch',     price: 75  },
  { value: 'cat6',          label: 'WiFi via Cat6a cable',       price: 595 },
  { value: 'smart_socket',  label: 'External smart socket',      price: 145 },
]

export const CLIMATE_OPTIONS = [
  { value: 'none',      label: 'None',                           price: 0    },
  { value: 'ac_2_5kw', label: 'Air con 2.5kW (heat & cool)',    price: 2190 },
  { value: 'ac_3_5kw', label: 'Air con 3.5kW (heat & cool)',    price: 2580 },
  { value: 'ac_5kw',   label: 'Air con 5kW (heat & cool)',      price: 3070 },
  { value: 'wall_heater',label: 'Electric panel heater',        price: 330  },
]

// ─── Spec types ─────────────────────────────────────────────────────────────
export interface DoorSpec {
  id: string
  key: string          // e.g. 'alu_bifold_4m'
  colour: string       // 'Anthracite Grey' | 'Black' | custom RAL
  position: string     // 'front' | 'left' | 'right' | 'rear'
  width_mm: number     // default derived from door type
  height_mm: number    // default 2100
}

// Default opening width implied by each door key
export const DOOR_DEFAULT_WIDTHS: Record<string, number> = {
  alu_french:    1800,
  sliding_2p_sm: 2200,
  sliding_2p_lg: 2850,
  sliding_4p:    3800,
  bifold_3p:     3000,
  bifold_5p:     4700,
}

export interface WindowSpec {
  id: string
  type: string         // from WINDOW_OPTIONS
  width_mm: number
  height_mm: number
  position: string
  count: number
  opening: boolean
  glazing: 'single' | 'double' | 'triple'
  colour: string
}

export interface SiteAssessment {
  id: string
  lead_id: string
  created_by: string
  created_at: string
  updated_at: string

  // Dimensions
  width_m: number | null
  depth_m: number | null
  height_eaves_m: number | null

  // Structure
  roof_type: string | null
  has_canopy: boolean
  canopy_depth_m: number | null
  has_side_canopy: boolean
  has_storage: boolean
  has_glass_corner: boolean
  has_skylight: boolean
  shape: string | null           // e.g. 'L-shape', 'standard'
  location_notes: string | null
  planning_type: string | null   // 'permitted_development' | 'full_planning' | 'tbc'

  // Decking
  has_decking: boolean
  decking_material: 'millboard' | 'yellow_balau' | null
  deck_w: number | null
  deck_d: number | null

  // Cladding
  cladding_good: string | null
  cladding_better: string | null
  cladding_best: string | null
  single_cladding: string | null
  tiers_enabled: boolean
  cladding_walls: number         // 1 = front only, 2 = front+side, 3 = front+2sides, 4 = all
  fireproofing: boolean
  fireproofing_walls: string | null
  secondary_cladding: string | null
  secondary_cladding_location: string | null

  // Doors & Windows
  doors: DoorSpec[]
  windows: WindowSpec[]

  // Electrics
  has_consumer_unit: boolean
  has_existing_swa: boolean
  cable_run_m: number | null
  downlight_count: number
  double_socket_count: number
  usb_socket_count: number
  electricals: string[]          // array of ELEC_OPTIONS values
  climate: string                // CLIMATE_OPTIONS value

  // Site
  ground_type: string | null
  access_notes: string | null
  landscaping_notes: string | null
  site_notes: string | null
  photo_urls: string[]
  sketch_data: string | null  // base64 PNG floor plan sketch

  // Extras
  has_portaloo: boolean
  integral_blinds_count: number  // number of glass units
  solar_glass_count: number      // number of glass units
}

// ─── Price estimate ──────────────────────────────────────────────────────────
export function estimatePrice(a: Partial<SiteAssessment>): number {
  const w = a.width_m ?? 4, d = a.depth_m ?? 3
  const sqm = w * d
  const clad = a.single_cladding || a.cladding_better || a.cladding_good || 'thermo_ayous'
  const r = PRICING.CLADDING[clad] ?? 245
  const walls = a.cladding_walls ?? 1

  function claddingCost() {
    if (walls === 1) return w * r
    if (walls === 2) return w * r + d * r
    if (walls === 3) return w * r + d * r * 2
    return (w + d) * r * 2
  }

  const structure = PRICING.BASE + sqm * PRICING.SQM
  const roof      = sqm * (PRICING.ROOF[a.roof_type ?? 'flat'] ?? 0)
  const cladding  = claddingCost()
  const canopy    = a.has_canopy ? 1000 + w * r / 2 : 0
  const sideCanopy= a.has_side_canopy ? 700 + 2 * r : 0
  const storage   = a.has_storage ? 1740 : 0
  const glassCorner = a.has_glass_corner ? 1450 : 0
  const skylight  = a.has_skylight ? 1400 : 0
  const deckSqm   = (a.deck_w ?? 3) * (a.deck_d ?? 2)
  const decking   = a.has_decking
    ? a.decking_material === 'yellow_balau'
      ? Math.round(deckSqm * 260 + 225)
      : Math.round(225 + 360 * deckSqm)  // millboard (default)
    : 0
  const doors     = (a.doors ?? []).reduce((s, dr) => s + (PRICING.DOORS[dr.key] ?? 0), 0)
  const windows   = (a.windows ?? []).reduce((s, win) => s + (PRICING.WINDOWS[win.type] ?? 0) * win.count, 0)
  const elec      = (a.electricals ?? []).reduce((s, e) => s + (PRICING.ELEC[e] ?? 0), 0)
  const climate   = PRICING.CLIMATE[a.climate ?? 'none'] ?? 0
  const portaloo  = a.has_portaloo ? PRICING.EXTRAS.portaloo : 0
  const blinds    = (a.integral_blinds_count ?? 0) * PRICING.EXTRAS.integral_blinds
  const solar     = (a.solar_glass_count ?? 0) * PRICING.EXTRAS.solar_glass

  return Math.round(structure + roof + cladding + canopy + sideCanopy + storage + glassCorner + skylight + decking + doors + windows + elec + climate + portaloo + blinds + solar)
}

export function poundStr(pence: number) {
  return `£${(pence / 100).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function poundK(p: number) {
  return `£${p.toLocaleString('en-GB')}`
}

// ─── Quote types ─────────────────────────────────────────────────────────────
export interface QuoteLineItem {
  id: string
  category: 'room' | 'electrics' | 'extras' | 'decking' | 'other'
  description: string
  amount_pence: number
  vat: boolean
}

export interface QuoteTier {
  key: 'good' | 'better' | 'best'
  label: string
  included: boolean
  cladding: string
  line_items: QuoteLineItem[]
}

export interface LeadQuote {
  id: string
  lead_id: string
  assessment_id: string | null
  created_by: string
  created_at: string
  updated_at: string
  status: 'draft' | 'sent' | 'accepted' | 'rejected'
  tiers: QuoteTier[]
  cover_note: string | null
  earliest_build_date: string | null
  pdf_url: string | null
  sent_at: string | null
  accepted_tier: string | null
}

export const TIER_DEFAULTS: QuoteTier[] = [
  { key: 'good',   label: 'Good',   included: true, cladding: 'thermo_ayous',   line_items: [] },
  { key: 'better', label: 'Better', included: true, cladding: 'charred_spruce', line_items: [] },
  { key: 'best',   label: 'Best',   included: true, cladding: 'millboard',      line_items: [] },
]

export function tierTotal(items: QuoteLineItem[]) {
  const exVat = items.reduce((s, i) => s + i.amount_pence, 0)
  const vat   = items.reduce((s, i) => s + (i.vat ? i.amount_pence * 0.2 : 0), 0)
  return { exVat, vat, incVat: exVat + vat }
}
