<script setup lang="ts">
  import { Check, ExternalLink } from "@lucide/vue";
  import { capacity, clock, crowd, level, type Place } from "../data/campus";
  import { breakdowns, rooms } from "../data/spaces";

  const props = defineProps<{ place: Place }>();
  const { day, time, forecast, space } = useCampus();
  const info = computed(() => breakdowns[props.place.id]);
  const rows = computed(() => [
    { name: "Overall", detail: "", level: crowd(props.place, day.value, time.value) },
    ...rooms(props.place, day.value, time.value),
  ]);
</script>

<template>
  <section
    v-if="info"
    class="detail-section space-selector"
  >
    <div class="space-heading">
      <h3>{{ info.type === "Floor" ? "By floor" : "By area" }}</h3>
      <span>{{ clock(time) }}</span>
    </div>
    <div
      class="space-list"
      role="group"
      :aria-label="info.type + ' for chart and visit'"
    >
      <button
        v-for="(row, i) in rows"
        :key="row.name"
        class="room"
        :class="level(row.level)"
        :aria-pressed="i === 0 ? !space : space === row.name"
        @click="space = i === 0 ? undefined : row.name"
      >
        <span class="space-copy">
          <strong
            >{{ row.name
            }}<Check
              v-if="i === 0 ? !space : space === row.name"
              :size="14"
          /></strong>
          <small v-if="row.detail">{{ row.detail }}</small>
        </span>
        <span class="occupancy">
          <span
            v-if="row.level !== null"
            class="meter"
            aria-hidden="true"
            ><i :style="{ width: row.level + '%' }"
          /></span>
          <b>{{ capacity(row.level, forecast) }}</b>
        </span>
      </button>
    </div>
    <a
      v-if="info.guide"
      class="space-guide"
      :href="info.guide"
      target="_blank"
      rel="noopener"
      >CWRU building guide <ExternalLink :size="13"
    /></a>
  </section>
</template>
