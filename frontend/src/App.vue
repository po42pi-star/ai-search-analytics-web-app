<script setup lang="ts">
import { computed, ref, watch } from "vue";
import AnalyticsTab from "./components/analytics/AnalyticsTab.vue";
import AnalyticsModal from "./components/analytics/AnalyticsModal.vue";
import ChatWidget from "./components/chat/ChatWidget.vue";
import SearchTab from "./components/search/SearchTab.vue";
import { runAnalytics } from "./api/analytics";
import type { AnalyticsReport } from "./types/analytics";
import type { AnalyticsContext } from "./types/search";
import type { ChatContext } from "./types/chat";

const activeTab = ref<"search" | "analytics">("search");
const pendingAnalyticsLeadIds = ref<string[]>([]);
const quickReport = ref<AnalyticsReport | null>(null);
const analyticsTabRef = ref<InstanceType<typeof AnalyticsTab> | null>(null);
const chatContext = ref<ChatContext>({ page: "search" });

async function openAnalytics(context: AnalyticsContext) {
  activeTab.value = "analytics";
  pendingAnalyticsLeadIds.value = [context.lead_id];
  chatContext.value = {
    lead_id: context.lead_id,
    segment: context.segment,
    score: context.score,
    page: "analytics",
  };
  try {
    const response = await runAnalytics([context.lead_id]);
    if (response.reports[0]) {
      quickReport.value = response.reports[0];
    }
  } catch {
    quickReport.value = null;
  }
}

function openBatchAnalytics(leadIds: string[]) {
  pendingAnalyticsLeadIds.value = leadIds.slice(0, 5);
  activeTab.value = "analytics";
  quickReport.value = null;
  chatContext.value = { page: "analytics" };
  analyticsTabRef.value?.refresh(pendingAnalyticsLeadIds.value);
}

function onChat(payload: {
  lead_id: string;
  segment: string;
  score: number;
  company_name?: string;
}) {
  chatContext.value = {
    lead_id: payload.lead_id,
    segment: payload.segment,
    score: payload.score,
    company_name: payload.company_name,
    page: activeTab.value,
  };
}

const chatPage = computed(() => activeTab.value);

watch(activeTab, (tab) => {
  chatContext.value = { ...chatContext.value, page: tab };
});
</script>

<template>
  <div>
    <nav class="tabs">
      <button
        class="tab-btn"
        :class="{ active: activeTab === 'search' }"
        type="button"
        @click="activeTab = 'search'"
      >
        Поиск
      </button>
      <button
        class="tab-btn"
        :class="{ active: activeTab === 'analytics' }"
        type="button"
        @click="activeTab = 'analytics'"
      >
        Аналитика
      </button>
    </nav>

    <SearchTab
      v-show="activeTab === 'search'"
      @open-analytics="openAnalytics"
      @batch-analytics="openBatchAnalytics"
      @chat="onChat"
    />

    <AnalyticsTab
      v-show="activeTab === 'analytics'"
      ref="analyticsTabRef"
      :pending-lead-ids="pendingAnalyticsLeadIds"
      :initial-context="null"
      @chat="onChat"
    />

    <AnalyticsModal
      v-if="quickReport"
      :report="quickReport"
      @close="quickReport = null"
      @chat="onChat"
    />

    <ChatWidget
      :context="chatContext"
      :page="chatPage"
      user-role="rop"
      @open-analytics="(id) => openAnalytics({ lead_id: id, segment: chatContext.segment || 'installer', score: chatContext.score || 0 })"
      @export-lead="() => {}"
    />
  </div>
</template>
