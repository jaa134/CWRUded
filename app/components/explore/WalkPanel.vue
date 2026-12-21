<script setup lang="ts">
  import { ArrowDownUp, ArrowRight, X, Footprints, ChevronUp } from "@lucide/vue";
  import { walkingRoute, walkingDistance, samePath, routeTypes, type Route, type Walk } from "~/lib/walking";
  import { places, place } from "~/data/places";
  import { reading, level, capacity } from "~/lib/occupancy";
  import { accessNotice } from "~/lib/access";
  import { clock, isForecast } from "~/lib/time";

  const { trip, route } = defineProps<{ trip: Walk; route: Route | undefined }>();
  const { day, time, editingWalk, walk, showPlace } = useCampus();

  const from = computed(() => place(trip.from));
  const to = computed(() => place(trip.to));

  const arrival = computed(() => time.value + (route?.minutes ?? 0) / 60);
  const tomorrow = computed(() => arrival.value >= 24);

  const occupancy = computed(() => (tomorrow.value ? null : reading(to.value, day.value, arrival.value, trip.area)));
  const notice = computed(() => accessNotice(to.value, day.value, arrival.value));

  const matchesFastest = computed(() => {
    if (!route || trip.mode === "fastest") return false;
    const shortest = walkingRoute({ ...trip, mode: "fastest" });

    return shortest && samePath(route, shortest);
  });

  const choices = [...places].sort((a, b) => a.name.localeCompare(b.name));

  function update(fields: Partial<Walk>) {
    walk.value = { ...trip, ...fields, area: fields.to ? undefined : trip.area };
  }

  function change(key: "from" | "to", event: Event) {
    update({ [key]: (event.target as HTMLSelectElement).value });
  }

  function close() {
    walk.value = undefined;
  }
</script>

<template>
  <div class="walk-header">
    <div>
      <h2>
        <Footprints :size="20" />
        Walking route
      </h2>

      <strong v-if="route">
        {{ route.minutes }} min · {{ walkingDistance(route.meters) }} · Arrive {{ clock(arrival) }}
      </strong>
      <strong v-else>No route found</strong>
    </div>

    <button
      class="icon-btn"
      aria-label="Close route"
      @click="close"
    >
      <X :size="20" />
    </button>
  </div>

  <div
    v-if="!editingWalk"
    class="walk-peek"
  >
    <span v-if="!route">Try a different route preference</span>
    <span v-else-if="tomorrow">Outside the demo day</span>
    <span
      v-else-if="notice"
      class="ending"
    >
      {{ occupancy === null ? "Closed · " : "" }}{{ notice }}
    </span>

    <span v-else>
      {{ capacity(occupancy, isForecast(day, arrival)) }} on arrival{{ route.steps ? " · Stairs" : "" }}
    </span>
    <span>Demo route</span>
  </div>

  <button
    class="walk-toggle"
    :aria-label="editingWalk ? 'Show route on map' : 'Edit route'"
    :aria-expanded="editingWalk"
    :disabled="editingWalk && !route"
    @click="editingWalk = !editingWalk"
  >
    <span v-if="!editingWalk">{{ from.short }} → {{ to.short }}</span>
    {{ editingWalk ? "Show route on map" : "Edit route" }}
    <ChevronUp :size="16" />
  </button>

  <div class="walk-body">
    <div class="walk-fields">
      <label
        v-for="key in ['from', 'to'] as const"
        :key="key"
        class="field"
      >
        <b>{{ key === "from" ? "A" : "B" }}</b>
        <span class="select-shell">
          <select
            :title="key === 'from' ? from.name : to.name"
            :aria-label="key === 'from' ? 'Walk from' : 'Walk to'"
            :value="trip[key]"
            @change="change(key, $event)"
          >
            <option
              v-for="spot in choices"
              :key="spot.id"
              :value="spot.id"
              :disabled="spot.id === trip[key === 'from' ? 'to' : 'from']"
            >
              {{ spot.name }}
            </option>
          </select>
        </span>
      </label>

      <button
        class="icon-btn"
        aria-label="Reverse route"
        @click="update({ from: trip.to, to: trip.from })"
      >
        <ArrowDownUp :size="18" />
      </button>
    </div>

    <div
      class="walk-types"
      role="group"
      aria-label="Route preference"
    >
      <button
        v-for="(name, key) in routeTypes"
        :key="key"
        :aria-pressed="trip.mode === key"
        @click="update({ mode: key })"
      >
        {{ name }}
      </button>
    </div>

    <template v-if="route">
      <div class="walk-summary">
        <small>Leave at {{ clock(time) }} · {{ routeTypes[trip.mode] }}</small>
        <h3>{{ to.short }}{{ trip.area ? " · " + trip.area : "" }}</h3>
        <p v-if="tomorrow">Arrival is outside the demo day.</p>
        <span
          v-else
          class="occupancy"
          :class="level(occupancy)"
        >
          <i class="dot" />
          {{ level(occupancy) }} {{ occupancy === null ? "" : capacity(occupancy, isForecast(day, arrival)) }} on
          arrival
        </span>

        <p
          v-if="notice && !tomorrow"
          class="ending"
        >
          {{ notice }}
        </p>
        <p v-if="to.access">{{ to.access }}</p>
        <button
          class="text-btn"
          @click="showPlace(to, trip.area)"
        >
          View destination
          <ArrowRight :size="15" />
        </button>
      </div>

      <p v-if="matchesFastest">This preference gives the same path as Fastest.</p>
      <p v-if="trip.mode === 'quiet'">
        Favors paths near less crowded buildings at departure. Outdoor foot traffic is simulated.
      </p>

      <p v-if="trip.mode === 'cover'">
        {{ route.covered ? route.covered + " m of mapped cover on this walk." : "No mapped cover on this walk." }}
      </p>

      <p
        v-if="route.steps"
        class="notice"
      >
        This route includes stairs.
      </p>
    </template>

    <p
      v-else
      class="notice"
    >
      No connected path without mapped stairs. Try another preference or starting point.
    </p>
    <p>Demo route between approximate entrances. Paths and accessibility are unverified. Follow posted signs.</p>
  </div>
</template>
