<script setup lang="ts">
  import { ChevronRight, Plus, X, Bookmark, Clock3 } from "@lucide/vue";
  import {
    places,
    place,
    crowd,
    clock,
    capacity,
    level,
    hours,
    dayLabel,
    activeEvents,
    today,
    now,
    isForecast,
  } from "../data/campus";
  import { quieter } from "../lib/planning";
  const { time, day, forecast, compared, saved, showPlace } = useCampus();
  const colors = ["var(--plot-1)", "var(--plot-2)", "var(--plot-3)"];
  const nowPosition = (hours.indexOf(now) / (hours.length - 1)) * 100 + "%";
  function line(samples: (number | null)[], day: number, future: boolean) {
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

  const data = computed(() =>
    compared.value.map((id, i) => {
      const p = place(id);
      const n = crowd(p, day.value, time.value);
      const samples = hours.map((h) => crowd(p, day.value, h));
      return {
        p,
        n,
        past: line(samples, day.value, false),
        future: line(samples, day.value, true),
        color: colors[i],
        next: quieter(p, day.value, time.value),
        event: activeEvents(p, day.value, time.value)[0],
      };
    }),
  );
  function change(index: number, e: Event) {
    compared.value[index] = (e.target as HTMLSelectElement).value;
  }
  function add() {
    const p = places.find((p) => !compared.value.includes(p.id));
    if (p) compared.value.push(p.id);
  }
  const common = computed(() =>
    hours.find((h) => h >= time.value && data.value.every((r) => (crowd(r.p, day.value, h) ?? 100) < 40)),
  );
  function scrub(e: PointerEvent) {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    time.value = 6 + Math.max(0, Math.min(35, Math.round(((e.clientX - rect.left) / rect.width) * 35))) / 2;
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
        <Bookmark :size="17" /><span>Use saved places</span><span class="compact-copy">Use saved</span>
      </button>
    </div>
    <WeekStrip />
    <section class="card trend-card">
      <div class="compare-fields">
        <div
          v-for="(item, i) in data"
          :key="item.p.id"
          class="compare-field"
        >
          <i :style="{ background: item.color }" /><select
            :value="item.p.id"
            :aria-label="'Place ' + (i + 1)"
            @change="change(i, $event)"
          >
            <option
              v-for="p in places"
              :key="p.id"
              :value="p.id"
              :disabled="p !== item.p && compared.includes(p.id)"
            >
              {{ p.short }}
            </option>
          </select>
          <strong>{{ capacity(item.n, forecast) }}</strong>
          <button
            v-if="data.length > 1"
            :aria-label="'Remove ' + item.p.name"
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
          <Plus :size="17" />Add place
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
          >{{ n }}%</span
        >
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
          :aria-label="
            'Simulated occupancy by half hour. ' +
            (day === today
              ? 'Dashed forecasts after ' + clock(now) + '.'
              : day > today
                ? 'Forecast for the entire day.'
                : 'Earlier readings.')
          "
        >
          <g
            v-for="r in data"
            :key="r.p.id"
            class="series"
            :stroke="r.color"
            stroke-width="3"
            fill="none"
            stroke-linejoin="round"
          >
            <path
              v-if="r.past"
              :d="r.past"
              vector-effect="non-scaling-stroke"
            />
            <path
              v-if="r.future"
              class="forecast"
              :d="r.future"
              stroke-dasharray="6 6"
              vector-effect="non-scaling-stroke"
            />
          </g>
        </svg>
        <div
          class="cursor"
          :style="{ left: ((time - 6) / 17.5) * 100 + '%' }"
        >
          <template
            v-for="r in data"
            :key="r.p.id"
            ><i
              v-if="r.n !== null"
              :style="{ background: r.color, top: 100 - r.n + '%' }"
          /></template>
        </div>
      </div>
      <div class="axis trend-axis"><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11:30 PM</span></div>
      <input
        v-model.number="time"
        type="range"
        min="6"
        max="23.5"
        step=".5"
        class="compare-range"
        :style="{ '--progress': ((time - 6) / 17.5) * 100 + '%' }"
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
        v-for="r in data"
        :key="r.p.id"
        class="card summary"
        @click="showPlace(r.p)"
      >
        <strong
          ><img
            :src="'/spots/thumbs/' + r.p.id + '.webp'"
            alt=""
            :style="{ '--series': r.color }" />{{ r.p.short }}<ChevronRight :size="17"
        /></strong>
        <span
          :class="level(r.n)"
          class="occupancy"
          ><i class="dot" />{{ capacity(r.n, forecast) }} {{ r.n === null ? "" : level(r.n) }}</span
        >
        <small v-if="r.event">{{ r.event.title }} ends at {{ clock(r.event.end) }}.</small>
        <small v-else>{{ r.next ? "Next quiet time · " + clock(r.next) : "No later quiet time today" }}</small>
      </button>
    </div>
  </div>
</template>
