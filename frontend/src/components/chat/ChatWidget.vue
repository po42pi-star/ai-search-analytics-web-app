<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import {
  clearChatSession,
  fetchSuggestions,
  sendChatMessage,
  streamChatMessage,
  submitFeedback,
} from "../../api/chat";
import type { ChatContext, ChatMessage, ChatMode } from "../../types/chat";

const props = defineProps<{
  userRole?: string;
  context: ChatContext;
  page?: string;
}>();

const emit = defineEmits<{
  openAnalytics: [leadId: string];
  exportLead: [leadId: string];
}>();

const open = ref(false);
const mode = ref<ChatMode>("search");
const input = ref("");
const loading = ref(false);
const sessionId = ref<string | null>(null);
const messages = ref<ChatMessage[]>([]);
const suggestions = ref<string[]>([]);
const draftKey = "nevatom_chat_draft";
const feedbackReason = ref("");
const showFeedbackForm = ref<string | null>(null);

const userRole = computed(() => props.userRole || "rop");

const fullContext = computed<ChatContext>(() => ({
  ...props.context,
  page: props.page || props.context.page,
}));

async function loadSuggestions() {
  suggestions.value = await fetchSuggestions(mode.value, userRole.value, fullContext.value);
}

watch([mode, () => props.context.lead_id], () => {
  if (open.value) loadSuggestions();
});

onMounted(() => {
  const draft = localStorage.getItem(draftKey);
  if (draft) input.value = draft;
  window.addEventListener("keydown", onKeydown);
});

onUnmounted(() => {
  window.removeEventListener("keydown", onKeydown);
});

function onKeydown(event: KeyboardEvent) {
  if (event.ctrlKey && event.key.toLowerCase() === "k") {
    event.preventDefault();
    toggleOpen();
  }
  if (event.key === "Escape" && open.value) {
    open.value = false;
  }
}

function toggleOpen() {
  open.value = !open.value;
  if (open.value) loadSuggestions();
}

async function switchMode(newMode: ChatMode) {
  mode.value = newMode;
  if (sessionId.value) await clearChatSession(sessionId.value);
  sessionId.value = null;
  messages.value = [];
  await loadSuggestions();
}

async function sendMessage(text?: string) {
  const query = (text || input.value).trim();
  if (!query || loading.value) return;
  input.value = "";
  localStorage.removeItem(draftKey);
  loading.value = true;
  messages.value.push({ role: "user", content: query });

  const assistant: ChatMessage = { role: "assistant", content: "" };
  messages.value.push(assistant);

  try {
    const useStream = true;
    if (useStream) {
      await streamChatMessage(
        {
          query,
          mode: mode.value,
          user_role: userRole.value,
          session_id: sessionId.value,
          context: fullContext.value,
        },
        (token) => {
          assistant.content += token;
        },
        (response) => {
          sessionId.value = response.session_id;
          assistant.interactionId = response.interaction_id;
          assistant.sources = response.sources;
          assistant.fallbackUsed = response.fallback_used;
          suggestions.value = response.suggested_followups;
        },
      );
    } else {
      const response = await sendChatMessage({
        query,
        mode: mode.value,
        user_role: userRole.value,
        session_id: sessionId.value,
        context: fullContext.value,
      });
      sessionId.value = response.session_id;
      assistant.content = response.answer;
      assistant.interactionId = response.interaction_id;
      assistant.sources = response.sources;
      assistant.fallbackUsed = response.fallback_used;
      suggestions.value = response.suggested_followups;
    }
  } catch {
    assistant.content =
      "Сейчас я временно не могу обратиться к базе знаний. Попробуйте через минуту.";
  } finally {
    loading.value = false;
  }
}

function saveDraft() {
  localStorage.setItem(draftKey, input.value);
}

function useSuggestion(text: string) {
  sendMessage(text);
}

function handleQuickAction(actionType: string) {
  if (actionType === "open_analytics" && props.context.lead_id) {
    emit("openAnalytics", props.context.lead_id);
  }
  if (actionType === "export_lead" && props.context.lead_id) {
    emit("exportLead", props.context.lead_id);
  }
  if (actionType === "copy_questions") {
    const text = messages.value
      .filter((m) => m.role === "assistant")
      .map((m) => m.content)
      .join("\n");
    navigator.clipboard.writeText(text);
  }
}

async function sendFeedback(interactionId: string, positive: boolean) {
  if (!positive) {
    showFeedbackForm.value = interactionId;
    return;
  }
  await submitFeedback(interactionId, "positive");
}

async function confirmNegativeFeedback(interactionId: string) {
  await submitFeedback(interactionId, "negative", feedbackReason.value);
  showFeedbackForm.value = null;
  feedbackReason.value = "";
}
</script>

<template>
  <div class="chat-widget-root">
    <button v-if="!open" class="chat-fab" type="button" title="Помощник (Ctrl+K)" @click="toggleOpen">
      🤖
    </button>

    <div v-else class="chat-panel panel">
      <div class="chat-header">
        <strong>🤖 Помощник НЕВАТОМ</strong>
        <div>
          <button class="link-btn" type="button" title="Очистить" @click="switchMode(mode)">↺</button>
          <button class="secondary-btn" type="button" @click="open = false">✕</button>
        </div>
      </div>

      <div class="chat-modes">
        <button
          :class="['tab-btn', { active: mode === 'search' }]"
          type="button"
          @click="switchMode('search')"
        >
          🔍 Поиск
        </button>
        <button
          :class="['tab-btn', { active: mode === 'help' }]"
          type="button"
          @click="switchMode('help')"
        >
          ❓ Справка
        </button>
      </div>

      <div class="chat-history">
        <div
          v-for="(msg, idx) in messages"
          :key="idx"
          :class="['chat-bubble', msg.role]"
        >
          <div v-html="msg.content.replace(/\n/g, '<br>')"></div>
          <div v-if="msg.sources?.length" class="chat-sources">
            <strong>📚 Источники:</strong>
            <div v-for="s in msg.sources" :key="s.doc_id">• {{ s.doc_id }} → {{ s.section }}</div>
          </div>
          <div v-if="msg.role === 'assistant' && msg.interactionId" class="chat-feedback">
            <button type="button" class="link-btn" @click="sendFeedback(msg.interactionId!, true)">👍</button>
            <button type="button" class="link-btn" @click="sendFeedback(msg.interactionId!, false)">👎</button>
            <div v-if="showFeedbackForm === msg.interactionId" class="feedback-form">
              <select v-model="feedbackReason">
                <option value="">Причина</option>
                <option value="off_topic">Не по теме</option>
                <option value="too_generic">Слишком общий</option>
                <option value="no_source">Нет источника</option>
                <option value="other">Другое</option>
              </select>
              <button type="button" class="secondary-btn" @click="confirmNegativeFeedback(msg.interactionId!)">
                Отправить
              </button>
            </div>
          </div>
        </div>
        <p v-if="loading" class="hint">Бот печатает…</p>
      </div>

      <div class="chat-input-row">
        <textarea
          v-model="input"
          rows="2"
          maxlength="500"
          placeholder="Введите вопрос..."
          @input="saveDraft"
          @keydown.enter.exact.prevent="sendMessage()"
        />
        <button class="primary-btn" type="button" :disabled="loading || !input.trim()" @click="sendMessage()">
          ➤
        </button>
      </div>

      <div class="chat-suggestions">
        <div class="hint">💡 Подсказки:</div>
        <button
          v-for="s in suggestions"
          :key="s"
          class="suggestion-chip"
          type="button"
          @click="useSuggestion(s)"
        >
          {{ s }}
        </button>
      </div>
    </div>
  </div>
</template>
