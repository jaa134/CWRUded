<script setup lang="ts">
  import {
    Expand,
    CalendarPlus,
    Footprints,
    CalendarRange,
    ChevronDown,
    ChevronRight,
    ChartNoAxesColumn,
    MapPin,
    ArrowUpRight,
    Clock3,
    CalendarDays,
  } from "@lucide/vue";
  import { amenities, type Place } from "~/data/places";
  import { clock, today, now, isForecast, hours } from "~/lib/time";
  import { level, capacity, typical, reading } from "~/lib/occupancy";
  import { eventsAt, activeEvents } from "~/data/events";
  import { locations, walkingDirections } from "~/data/locations";
  import { periodLabels } from "~/lib/access";
  import { services, hasLayer } from "~/data/layers";
  import { nextQuietTime } from "~/lib/planning";

  const { current, overall } = defineProps<{ current: Place; overall: number | null }>();
  const emit = defineEmits<{ chooseTime: [hour: number] }>();

  const { day, time, forecast, space, expanded, panel, showEvent, navigate, compared, startWalk } = useCampus();

  const periods = computed(() => periodLabels(current, day.value));

  const chart = computed(() => {
    return hours.map((h) => {
      const value = reading(current, day.value, h, space.value);
      const future = isForecast(day.value, h) && value !== null;
      const isNow = day.value === today && h === now;

      const label = [clock(h), isNow ? "Now" : future ? "Forecast" : "", capacity(value)].filter(Boolean).join(" · ");

      return { h, value, future, isNow, label };
    });
  });

  const currentReading = computed(() => (space.value ? reading(current, day.value, time.value, space.value) : overall));
  const next = computed(() => nextQuietTime(current, day.value, time.value, space.value));

  const related = computed(() => eventsAt(current.id).filter((e) => e.day === day.value));
  const active = computed(() => activeEvents(current, day.value, time.value));

  function compare(p: Place) {
    compared.value = [p.id, ...compared.value.filter((id) => id !== p.id)].slice(0, 3);
    navigate("Trends");
  }
</script>

<template>
  <button
    class="show-details"
    @click="expanded = !expanded"
  >
    {{ expanded ? "Show map" : "View details and activity" }}
    <ChevronDown :size="16" />
  </button>

  <div class="detail-meta">
    <button
      class="detail-photo"
      :aria-label="'View photo of ' + current.name"
      @click="panel = 'photo'"
    >
      <img
        :src="'/spots/thumbs/' + current.id + '.webp'"
        width="90"
        height="78"
        alt=""
      />
      <Expand :size="17" />
    </button>

    <div>
      <a
        class="location-link"
        :href="walkingDirections(current.id)"
        :aria-label="'Walking directions to ' + locations[current.id]?.address + ' in Google Maps'"
        target="_blank"
        rel="noopener noreferrer"
      >
        <MapPin :size="16" />
        {{ locations[current.id]?.address }}
        <ArrowUpRight :size="14" />
      </a>

      <button
        class="access-hours"
        :aria-label="'View weekly access hours. ' + periods.join(' · ')"
        @click="panel = 'week'"
      >
        <Clock3 :size="16" />
        <span class="hour-windows">
          <span
            v-for="period in periods"
            :key="period"
          >
            {{ period }}
          </span>
        </span>
        <ChevronRight :size="14" />
      </button>

      <span>
        <SpotIcon
          :place="current"
          :size="16"
        />
        <span>{{ current.activities.join(" · ") }}</span>
      </span>
    </div>
  </div>

  <div class="spot-actions">
    <button
      class="primary"
      @click="panel = 'visit'"
    >
      <CalendarPlus :size="17" />
      Plan a visit
    </button>

    <button
      class="secondary"
      @click="compare(current)"
    >
      <ChartNoAxesColumn :size="17" />
      Compare
    </button>
  </div>

  <div class="detail-section detail-tools">
    <button @click="startWalk(current.id)">
      <Footprints :size="16" />
      Walking route
    </button>

    <button @click="panel = 'week'">
      <CalendarRange :size="16" />
      Weekly heatmap
    </button>
  </div>

  <PlaceInsights :spot="current" />

  <SpaceSelector
    :place="current"
    :overall="overall"
  />

  <section class="detail-section">
    <h3 class="chart-heading">
      {{ space || "Overall" }} · {{ clock(time) }}
      <span
        class="occupancy"
        :class="level(currentReading)"
      >
        {{ capacity(currentReading, forecast) }}
      </span>
    </h3>

    <div
      class="bars"
      :class="{ 'has-now': day === today }"
    >
      <button
        v-for="{ h, value, future, isNow, label } in chart"
        :key="h"
        :class="[level(value), { forecast: future }]"
        :title="label"
        :aria-label="label"
        :aria-pressed="time === h"
        @click="emit('chooseTime', h)"
      >
        <span :style="{ height: (value ?? 100) + '%' }" />
        <i
          v-if="isNow"
          class="now-marker"
          aria-hidden="true"
        >
          Now
        </i>
      </button>
    </div>

    <div class="axis">
      <span>6 AM</span>
      <span>12 PM</span>
      <span>6 PM</span>
      <span>12 AM</span>
    </div>

    <p
      v-if="active.length"
      class="in-session"
    >
      <CalendarDays :size="16" />
      <b>{{ active[0]?.title }}</b>
      adds {{ (overall ?? 0) - (typical(current, day, time) ?? 0) }} percentage points overall until
      {{ clock(active[0]!.end) }}.
    </p>

    <p
      v-if="chart.some((row) => row.value === null)"
      class="closed-key"
    >
      <i />
      Hatched times are closed
    </p>

    <button
      v-if="next && level(currentReading) !== 'Quiet'"
      class="text-btn"
      @click="emit('chooseTime', next)"
    >
      Next quiet time · {{ clock(next) }}
      <ChevronRight :size="16" />
    </button>
  </section>

  <NearbyPlaces :origin="current" />

  <section class="detail-section">
    <h3>Amenities</h3>
    <div class="tags">
      <span
        v-for="i in current.extras"
        :key="i"
      >
        {{ amenities[i] }}
      </span>

      <span
        v-for="name in services.filter((service) => hasLayer(current, service))"
        :key="name"
      >
        {{ name }}
      </span>
    </div>
  </section>

  <section class="detail-section">
    <h3>Events here</h3>
    <button
      v-for="e in related"
      :key="e.id"
      class="mini-event"
      @click="showEvent(e)"
    >
      <span>
        <strong>{{ e.title }}</strong>
        <small>{{ clock(e.start) }} – {{ clock(e.end) }} · {{ e.room }}</small>
      </span>
      <ChevronRight :size="18" />
    </button>
    <p v-if="!related.length">No events scheduled here this day.</p>
    <button
      class="text-btn"
      @click="navigate('Events')"
    >
      Browse all events
      <ChevronRight :size="16" />
    </button>
  </section>
</template>
