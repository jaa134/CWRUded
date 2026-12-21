<script setup lang="ts">
  import { ChevronRight, Plus, Check } from "@lucide/vue";
  import { activities, place, places } from "~/data/places";
  import { clock, isForecast } from "~/lib/time";
  import { capacity, level } from "~/lib/occupancy";
  import { matchSpot, possibleEvents, type Preferences } from "~/lib/planning";

  const { quiet } = defineProps<{ quiet: boolean }>();
  const { day, time, plan, showPlace, showEvent, toggleSlot, navigate } = useCampus();

  const routeFields = [
    ["from", "From"],
    ["to", "Next stop"],
  ] as const;

  const matches = ref<HTMLElement>();
  const publicActivities = activities.filter((a) => a !== "Housing");

  const prefs = reactive<Preferences>({
    activity: quiet ? "Study" : "Any",
    amenities: [],
    start: time.value,
    duration: quiet ? 30 : 45,
    lowNoise: false,
    day: day.value,
    from: "ksl",
    to: "nord",
    quiet,
  });

  const results = computed(() =>
    places
      .map((p) => matchSpot(p, prefs))
      .filter((x) => !!x)
      .sort((a, b) => (prefs.quiet ? a.peak - b.peak : b.minutes - a.minutes || a.peak - b.peak)),
  );

  const attending = computed(() => possibleEvents(prefs));

  type Match = (typeof results.value)[number];

  const plannedIds = computed(() => new Set(plan.value.map((slot) => slot.id)));

  defineExpose({ matches, count: computed(() => results.value.length) });

  function locate(match: Match) {
    day.value = prefs.day;
    time.value = prefs.start;
    showPlace(match.destination, match.space);
  }

  function planSpot(match: Match) {
    day.value = prefs.day;

    if (!plannedIds.value.has(match.id)) {
      toggleSlot({
        id: match.id,
        day: prefs.day,
        location: match.destination.id,
        space: match.space,
        start: match.start,
        end: match.end,
        title: prefs.activity === "Study" ? "Study session" : prefs.quiet ? "Quiet time" : "Campus break",
      });
    }

    navigate("My day");
  }
</script>

<template>
  <p v-if="quiet">Find spaces below 40% for your whole visit. Amenities are listed by building.</p>
  <p v-else>Allow at least 10 minutes at your stop plus time for both walks.</p>

  <VisitTimeFields
    v-model:day="prefs.day"
    v-model:start="prefs.start"
    v-model:duration="prefs.duration"
  />

  <div
    v-if="!quiet"
    class="form-grid"
  >
    <label
      v-for="[key, label] in routeFields"
      :key="key"
      class="field"
    >
      {{ label }}
      <select v-model="prefs[key]">
        <option
          v-for="destination in places"
          :key="destination.id"
          :value="destination.id"
        >
          {{ destination.id === "ksl" ? "KSL" : destination.short }}
        </option>
      </select>
    </label>
  </div>

  <div>
    <h3>Activity</h3>
    <div class="chips">
      <button
        v-for="a in ['Any', ...publicActivities] as const"
        :key="a"
        :aria-pressed="prefs.activity === a"
        @click="prefs.activity = a"
      >
        {{ a }}
      </button>
    </div>
  </div>

  <label
    v-if="quiet"
    class="noise-filter"
  >
    <input
      v-model="prefs.lowNoise"
      type="checkbox"
    />
    Low noise for the whole visit
  </label>

  <AmenityPicker v-model="prefs.amenities" />

  <div v-if="!quiet && attending.length">
    <h3>Events that fit</h3>
    <button
      v-for="e in attending"
      :key="e.id"
      class="mini-event"
      @click="showEvent(e)"
    >
      {{ e.title }} · {{ clock(e.start) }}
      <ChevronRight :size="18" />
    </button>
  </div>

  <div
    ref="matches"
    class="match-list"
    aria-live="polite"
  >
    <h3>{{ results.length }} matching {{ results.length === 1 ? "place" : "places" }}</h3>
    <p v-if="!results.length">No matches. Try a different time, activity or fewer amenities.</p>
    <div
      v-for="match in results"
      :key="match.destination.id"
      class="match"
    >
      <img
        :src="'/spots/thumbs/' + match.destination.id + '.webp'"
        alt=""
        class="match-image"
      />

      <button
        class="match-name"
        @click="locate(match)"
      >
        <b>{{ match.destination.name }}{{ match.space ? " · " + match.space : "" }}</b>
        <span
          class="occupancy"
          :class="level(match.peak)"
        >
          <i class="dot" />
          {{ capacity(match.peak, isForecast(prefs.day, match.end)) }} peak · {{ match.minutes }} min
        </span>

        <small v-if="!prefs.quiet">
          Est. walk · {{ match.before }} min there, {{ match.after }} min to {{ place(prefs.to).short }}
        </small>
      </button>

      <button
        class="secondary"
        :aria-label="(plannedIds.has(match.id) ? 'View visit to ' : 'Plan visit to ') + match.destination.name"
        @click="planSpot(match)"
      >
        <template v-if="plannedIds.has(match.id)">
          <Check :size="16" />
          Planned
        </template>

        <template v-else>
          <Plus :size="16" />
          Plan
        </template>
      </button>
    </div>
  </div>
</template>
