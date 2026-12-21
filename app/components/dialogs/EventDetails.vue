<script setup lang="ts">
  import { ChevronRight, MapPin } from "@lucide/vue";
  import type { CampusEvent } from "~/data/events";
  import { place } from "~/data/places";
  import { crowd, capacity, level } from "~/lib/occupancy";
  import { clock, dayLabel, isForecast } from "~/lib/time";

  const { event } = defineProps<{ event: CampusEvent }>();
  const { day, time, showPlace } = useCampus();

  const venue = computed(() => place(event.location));
  const expected = computed(() => crowd(venue.value, event.day, event.start));

  function locate() {
    day.value = event.day;
    time.value = event.start;
    showPlace(venue.value);
  }
</script>

<template>
  <div class="event-summary">
    <img
      :src="'/spots/thumbs/' + event.location + '.webp'"
      alt=""
      class="event-img"
    />

    <div>
      <h2>{{ event.title }}</h2>
      <p>{{ dayLabel(event.day) }} · {{ clock(event.start) }} – {{ clock(event.end) }}</p>
    </div>
  </div>
  <p>{{ event.description }}</p>
  <div class="event-where">
    <MapPin :size="17" />
    {{ venue.name }} · {{ event.room }}
  </div>

  <div class="expected">
    <span>Expected crowd at the start</span>
    <span
      class="occupancy"
      :class="level(expected)"
    >
      <i class="dot" />
      {{ capacity(expected, isForecast(event.day, event.start)) }}
    </span>
  </div>

  <button
    class="secondary"
    @click="locate"
  >
    See on map at {{ clock(event.start) }}
    <ChevronRight :size="17" />
  </button>
  <ScheduleAction :entry="{ ...event, event: true }" />
</template>
