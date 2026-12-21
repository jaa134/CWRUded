<script setup lang="ts">
  import { Clock3 } from "@lucide/vue";
  import { clock, dayLabel, today, now, timePosition, timeAt, firstHour, lastHour, timeStep } from "~/lib/time";
  import { chartWidth, sharedQuietTime, type TrendReading } from "~/lib/trends";

  const props = defineProps<{ readings: TrendReading[] }>();
  const { day, time, forecast } = useCampus();
  const common = computed(() => sharedQuietTime(props.readings, time.value));
  const nowPosition = timePosition(now);

  const chartLabel = computed(() => {
    const description = "Simulated occupancy by half hour.";

    if (day.value === today) return `${description} Dashed forecasts after ${clock(now)}.`;
    if (day.value > today) return `${description} Forecast for the entire day.`;
    return `${description} Earlier readings.`;
  });

  function scrub(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    time.value = timeAt((e.clientX - rect.left) / rect.width);
  }
</script>

<template>
  <div class="chart-title">
    <h3>{{ clock(time) }}</h3>
    <span>{{ forecast ? "Forecast" : "Occupancy" }} · {{ dayLabel(day) }}</span>
  </div>

  <div
    class="plot"
    :class="{ 'has-now': day === today }"
    @pointerdown="scrub"
    @pointermove="$event.buttons === 1 && scrub($event)"
  >
    <span
      v-for="n in [100, 75, 50, 25, 0]"
      :key="n"
      :style="{ top: 100 - n + '%' }"
    >
      {{ n }}%
    </span>

    <div
      v-if="day === today"
      class="now-marker"
      :style="{ left: nowPosition }"
      aria-hidden="true"
    >
      Now
    </div>

    <svg
      :viewBox="`0 0 ${chartWidth} 200`"
      preserveAspectRatio="none"
      role="img"
      :aria-label="chartLabel"
    >
      <g
        v-for="item in readings"
        :key="item.destination.id"
        class="series"
        :stroke="item.color"
        stroke-width="3"
        fill="none"
        stroke-linejoin="round"
      >
        <path
          v-if="item.past"
          :d="item.past"
          vector-effect="non-scaling-stroke"
        />

        <path
          v-if="item.future"
          class="forecast"
          :d="item.future"
          stroke-dasharray="6 6"
          vector-effect="non-scaling-stroke"
        />
      </g>
    </svg>

    <div
      class="cursor"
      :style="{ left: timePosition(time) }"
    >
      <template
        v-for="item in readings"
        :key="item.destination.id"
      >
        <i
          v-if="item.occupancy !== null"
          :style="{ background: item.color, top: 100 - item.occupancy + '%' }"
        />
      </template>
    </div>
  </div>

  <div class="axis trend-axis">
    <span>6 AM</span>
    <span>12 PM</span>
    <span>6 PM</span>
    <span>11:30 PM</span>
  </div>

  <input
    v-model.number="time"
    type="range"
    :min="firstHour"
    :max="lastHour"
    :step="timeStep"
    class="compare-range"
    :style="{ '--progress': timePosition(time) }"
    aria-label="Compare at time"
    :aria-valuetext="clock(time) + (forecast ? ' forecast' : '')"
  />

  <p class="quiet-forecast">
    <Clock3 :size="16" />
    {{ common ? "Quiet at all selected places at " + clock(common) + "." : "No shared quiet time left today." }}
  </p>
</template>
