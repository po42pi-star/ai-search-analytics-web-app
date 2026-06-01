<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import {
  collectLeadIds,
  downloadBlob,
  exportLeads,
  fetchFiltersMeta,
  loadMore,
  runSearch,
} from "../../api/search";
import type {
  AnalyticsContext,
  CheckboxGroup,
  ExtraFieldMeta,
  LeadCard,
  LeadGroup,
} from "../../types/search";
import LeadCardView from "./LeadCard.vue";

const emit = defineEmits<{
  openAnalytics: [context: AnalyticsContext];
  batchAnalytics: [leadIds: string[]];
  chat: [
    payload: {
      lead_id: string;
      segment: string;
      score: number;
      company_name: string;
    },
  ];
}>();

const checkboxGroups = ref<CheckboxGroup[]>([]);
const extraFieldsMeta = ref<ExtraFieldMeta[]>([]);
const sortOptions = ref<{ id: string; label: string }[]>([]);
const groupOptions = ref<{ id: string; label: string }[]>([]);

const selectedCheckboxes = ref<string[]>([]);
const extra = reactive<Record<string, string>>({});
const sortBy = ref("score_desc");
const groupBy = ref("none");
const showExtra = ref(false);

const loading = ref(false);
const error = ref("");
const sessionId = ref<string | null>(null);
const leads = ref<LeadCard[]>([]);
const groups = ref<LeadGroup[] | null>(null);
const shownCount = ref(0);
const totalCount = ref(0);
const hasMore = ref(false);
const selectedLeadIds = ref<string[]>([]);
const shownLeadIds = ref<string[]>([]);

const userRole = "rop";

onMounted(async () => {
  try {
    const meta = await fetchFiltersMeta();
    checkboxGroups.value = meta.checkbox_groups;
    extraFieldsMeta.value = meta.extra_fields;
    sortOptions.value = meta.sort_options;
    groupOptions.value = meta.group_options;
    for (const field of meta.extra_fields) {
      extra[field.id] = "";
    }
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Ошибка загрузки формы";
  }
});

const progressLabel = computed(
  () => `Показано ${shownCount.value} из ${totalCount.value}`,
);

function toggleCheckbox(id: string, checked: boolean) {
  if (checked) {
    selectedCheckboxes.value = [...new Set([...selectedCheckboxes.value, id])];
  } else {
    selectedCheckboxes.value = selectedCheckboxes.value.filter((item) => item !== id);
  }
}

function toggleLeadSelection(leadId: string) {
  if (selectedLeadIds.value.includes(leadId)) {
    selectedLeadIds.value = selectedLeadIds.value.filter((id) => id !== leadId);
  } else {
    selectedLeadIds.value = [...selectedLeadIds.value, leadId];
  }
}

function applyResponse(response: Awaited<ReturnType<typeof runSearch>>, append: boolean) {
  sessionId.value = response.session_id;
  leads.value = append ? [...leads.value, ...response.leads] : response.leads;
  groups.value = response.groups;
  shownCount.value = response.shown_count;
  totalCount.value = response.total_count;
  hasMore.value = response.has_more;
  shownLeadIds.value = append
    ? [...shownLeadIds.value, ...collectLeadIds(response.leads)]
    : collectLeadIds(response.leads);
}

async function startSearch() {
  loading.value = true;
  error.value = "";
  selectedLeadIds.value = [];
  shownLeadIds.value = [];
  try {
    const response = await runSearch({
      user_role: userRole,
      filters: {
        checkboxes: selectedCheckboxes.value,
        extra: { ...extra },
      },
      sort_by: sortBy.value,
      group_by: groupBy.value,
    });
    applyResponse(response, false);
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Ошибка поиска";
  } finally {
    loading.value = false;
  }
}

async function showMore() {
  if (!sessionId.value) return;
  loading.value = true;
  error.value = "";
  try {
    const response = await loadMore({
      session_id: sessionId.value,
      exclude_lead_ids: shownLeadIds.value,
      sort_by: sortBy.value,
      group_by: groupBy.value,
    });
    applyResponse(response, true);
  } catch (err) {
    error.value = err instanceof Error ? err.message : "Ошибка пагинации";
  } finally {
    loading.value = false;
  }
}

async function handleExport(format: "csv" | "xlsx") {
  if (!sessionId.value) return;
  const ids = selectedLeadIds.value.length ? selectedLeadIds.value : collectLeadIds(leads.value);
  const blob = await exportLeads(sessionId.value, ids, format);
  downloadBlob(blob, format === "csv" ? "leads.csv" : "leads.xlsx");
}

function onChat(payload: {
  lead_id: string;
  segment: string;
  score: number;
  company_name: string;
}) {
  emit("chat", payload);
}
</script>

<template>
  <section class="panel">
    <h1>🔍 Поиск потенциальных клиентов</h1>

    <div v-for="group in checkboxGroups" :key="group.id">
      <h3 class="group-title">{{ group.title }}</h3>
      <div class="checkbox-grid">
        <label v-for="item in group.items" :key="item.id">
          <input
            type="checkbox"
            :checked="selectedCheckboxes.includes(item.id)"
            @change="toggleCheckbox(item.id, ($event.target as HTMLInputElement).checked)"
          />
          {{ item.label }}
        </label>
      </div>
    </div>

    <div class="extra-fields">
      <button class="secondary-btn" type="button" @click="showExtra = !showExtra">
        {{ showExtra ? "Скрыть" : "Раскрыть" }} дополнительные параметры
      </button>
      <div v-if="showExtra">
        <div v-for="field in extraFieldsMeta" :key="field.id" class="extra-field">
          <label :for="field.id">{{ field.label }}</label>
          <input :id="field.id" v-model="extra[field.id]" :placeholder="field.placeholder" />
          <div class="hint">💡 {{ field.hint }}</div>
        </div>
      </div>
    </div>

    <div class="toolbar">
      <button class="primary-btn" type="button" :disabled="loading" @click="startSearch">
        ▶ Запустить поиск
      </button>
      <button
        class="secondary-btn"
        type="button"
        :disabled="selectedLeadIds.length === 0 || selectedLeadIds.length > 5"
        @click="emit('batchAnalytics', selectedLeadIds)"
      >
        📊 Запустить аналитику ({{ selectedLeadIds.length }}/5)
      </button>
    </div>

    <div v-if="sessionId" class="toolbar">
      <label>
        Сортировка
        <select v-model="sortBy">
          <option v-for="option in sortOptions" :key="option.id" :value="option.id">
            {{ option.label }}
          </option>
        </select>
      </label>
      <label>
        Группировка
        <select v-model="groupBy">
          <option v-for="option in groupOptions" :key="option.id" :value="option.id">
            {{ option.label }}
          </option>
        </select>
      </label>
      <button class="secondary-btn" type="button" @click="handleExport('csv')">Экспорт CSV</button>
      <button class="secondary-btn" type="button" @click="handleExport('xlsx')">Экспорт Excel</button>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="sessionId" class="status">{{ progressLabel }}</p>

    <template v-if="groups && groupBy !== 'none'">
      <div v-for="group in groups" :key="group.key">
        <h3 class="group-title">{{ group.title }}</h3>
        <LeadCardView
          v-for="lead in group.leads"
          :key="lead.lead_id"
          :lead="lead"
          :selected="selectedLeadIds.includes(lead.lead_id)"
          @toggle="toggleLeadSelection"
          @analytics="emit('openAnalytics', $event)"
          @chat="onChat"
        />
      </div>
    </template>
    <template v-else>
      <LeadCardView
        v-for="lead in leads"
        :key="lead.lead_id"
        :lead="lead"
        :selected="selectedLeadIds.includes(lead.lead_id)"
        @toggle="toggleLeadSelection"
        @analytics="emit('openAnalytics', $event)"
        @chat="onChat"
      />
    </template>

    <div v-if="hasMore" class="toolbar">
      <button class="secondary-btn" type="button" :disabled="loading" @click="showMore">
        Показать ещё 20 компаний
      </button>
    </div>
  </section>
</template>
