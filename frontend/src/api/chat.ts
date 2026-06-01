import type { ChatContext, ChatMessageResponse, ChatMode } from "../types/chat";

const API_BASE = "/api";

export async function fetchSuggestions(
  mode: ChatMode,
  userRole: string,
  context: ChatContext,
): Promise<string[]> {
  const params = new URLSearchParams({ mode, user_role: userRole });
  if (context.lead_id) params.set("lead_id", context.lead_id);
  if (context.segment) params.set("segment", context.segment);
  if (context.score != null) params.set("score", String(context.score));
  if (context.page) params.set("page", context.page);
  const response = await fetch(`${API_BASE}/chat/suggestions?${params}`);
  if (!response.ok) return [];
  const body = await response.json();
  return body.suggestions || [];
}

export async function sendChatMessage(payload: {
  query: string;
  mode: ChatMode;
  user_role: string;
  session_id?: string | null;
  context: ChatContext;
}): Promise<ChatMessageResponse> {
  const response = await fetch(`${API_BASE}/chat/message`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error("Ошибка отправки сообщения");
  return response.json();
}

export async function streamChatMessage(
  payload: {
    query: string;
    mode: ChatMode;
    user_role: string;
    session_id?: string | null;
    context: ChatContext;
  },
  onToken: (token: string) => void,
  onDone?: (response: ChatMessageResponse) => void,
): Promise<void> {
  const response = await fetch(`${API_BASE}/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok || !response.body) {
    throw new Error("Ошибка стриминга");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const data = JSON.parse(line.slice(6));
      if (data.token) onToken(data.token);
      if (data.done && data.response && onDone) onDone(data.response);
    }
  }
}

export async function submitFeedback(
  interactionId: string,
  feedback: "positive" | "negative",
  reason?: string,
): Promise<void> {
  await fetch(`${API_BASE}/chat/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interaction_id: interactionId, feedback, reason }),
  });
}

export function clearChatSession(sessionId: string): Promise<void> {
  return fetch(`${API_BASE}/chat/session/clear`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId }),
  }).then(() => undefined);
}
