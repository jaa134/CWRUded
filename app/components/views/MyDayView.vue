<script setup lang="ts">
  import { Coffee, MapPin, CalendarPlus, CalendarDays, Trash2, TriangleAlert, ChevronRight } from "@lucide/vue";
  import { place } from "~/data/places";
  import { clock, dayLabel, timeStep } from "~/lib/time";
  import { eventsById } from "~/data/events";
  import { conflictingIds, type Slot } from "~/lib/schedule";

  const { day, time, plan, showPlace, showEvent, panel, toggleSlot, navigate } = useCampus();

  const schedule = computed(() => plan.value.filter((s) => s.day === day.value));
  const conflicts = computed(() => conflictingIds(schedule.value));

  const otherDays = computed(() => [...new Set(plan.value.map((entry) => entry.day))].filter((d) => d !== day.value));

  function open(entry: Slot) {
    const event = entry.event && eventsById.get(entry.id);

    if (event) {
      showEvent(event);
      return;
    }

    time.value = Math.floor(entry.start / timeStep) * timeStep;
    showPlace(place(entry.location), entry.space);
  }
</script>

<template>
  <div class="page-wrap day-page">
    <div class="page-title">
      <div>
        <h1>My day</h1>
        <p>
          {{ dayLabel(day) }} ·
          {{
            schedule.length
              ? schedule.length + (schedule.length === 1 ? " activity" : " activities")
              : "No activities planned"
          }}
        </p>
      </div>

      <div class="spot-actions">
        <button
          class="secondary"
          @click="navigate('Events')"
        >
          <CalendarDays :size="17" />
          Events
        </button>

        <button
          class="primary"
          @click="panel = 'visit'"
        >
          <CalendarPlus :size="17" />
          Plan a visit
        </button>
      </div>
    </div>
    <WeekStrip schedule />
    <div
      v-if="!schedule.length"
      class="empty card"
    >
      <CampusArt />
      <h2>Your day is open</h2>
      <p>Plan a quiet study session or find an event that fits between classes.</p>
      <button
        class="primary"
        @click="panel = 'break'"
      >
        <Coffee :size="17" />
        Plan a break
      </button>
    </div>

    <div
      v-else
      class="card schedule"
    >
      <div
        v-for="s in schedule"
        :key="s.id"
        class="plan-row"
        :class="{ clash: conflicts.has(s.id), meeting: s.event }"
      >
        <button
          class="plan-main"
          @click="open(s)"
        >
          <span class="event-time">
            <b>{{ clock(s.start) }}</b>
            <small>{{ clock(s.end) }}</small>
          </span>

          <span
            class="time-node"
            aria-hidden="true"
          />

          <img
            class="plan-image"
            :src="'/spots/thumbs/' + s.location + '.webp'"
            alt=""
          />

          <span class="event-name">
            <strong>{{ s.title }}</strong>
            <small>
              <MapPin :size="14" />
              {{ place(s.location).name }}{{ s.space ? " · " + s.space : "" }}
            </small>

            <span
              v-if="conflicts.has(s.id)"
              class="overlap"
            >
              <TriangleAlert :size="15" />
              Time conflict
            </span>
          </span>
          <span class="duration">{{ Math.round((s.end - s.start) * 60) }} min</span>
          <ChevronRight :size="18" />
        </button>

        <button
          class="icon-btn"
          :aria-label="'Remove ' + s.title"
          @click="toggleSlot(s)"
        >
          <Trash2 :size="18" />
        </button>
      </div>
    </div>

    <div
      v-if="otherDays.length"
      class="tags"
    >
      <span>Also planned</span>
      <button
        v-for="d in otherDays"
        :key="d"
        class="secondary"
        @click="day = d"
      >
        {{ dayLabel(d) }}
      </button>
    </div>
  </div>
</template>
