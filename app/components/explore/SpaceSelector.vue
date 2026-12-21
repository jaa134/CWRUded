<script setup lang="ts">
  import { Check, ExternalLink } from "@lucide/vue";
  import { capacity, level, rooms } from "~/lib/occupancy";
  import { clock } from "~/lib/time";
  import type { Place } from "~/data/places";
  import { breakdowns } from "~/data/spaces";
  import { photos } from "~/data/photos";

  const props = defineProps<{ place: Place; overall: number | null }>();
  const { day, time, forecast, space } = useCampus();
  const info = computed(() => breakdowns[props.place.id]);

  const guide = computed(
    () =>
      info.value?.guide ?? (props.place.activities.includes("Housing") ? photos[props.place.id]?.source : undefined),
  );

  const rows = computed(() => [
    { name: "Overall", detail: "", level: props.overall },
    ...rooms(props.place, day.value, time.value, props.overall),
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

    <p
      v-if="place.access"
      class="space-note"
    >
      {{ place.access }}
    </p>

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
          <strong>
            {{ row.name }}
            <Check
              v-if="i === 0 ? !space : space === row.name"
              :size="14"
            />
          </strong>
          <small v-if="row.detail">{{ row.detail }}</small>
        </span>

        <span class="occupancy">
          <span
            v-if="row.level !== null"
            class="meter"
            aria-hidden="true"
          >
            <i :style="{ width: row.level + '%' }" />
          </span>
          <b>{{ capacity(row.level, forecast) }}</b>
        </span>
      </button>
    </div>

    <a
      v-if="guide"
      class="space-guide"
      :href="guide"
      target="_blank"
      rel="noopener"
    >
      CWRU building guide
      <ExternalLink :size="13" />
    </a>
  </section>
</template>
