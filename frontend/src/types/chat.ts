export type ChatMode = "search" | "help";

export interface ChatContext {
  lead_id?: string | null;
  segment?: string | null;
  score?: number | null;
  page?: string | null;
  company_name?: string | null;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  interactionId?: string;
  sources?: { doc_id: string; section: string; score: number }[];
  fallbackUsed?: boolean;
}

export interface QuickAction {
  id: string;
  label: string;
  action_type: string;
}

export interface ChatMessageResponse {
  session_id: string;
  interaction_id: string;
  answer: string;
  sources: { doc_id: string; section: string; score: number }[];
  cache_hit: boolean;
  fallback_used: boolean;
  suggested_followups: string[];
  quick_actions: QuickAction[];
  escalation_used: boolean;
}
