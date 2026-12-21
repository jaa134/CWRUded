<script setup lang="ts">
  import { Footprints, ArrowUpRight } from "@lucide/vue";
  import type { Place } from "~/data/places";
  import { closingTime } from "~/lib/access";
  import { alternatives } from "~/lib/alternatives";
  import { level, capacity } from "~/lib/occupancy";
  import { isForecast } from "~/lib/time";

  const { origin } = defineProps<{ origin: Place }>();
  const { day, time, space, startWalk, showPlace, expanded, panel } = useCampus();

  const closed = computed(() => closingTime(origin, day.value, time.value) === undefined);
  const choices = computed(() => alternatives(origin, day.value, time.value, space.value));

  function view(destination: Place, area?: string) {
    showPlace(destination, area);
    expanded.value = true;
  }
</script>

<template>
  <section class="detail-section nearby">
    <h3>Nearby alternatives</h3>
    <template v-if="choices.length">
      <p>
        {{ closed ? "Open on arrival" : "Less crowded on arrival" }} · within a
        {{ choices.some((item) => item.minutes > 5) ? 10 : 5 }} min walk
      </p>

      <div
        v-for="item in choices"
        :key="item.place.id"
        class="nearby-row"
      >
        <button
          class="nearby-spot"
          @click="view(item.place, item.room)"
        >
          <img
            :src="'/spots/thumbs/' + item.place.id + '.webp'"
            alt=""
            width="40"
            height="40"
            loading="lazy"
          />

          <span>
            <strong>{{ item.place.short }}</strong>
            <small>
              {{ item.room || item.place.activities[0] }} ·
              <b
                class="occupancy"
                :class="level(item.value)"
              >
                {{ capacity(item.value, isForecast(day, item.arrival)) }}
              </b>
            </small>
          </span>
        </button>

        <button
          class="nearby-walk"
          :aria-label="'Walk to ' + item.place.name + ' in ' + item.minutes + ' min'"
          @click="startWalk(item.place.id, origin.id, item.room)"
        >
          <Footprints :size="15" />
          {{ item.minutes }} min
          <ArrowUpRight :size="14" />
        </button>
      </div>
    </template>

    <template v-else>
      <p>No {{ closed ? "open" : "quieter" }} matches within a 10 min walk at this time.</p>
      <button
        class="text-btn"
        @click="panel = 'quiet'"
      >
        Find a quiet spot
        <ArrowUpRight :size="15" />
      </button>
    </template>
  </section>
</template>
