<script setup lang="ts">
  import { ChevronRight, Bookmark, CalendarRange } from "@lucide/vue";
  import { crowd, capacity, level } from "~/lib/occupancy";
  import { clock } from "~/lib/time";
  import { activeEvents } from "~/data/events";
  import { nextQuietTime } from "~/lib/planning";
  import { comparisonLimit, trendSeries } from "~/lib/trends";

  const { time, day, forecast, compared, saved, showPlace, panel } = useCampus();
  const series = computed(() => trendSeries(compared.value, day.value));

  const readings = computed(() =>
    series.value.map((line) => ({
      ...line,
      occupancy: crowd(line.destination, day.value, time.value),
      next: nextQuietTime(line.destination, day.value, time.value),
      event: activeEvents(line.destination, day.value, time.value)[0],
    })),
  );
</script>

<template>
  <div class="page-wrap trends-page">
    <div class="page-title">
      <div>
        <h1>Crowd trends</h1>
        <p>Compare up to three places across the day.</p>
      </div>

      <button
        v-if="saved.length"
        class="secondary"
        aria-label="Use saved places"
        @click="compared = saved.slice(0, comparisonLimit)"
      >
        <Bookmark :size="17" />
        <span>Use saved places</span>
        <span class="compact-copy">Use saved</span>
      </button>
    </div>

    <div class="trend-week">
      <WeekStrip />
      <button
        class="secondary"
        aria-label="Weekly heatmap"
        title="Weekly heatmap"
        @click="panel = 'week'"
      >
        <CalendarRange :size="17" />
        <span>Weekly heatmap</span>
      </button>
    </div>

    <section class="card trend-card">
      <ComparisonControls :readings="readings" />
      <TrendChart :readings="readings" />
    </section>

    <div class="compare-cards">
      <button
        v-for="item in readings"
        :key="item.destination.id"
        class="card summary"
        @click="showPlace(item.destination)"
      >
        <strong>
          <img
            :src="'/spots/thumbs/' + item.destination.id + '.webp'"
            alt=""
            :style="{ '--series': item.color }"
          />
          {{ item.destination.short }}
          <ChevronRight :size="17" />
        </strong>

        <span
          :class="level(item.occupancy)"
          class="occupancy"
        >
          <i class="dot" />
          {{ capacity(item.occupancy, forecast) }} {{ item.occupancy === null ? "" : level(item.occupancy) }}
        </span>
        <small v-if="item.event">{{ item.event.title }} ends at {{ clock(item.event.end) }}.</small>
        <small v-else>{{ item.next ? "Next quiet time · " + clock(item.next) : "No later quiet time today" }}</small>
      </button>
    </div>
  </div>
</template>
