export type ConfidenceLevel = "ok" | "warning" | "error";

export interface AnalyticsItem {
  text: string;
  confidence: ConfidenceLevel;
  source?: string | null;
}

export interface AnalyticsBlock {
  title: string;
  items: AnalyticsItem[];
  summary?: string | null;
}

export interface RecommendedQuestion {
  question_id: string;
  text: string;
  source: string;
  methodology_tag?: string | null;
  category?: string | null;
  used_in_call?: string | null;
}

export interface AnalyticsReport {
  report_id: string;
  lead_id: string;
  company_name: string;
  segment: string;
  score: number;
  region?: string | null;
  mandatory: Record<string, AnalyticsBlock>;
  optional: Record<string, unknown>;
  question_set_id?: string | null;
  questions: RecommendedQuestion[];
  created_at: string;
}

export interface AnalyticsRunResponse {
  reports: AnalyticsReport[];
}
