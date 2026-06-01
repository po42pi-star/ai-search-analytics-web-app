import type { LeadCard, SearchRunResponse } from "../types/search";

const API_BASE = "/api";

export async function fetchFiltersMeta() {
  const response = await fetch(`${API_BASE}/search/filters`);
  if (!response.ok) throw new Error("Не удалось загрузить параметры поиска");
  return response.json();
}

export async function runSearch(payload: unknown): Promise<SearchRunResponse> {
  const response = await fetch(`${API_BASE}/search/run`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Ошибка запуска поиска");
  return response.json();
}

export async function loadMore(payload: unknown): Promise<SearchRunResponse> {
  const response = await fetch(`${API_BASE}/search/more`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Не удалось загрузить ещё результаты");
  return response.json();
}

export async function exportLeads(
  sessionId: string,
  leadIds: string[],
  format: "csv" | "xlsx",
): Promise<Blob> {
  const response = await fetch(`${API_BASE}/search/export`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      session_id: sessionId,
      lead_ids: leadIds.length ? leadIds : null,
      format,
    }),
  });
  if (!response.ok) throw new Error("Ошибка экспорта");
  return response.blob();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function segmentLabel(segment: string): string {
  const map: Record<string, string> = {
    installer: "Монтаж",
    designer: "Проектирование",
    contractor: "Генподряд",
    industrial: "Промышленность",
  };
  return map[segment] || segment;
}

export function collectLeadIds(leads: LeadCard[]): string[] {
  return leads.map((lead) => lead.lead_id);
}
