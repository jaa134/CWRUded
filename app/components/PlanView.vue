<script setup lang="ts">
  import {
    Coffee,
    MapPin,
    ChartNoAxesColumn,
    CalendarPlus,
    CalendarDays,
    Trash2,
    TriangleAlert,
    ChevronRight,
  } from "@lucide/vue";
  import { place, clock, dayLabel, events } from "../data/campus";
  import { conflict, type Slot } from "../lib/planning";
  const { day, time, page, plan, saved, compared, showPlace, showEvent, panel, toggleSlot, navigate } = useCampus();
  const schedule = computed(() => plan.value.filter((s) => s.day === day.value));
  function open(s: Slot) {
    if (s.event) showEvent(events.find((e) => e.id === s.id)!);
    else {
      time.value = Math.floor(s.start * 2) / 2;
      showPlace(place(s.location), s.space);
    }
  }
  function compare() {
    compared.value = saved.value.slice(0, 3);
    navigate("Trends");
  }
</script>
<template>
  <div
    v-if="page === 'Saved'"
    class="page-wrap saved-page"
  >
    <div class="page-title">
      <div>
        <h1>Saved places</h1>
        <p>{{ dayLabel(day) }} · {{ clock(time) }}<span class="storage-hint"> · Saved in this browser</span></p>
      </div>
      <button
        v-if="saved.length"
        class="primary"
        :aria-label="saved.length > 3 ? 'Compare first three' : 'Compare places'"
        @click="compare"
      >
        <ChartNoAxesColumn :size="18" /><span>Compare {{ saved.length > 3 ? "first three" : "places" }}</span
        ><span class="compact-copy">{{ saved.length > 3 ? "Compare 3" : "Compare" }}</span>
      </button>
    </div>
    <div
      v-if="!saved.length"
      class="empty card"
    >
      <CampusArt />
      <h2>Save your go-to spots</h2>
      <p>Bookmark a place to check its crowd level here and compare it with your other favorites.</p>
      <button
        class="primary"
        @click="navigate('Explore')"
      >
        Explore campus
      </button>
    </div>
    <div
      v-else
      class="card saved-list"
    >
      <PlaceRow
        v-for="id in saved"
        :key="id"
        :spot="place(id)"
      />
    </div>
  </div>
  <div
    v-else
    class="page-wrap day-page"
  >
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
          <CalendarDays :size="17" />Events</button
        ><button
          class="primary"
          @click="panel = 'block'"
        >
          <CalendarPlus :size="17" />Plan a visit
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
        <Coffee :size="17" />Plan a break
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
        :class="{ clash: schedule.some((b) => conflict(b, s)), meeting: s.event }"
      >
        <button
          class="plan-main"
          @click="open(s)"
        >
          <span class="event-time"
            ><b>{{ clock(s.start) }}</b
            ><small>{{ clock(s.end) }}</small></span
          ><span
            class="time-node"
            aria-hidden="true"
          /><img
            class="plan-image"
            :src="'/spots/thumbs/' + s.location + '.webp'"
            alt=""
          /><span class="event-name"
            ><strong>{{ s.title }}</strong
            ><small><MapPin :size="14" /> {{ place(s.location).name }}{{ s.space ? " · " + s.space : "" }}</small
            ><span
              v-if="schedule.some((b) => conflict(b, s))"
              class="overlap"
              ><TriangleAlert :size="15" /> Time conflict</span
            ></span
          ><span class="duration">{{ Math.round((s.end - s.start) * 60) }} min</span><ChevronRight :size="18" />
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
      v-if="plan.some((s) => s.day !== day)"
      class="tags"
    >
      <span>Also planned</span
      ><button
        v-for="d in [...new Set(plan.map((s) => s.day))].filter((d) => d !== day)"
        :key="d"
        class="secondary"
        @click="day = d"
      >
        {{ dayLabel(d) }}
      </button>
    </div>
  </div>
</template>
