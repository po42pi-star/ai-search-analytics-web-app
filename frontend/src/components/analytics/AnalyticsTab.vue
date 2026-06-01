<script setup lang="ts">
import { computed, ref } from "vue";
import {
  confidenceIcon,
  copyText,
  exportAnalytics,
  markInWork,
  questionsToText,
  runAnalytics,
} from "../../api/analytics";
import { downloadBlob, segmentLabel } from "../../api/search";
import type { AnalyticsContext } from "../../types/search";
import type { AnalyticsReport } from "../../types/analytics";
import AnalyticsModal from "./AnalyticsModal.vue";

const props = defineProps<{
  pendingLeadIds: string[];
  initialContext: AnalyticsContext | null;
}>();

const emit = defineEmits<{
  openFromSearch: [leadIds: string[]];
  chat: [leadId: string];
}>();

const reports = ref<AnalyticsReport[]>([]);
const expanded = ref<Record<string, boolean>>({});
const loading = ref(false);
const error = ref("");
const modalReport = ref<AnalyticsReport | null>(null);
const segmentFilter = ref("all");
const sortBy = ref<"score" | "name">("score");

const filteredReports = computed(() => {
  let list = [...reports.value];
  if (segmentFilter.value !== "all") {
    list = list.filter((r) => r.segment === segmentFilter.value);
  }
  if (sortBy.value === "name") {
    list.sort((a, b) => a.company_name.localeCompare(b.company_name));
  } else {
    list.sort((a, b) => b.score - a.score);
  }
  return list;
});

async function refresh(leadIds: string[]) {
  if (!leadIds.length) return;
  loading.value = true;
  error.value = "";
  try {
    const response = await runAnalytics(leadIds.slice(0, 5));
    reports.value = response.reports;
    if (props.initialContext && response.reports.length === 1) {
      modalReport.value = response.reports[0];
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Ошибка аналитики";
  } finally {
    loading.value = false;
  }
}

function toggleExpand(reportId: string) {
  expanded.value[reportId] = !expanded.value[reportId];
}

function openModal(report: AnalyticsReport) {
  modalReport.value = report;
}

async function runBatch() {
  await refresh(props.pendingLeadIds);
}

async function exportAll(format: "csv" | "xlsx") {
  const ids = reports.value.map((r) => r.report_id);
  if (!ids.length) return;
  const blob = await exportAnalytics(ids, format);
  downloadBlob(blob, format === "csv" ? "analytics_all.csv" : "analytics_all.xlsx");
}

async function allInWork() {
  await markInWork(reports.value.map((r) => r.lead_id));
}

defineExpose({ refresh });

if (props.pendingLeadIds.length) {
  refresh(props.pendingLeadIds);
} else if (props.initialContext) {
  refresh([props.initialContext.lead_id]);
}
</script>

<template>
  <section class="panel">
    <div class="toolbar">
      <h2>📊 Аналитика по лидам</h2>
      <button
        v-if="pendingLeadIds.length"
        class="primary-btn"
        type="button"
        :disabled="loading || pendingLeadIds.length > 5"
        @click="runBatch"
      >
        Запустить аналитику ({{ pendingLeadIds.length }})
      </button>
      <button class="secondary-btn" type="button" :disabled="!reports.length" @click="exportAll('csv')">
        📤 Экспорт всех
      </button>
      <button class="secondary-btn" type="button" :disabled="!reports.length" @click="allInWork">
        ✅ Все в работу
      </button>
    </div>

    <div class="toolbar">
      <label>
        Фильтр
        <select v-model="segmentFilter">
          <option value="all">Все сегменты</option>
          <option value="installer">Монтаж</option>
          <option value="designer">Проектирование</option>
          <option value="contractor">Генподряд</option>
          <option value="industrial">Промышленность</option>
        </select>
      </label>
      <label>
        Сортировка
        <select v-model="sortBy">
          <option value="score">Скоринг</option>
          <option value="name">Алфавит</option>
        </select>
      </label>
    </div>

    <p v-if="pendingLeadIds.length > 5" class="error">Пакетная аналитика: максимум 5 компаний</p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading" class="status">Анализируем лиды…</p>
    <p v-if="!reports.length && !loading" class="hint">
      Отметьте до 5 лидов во вкладке «Поиск» или нажмите 🔍 в карточке лида.
    </p>

    <article v-for="report in filteredReports" :key="report.report_id" class="lead-card">
      <div class="lead-header">
        <div>
          <strong>{{ report.company_name }}</strong> ⭐{{ report.score }}
          <button class="link-btn" type="button" @click="toggleExpand(report.report_id)">
            {{ expanded[report.report_id] ? "▼ Свернуть" : "▶ Развернуть" }}
          </button>
          <div class="lead-meta">
            📍 {{ report.region || "—" }} | 🏗 {{ segmentLabel(report.segment) }} |
            🏆 {{ report.mandatory.tenders?.summary || "тендеры: н/д" }}
          </div>
          <div class="lead-meta">
            👤 {{ report.mandatory.contacts?.summary || "ЛПР: н/д" }} |
            {{ report.mandatory.risks?.summary || "риски: н/д" }}
          </div>
        </div>
        <button class="secondary-btn" type="button" @click="openModal(report)">🔍</button>
      </div>

      <div v-if="expanded[report.report_id]" class="analytics-block">
        <div v-for="(block, key) in report.mandatory" :key="key">
          <h4>{{ block.title }}</h4>
          <ul>
            <li v-for="(item, idx) in block.items" :key="idx">
              {{ confidenceIcon(item.confidence) }} {{ item.text }}
            </li>
          </ul>
        </div>
        <button class="secondary-btn" type="button" @click="copyText(questionsToText(report.questions))">
          📋 Вопросы
        </button>
        <button class="secondary-btn" type="button" @click="exportAnalytics([report.report_id], 'csv').then(b => downloadBlob(b, 'report.csv'))">
          📤 Экспорт
        </button>
        <button class="secondary-btn" type="button" @click="markInWork([report.lead_id])">✅ В работу</button>
      </div>
    </article>

    <AnalyticsModal
      v-if="modalReport"
      :report="modalReport"
      @close="modalReport = null"
      @chat="emit('chat', $event)"
    />
  </section>
</template>
