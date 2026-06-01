import type { AnalyticsReport, AnalyticsRunResponse } from "../types/analytics";

const API_BASE = "/api";

export async function runAnalytics(
  leadIds: string[],
  userRole = "rop",
): Promise<AnalyticsRunResponse> {
  const response = await fetch(`${API_BASE}/analytics/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lead_ids: leadIds, user_role: userRole }),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.detail || "Ошибка запуска аналитики");
  }
  return response.json();
}

export async function getReport(reportId: string): Promise<AnalyticsReport> {
  const response = await fetch(`${API_BASE}/analytics/report/${reportId}`);
  if (!response.ok) throw new Error("Отчёт не найден");
  return response.json();
}

export async function markInWork(leadIds: string[]): Promise<void> {
  await fetch(`${API_BASE}/analytics/in-work`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lead_ids: leadIds }),
  });
}

export async function markQuestionUsed(questionId: string): Promise<void> {
  await fetch(`${API_BASE}/analytics/questions/${questionId}/used-in-call`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ used: true }),
  });
}

export async function exportAnalytics(
  reportIds: string[],
  format: "csv" | "xlsx",
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/analytics/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ report_ids: reportIds, format }),
  });
  if (!response.ok) throw new Error("Ошибка экспорта аналитики");
  return response.blob();
}

export function confidenceIcon(level: string): string {
  if (level === "ok") return "✅";
  if (level === "warning") return "⚠️";
  return "❌";
}

export function copyText(text: string) {
  navigator.clipboard.writeText(text);
}

export function questionsToText(questions: { text: string }[]): string {
  return questions.map((q, i) => `${i + 1}. ${q.text}`).join("\n");
}
