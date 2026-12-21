<script setup lang="ts">
  import { CalendarDays, MapPin, Clock3, ChevronRight, Check } from "@lucide/vue";
  import { days, dayLabel, clock, events, place, places, today, now } from "../data/campus";
  const { day, time, plan, showEvent } = useCampus();
  const atNow = computed(() => day.value === today && time.value === now);
  const timeFilter = computed(() => (atNow.value ? "Happening now · " : "At ") + clock(time.value));
  const agenda = ref<HTMLElement>();
  async function moreEvents(index: number) {
    day.value = index;
    await nextTick();
    agenda.value?.scrollIntoView({ block: "start" });
  }
  const view = ref("Time");
  const when = ref("All day");
  const where = ref("All locations");
  const modes = [
    ["Time", Clock3],
    ["Location", MapPin],
    ["Calendar", CalendarDays],
  ] as const;
  const results = computed(() =>
    events.filter((e) => {
      if (view.value === "Location") return where.value === "All locations" || where.value === e.location;
      if (e.day !== day.value) return false;
      if (view.value === "Calendar") return true;
      switch (when.value) {
        case "Happening now":
          return e.start <= time.value && e.end > time.value;
        case "Morning":
          return e.start < 12;
        case "Afternoon":
          return e.start >= 12 && e.start < 17;
        case "Evening":
          return e.start >= 17;
        default:
          return true;
      }
    }),
  );
  const weekEvents = days.map((_, d) => events.filter((e) => e.day === d));
  const locations = places
    .filter((p) => events.some((e) => e.location === p.id))
    .sort((a, b) => a.name.localeCompare(b.name));
  const groups = computed(() =>
    view.value === "Location"
      ? locations
          .map((p) => ({ name: p.name, rows: results.value.filter((e) => e.location === p.id) }))
          .filter((g) => g.rows.length)
      : [{ name: dayLabel(day.value), rows: results.value }],
  );
</script>
<template>
  <div class="page-wrap events-page">
    <div class="page-title">
      <div>
        <h1>Campus events</h1>
        <p>September 14–20, 2026 · Demo week</p>
      </div>
      <div class="segments">
        <button
          v-for="[mode, icon] in modes"
          :key="mode"
          :aria-pressed="view === mode"
          @click="view = mode"
        >
          <component
            :is="icon"
            :size="17"
          />{{ mode }}
        </button>
      </div>
    </div>
    <template v-if="view === 'Time'"
      ><WeekStrip />
      <div class="chips event-filters">
        <button
          v-for="w in ['All day', 'Happening now', 'Morning', 'Afternoon', 'Evening']"
          :key="w"
          :aria-label="w === 'Happening now' ? timeFilter : undefined"
          :aria-pressed="when === w"
          @click="when = w"
        >
          <template v-if="w === 'Happening now'">
            <span>{{ timeFilter }}</span><span class="compact-copy"
              >{{ atNow ? "Now · " : "At " }}{{ clock(time) }}</span
            >
          </template>
          <template v-else>{{ w }}</template>
        </button>
      </div></template
    >
    <label
      v-else-if="view === 'Location'"
      class="field"
      >Location across the week<select v-model="where">
        <option>All locations</option>
        <option
          v-for="p in locations"
          :key="p.id"
          :value="p.id"
        >
          {{ p.name }}
        </option>
      </select></label
    >
    <div
      v-else
      class="calendar card"
    >
      <div
        v-for="(d, i) in days"
        :key="d"
        :class="{ chosen: day === i }"
      >
        <button
          class="calendar-day"
          :aria-pressed="day === i"
          @click="day = i"
        >
          {{ d }} <b>{{ 14 + i }}</b>
        </button>
        <button
          v-for="e in weekEvents[i]!.slice(0, 3)"
          :key="e.id"
          class="cal-event"
          :class="{ inplan: plan.some((s) => s.id === e.id) }"
          @click="
            day = i;
            showEvent(e);
          "
        >
          <b>{{ clock(e.start, true) }}</b>{{ e.title }}
        </button>
        <button
          v-if="weekEvents[i]!.length > 3"
          class="cal-more"
          :aria-label="'Show all events on ' + dayLabel(i)"
          @click="moreEvents(i)"
        >
          +{{ weekEvents[i]!.length - 3 }} more
        </button>
        <button
          class="cal-count"
          :aria-label="weekEvents[i]!.length + ' events on ' + d"
          @click="day = i"
        >
          {{ weekEvents[i]!.length }}
        </button>
      </div>
    </div>
    <div
      ref="agenda"
      class="agenda"
    >
      <section
        v-for="g in groups"
        :key="g.name"
        class="event-group"
      >
        <h3>
          {{ g.name }} <small>{{ g.rows.length }} {{ g.rows.length === 1 ? "event" : "events" }}</small>
        </h3>
        <div class="card">
          <p
            v-if="!g.rows.length"
            class="empty"
          >
            No events during this time. Try another part of the day.
          </p>
          <button
            v-for="e in g.rows"
            :key="e.id"
            class="event-row"
            :class="{ happening: e.day === day && e.start <= time && time < e.end }"
            @click="showEvent(e)"
          >
            <img
              :src="'/spots/thumbs/' + e.location + '.webp'"
              class="event-img"
              alt=""
            />
            <span class="event-time"
              ><b>{{ view === "Location" ? dayLabel(e.day) : clock(e.start) }}</b
              ><small>{{ view === "Location" ? clock(e.start) : clock(e.end) }}</small></span
            >
            <span class="event-name"
              ><strong>{{ e.title }}</strong
              ><small>{{ view === "Location" ? e.room : place(e.location).name }}</small></span
            >
            <span
              v-if="e.day === day && e.start <= time && time < e.end"
              class="event-status"
              >{{ atNow ? "Happening now" : "At " + clock(time) }}</span><Check
              v-if="plan.some((s) => s.id === e.id)"
              :size="18"
              class="accent"
              aria-label="In My day"
            />
            <ChevronRight :size="18" />
          </button>
        </div>
      </section>
    </div>
  </div>
</template>
