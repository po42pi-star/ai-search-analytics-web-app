<script setup lang="ts">
import { ref } from "vue";
import {
  confidenceIcon,
  copyText,
  exportAnalytics,
  markInWork,
  markQuestionUsed,
  questionsToText,
} from "../../api/analytics";
import { downloadBlob, segmentLabel } from "../../api/search";
import type { AnalyticsReport } from "../../types/analytics";

const props = defineProps<{
  report: AnalyticsReport;
}>();

const emit = defineEmits<{
  close: [];
  chat: [
    payload: {
      lead_id: string;
      segment: string;
      score: number;
      company_name: string;
    },
  ];
}>();

const showOptional = ref(false);
const usedQuestions = ref<Set<string>>(new Set());

async function copyQuestions() {
  copyText(questionsToText(props.report.questions));
}

async function copyContacts() {
  const contacts = props.report.mandatory.contacts;
  const lines = (contacts?.items || []).map((item) => item.text);
  if (contacts?.summary) lines.unshift(contacts.summary);
  copyText(lines.join("\n"));
}

async function setInWork() {
  await markInWork([props.report.lead_id]);
}

async function exportReport(format: "csv" | "xlsx") {
  const blob = await exportAnalytics([props.report.report_id], format);
  downloadBlob(blob, format === "csv" ? "analytics.csv" : "analytics.xlsx");
}

async function toggleQuestionUsed(questionId: string) {
  await markQuestionUsed(questionId);
  usedQuestions.value.add(questionId);
}
</script>

<template>
  <div class="modal-overlay" @click.self="emit('close')">
    <div class="modal panel">
      <div class="modal-header">
        <h2>🔍 Аналитика: {{ report.company_name }}</h2>
        <button class="secondary-btn" type="button" @click="emit('close')">✕</button>
      </div>
      <p class="lead-meta">
        📍 {{ report.region || "—" }} | 🏗 {{ segmentLabel(report.segment) }} | ⭐
        {{ report.score }}/100
      </p>

      <section v-for="(block, key) in report.mandatory" :key="key" class="analytics-block">
        <h3>{{ block.title }}</h3>
        <p v-if="block.summary" class="block-summary">{{ block.summary }}</p>
        <ul>
          <li v-for="(item, idx) in block.items" :key="idx">
            {{ confidenceIcon(item.confidence) }} {{ item.text }}
          </li>
        </ul>
        <button
          v-if="key === 'contacts'"
          class="secondary-btn"
          type="button"
          @click="copyContacts"
        >
          📋 Скопировать контакты
        </button>
      </section>

      <button class="secondary-btn" type="button" @click="showOptional = !showOptional">
        {{ showOptional ? "Скрыть" : "▶ Показать ещё" }} (опциональные блоки)
      </button>

      <template v-if="showOptional">
        <section
          v-if="report.optional.product_hypotheses"
          class="analytics-block"
        >
          <h3>💡 {{ (report.optional.product_hypotheses as { title: string }).title }}</h3>
          <ul>
            <li
              v-for="(item, idx) in (report.optional.product_hypotheses as { items: { text: string }[] }).items"
              :key="idx"
            >
              • {{ item.text }}
            </li>
          </ul>
        </section>

        <section class="analytics-block">
          <h3>❓ Рекомендованные вопросы ({{ report.questions.length }})</h3>
          <ol>
            <li v-for="(q, idx) in report.questions" :key="q.question_id">
              {{ q.text }}
              <button
                v-if="!usedQuestions.has(q.question_id)"
                class="link-btn"
                type="button"
                @click="toggleQuestionUsed(q.question_id)"
              >
                ✅ Использовал в звонке
              </button>
              <span v-else class="hint">отмечено</span>
            </li>
          </ol>
          <button class="secondary-btn" type="button" @click="copyQuestions">
            📋 Скопировать все вопросы
          </button>
        </section>

        <section
          v-if="report.optional.checklist"
          class="analytics-block"
        >
          <h3>🎯 {{ (report.optional.checklist as { title: string }).title }}</h3>
          <ul>
            <li
              v-for="(item, idx) in (report.optional.checklist as { items: { text: string }[] }).items"
              :key="idx"
            >
              ☐ {{ item.text }}
            </li>
          </ul>
        </section>
      </template>

      <div class="toolbar">
        <button
          class="secondary-btn"
          type="button"
          @click="
            emit('chat', {
              lead_id: report.lead_id,
              segment: report.segment,
              score: report.score,
              company_name: report.company_name,
            })
          "
        >
          💬 Спросить у чат-бота
        </button>
        <button class="secondary-btn" type="button" @click="exportReport('csv')">📤 Экспорт</button>
        <button class="primary-btn" type="button" @click="setInWork">✅ В работу</button>
      </div>
    </div>
  </div>
</template>
