<script setup lang="ts">
  import { ChevronRight, Plus, X, Bookmark, Clock3, CalendarRange } from "@lucide/vue";
  import { places, place } from "~/data/places";
  import { crowd, capacity, level } from "~/lib/occupancy";
  import {
    clock,
    hours,
    dayLabel,
    today,
    now,
    isForecast,
    timePosition,
    timeAt,
    firstHour,
    lastHour,
    timeStep,
  } from "~/lib/time";
  import { activeEvents } from "~/data/events";
  import { nextQuietTime } from "~/lib/planning";

  const { time, day, forecast, compared, saved, showPlace, panel } = useCampus();

  const colors = ["var(--plot-1)", "var(--plot-2)", "var(--plot-3)"];
  const nowPosition = timePosition(now);

  const chartLabel = computed(() => {
    const description = "Simulated occupancy by half hour.";

    if (day.value === today) return `${description} Dashed forecasts after ${clock(now)}.`;
    if (day.value > today) return `${description} Forecast for the entire day.`;
    return `${description} Earlier readings.`;
  });

  function chartPath(samples: (number | null)[], day: number, future: boolean) {
    const points: string[] = [];
    let drawing = false;

    hours.forEach((hour, index) => {
      const value = samples[index];
      // Include Now on both segments so the forecast starts where the solid line ends.
      const boundary = day === today && hour === now;

      if (value == null || (!boundary && isForecast(day, hour) !== future)) {
        drawing = false;
        return;
      }

      points.push((drawing ? "L" : "M") + index * 20 + "," + (100 - value) * 2);
      drawing = true;
    });

    return points.join(" ");
  }

  const series = computed(() =>
    compared.value.map((id, i) => {
      const destination = place(id);

      const samples = hours.map((h) => crowd(destination, day.value, h));

      return {
        destination,
        samples,
        past: chartPath(samples, day.value, false),
        future: chartPath(samples, day.value, true),
        color: colors[i],
      };
    }),
  );

  const data = computed(() =>
    series.value.map((line) => ({
      ...line,
      occupancy: crowd(line.destination, day.value, time.value),
      next: nextQuietTime(line.destination, day.value, time.value),
      event: activeEvents(line.destination, day.value, time.value)[0],
    })),
  );

  function change(index: number, e: Event) {
    compared.value[index] = (e.target as HTMLSelectElement).value;
  }

  function add() {
    const p = places.find((p) => !compared.value.includes(p.id));
    if (p) compared.value.push(p.id);
  }

  const common = computed(() =>
    hours.find(
      (h, index) => h >= time.value && series.value.every((line) => level(line.samples[index] ?? null) === "Quiet"),
    ),
  );

  function scrub(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    time.value = timeAt((e.clientX - rect.left) / rect.width);
  }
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
        @click="compared = saved.slice(0, 3)"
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
      <div class="compare-fields">
        <div
          v-for="(item, i) in data"
          :key="item.destination.id"
          class="compare-field"
        >
          <i :style="{ background: item.color }" />
          <select
            :value="item.destination.id"
            :aria-label="'Place ' + (i + 1)"
            @change="change(i, $event)"
          >
            <option
              v-for="p in places"
              :key="p.id"
              :value="p.id"
              :disabled="p !== item.destination && compared.includes(p.id)"
            >
              {{ p.short }}
            </option>
          </select>

          <strong>{{ capacity(item.occupancy, forecast) }}</strong>
          <button
            v-if="data.length > 1"
            :aria-label="'Remove ' + item.destination.name"
            @click="compared.splice(i, 1)"
          >
            <X :size="16" />
          </button>
        </div>

        <button
          v-if="data.length < 3"
          class="text-btn"
          @click="add"
        >
          <Plus :size="17" />
          Add place
        </button>
      </div>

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
          viewBox="0 0 700 200"
          preserveAspectRatio="none"
          role="img"
          :aria-label="chartLabel"
        >
          <g
            v-for="item in data"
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
            v-for="item in data"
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
    </section>

    <div class="compare-cards">
      <button
        v-for="item in data"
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
