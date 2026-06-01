<script setup lang="ts">
import { segmentLabel } from "../../api/search";
import type { AnalyticsContext, LeadCard } from "../../types/search";

const props = defineProps<{
  lead: LeadCard;
  selected: boolean;
}>();

const emit = defineEmits<{
  toggle: [leadId: string];
  analytics: [context: AnalyticsContext];
  chat: [
    payload: {
      lead_id: string;
      segment: string;
      score: number;
      company_name: string;
    },
  ];
}>();

function openAnalytics() {
  emit("analytics", {
    lead_id: props.lead.lead_id,
    segment: props.lead.segment,
    score: props.lead.score,
  });
}
</script>

<template>
  <article class="lead-card">
    <div class="lead-header">
      <div>
        <strong>{{ lead.company_name }}</strong>
        <div class="lead-meta">
          📍 {{ lead.region || "Регион не указан" }} |
          🏗 {{ segmentLabel(lead.segment) }} |
          💰 {{ lead.turnover_mln ? `${lead.turnover_mln} млн` : "н/д" }} |
          👥 {{ lead.employees ?? "н/д" }}
        </div>
        <div class="lead-meta" v-if="lead.contact_name || lead.contact_phone">
          👤 {{ lead.contact_name || "ЛПР не указан" }}
          <span v-if="lead.contact_phone">| 📞 {{ lead.contact_phone }}</span>
        </div>
      </div>
      <div class="score-badge">
        ⭐ {{ lead.score }} ⓘ
        <div class="score-tooltip">
          <div>Скоринг: {{ lead.score }}/100</div>
          <div v-for="(item, index) in lead.score_breakdown" :key="index">
            {{ item.matched ? "✓" : "✗" }} {{ item.delta > 0 ? "+" : "" }}{{ item.delta }}:
            {{ item.reason }}
          </div>
        </div>
      </div>
    </div>
    <div class="lead-actions">
      <label>
        <input
          type="checkbox"
          :checked="selected"
          @change="emit('toggle', lead.lead_id)"
        />
        Выбрать
      </label>
      <button class="secondary-btn" type="button" @click="openAnalytics">🔍 Аналитика</button>
      <button
        class="secondary-btn"
        type="button"
        @click="
          emit('chat', {
            lead_id: lead.lead_id,
            segment: lead.segment,
            score: lead.score,
            company_name: lead.company_name,
          })
        "
      >
        💬 Чат
      </button>
    </div>
  </article>
</template>
