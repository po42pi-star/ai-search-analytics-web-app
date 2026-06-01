export interface CheckboxItem {
  id: string;
  label: string;
}

export interface CheckboxGroup {
  id: string;
  title: string;
  items: CheckboxItem[];
}

export interface ExtraFieldMeta {
  id: string;
  label: string;
  hint: string;
  placeholder: string;
}

export interface ScoreBreakdownItem {
  delta: number;
  reason: string;
  matched: boolean;
}

export interface LeadCard {
  lead_id: string;
  company_name: string;
  inn?: string | null;
  segment: string;
  region?: string | null;
  score: number;
  score_breakdown: ScoreBreakdownItem[];
  turnover_mln?: number | null;
  employees?: number | null;
  website?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  contact_email?: string | null;
  source: string;
  updated_at?: string | null;
}

export interface LeadGroup {
  key: string;
  title: string;
  leads: LeadCard[];
}

export interface SearchRunResponse {
  session_id: string;
  leads: LeadCard[];
  groups: LeadGroup[] | null;
  shown_count: number;
  total_count: number;
  has_more: boolean;
}

export interface AnalyticsContext {
  lead_id: string;
  segment: string;
  score: number;
}
