<script setup lang="ts">
  import { ChevronLeft, ChevronRight, Clock3, CalendarPlus } from "@lucide/vue";
  import { places, place } from "~/data/places";
  import { breakdowns } from "~/data/spaces";
  import { clock, dayLabel, firstHour, lastHour, timeStep } from "~/lib/time";
  import { capacity } from "~/lib/occupancy";
  import { accessNotice } from "~/lib/access";
  import { weeklyReadings } from "~/lib/heatmap";

  const { day, time, selected, space, compared, panel, showPlace, page, expanded } = useCampus();

  const location = ref(selected.value ?? compared.value[0] ?? "ksl");
  const area = ref(selected.value ? space.value : undefined);

  const venue = computed(() => place(location.value));
  const rooms = computed(() => breakdowns[location.value]);
  const week = computed(() => weeklyReadings(venue.value, area.value));

  const chosenDay = ref(day.value);
  const chosenTime = ref(time.value);

  const selection = computed(() => {
    const row = week.value[chosenDay.value]!;
    const column = Math.round((chosenTime.value - firstHour) / timeStep);

    return row.cells[column]!;
  });

  const notice = computed(() => accessNotice(venue.value, chosenDay.value, chosenTime.value));
  const showDetails = computed(() => page.value === "Explore" || !!area.value);

  watch(location, () => {
    area.value = undefined;
  });

  function choose(index: number, hour: number) {
    chosenDay.value = index;
    chosenTime.value = hour;
  }

  function apply(plan: boolean) {
    day.value = chosenDay.value;
    time.value = chosenTime.value;

    if (plan || showDetails.value) {
      showPlace(venue.value, area.value);
      expanded.value = true;
    } else if (!compared.value.includes(location.value)) {
      compared.value = [location.value, ...compared.value.slice(0, 2)];
    }

    panel.value = plan ? "visit" : undefined;
  }
</script>

<template>
  <div class="tool-scroll week-layout">
    <div>
      <div class="week-inputs">
        <label class="field">
          Place
          <span class="select-shell">
            <select
              v-model="location"
              :title="venue.name"
            >
              <option
                v-for="spot in places"
                :key="spot.id"
                :value="spot.id"
              >
                {{ spot.name }}
              </option>
            </select>
          </span>
        </label>

        <label
          v-if="rooms"
          class="field"
        >
          {{ rooms.type }}
          <span class="select-shell">
            <select v-model="area">
              <option :value="undefined">Overall</option>
              <option
                v-for="item in rooms.spaces"
                :key="item.name"
                :value="item.name"
              >
                {{ item.name }}
              </option>
            </select>
          </span>
        </label>
      </div>

      <div class="week-chart">
        <div class="heat-scale">
          <span>6 AM</span>
          <span>Noon</span>
          <span>6 PM</span>
          <span>12 AM</span>
        </div>

        <HeatmapRow
          v-for="row in week"
          :key="row.name"
          :row="row"
          :active="chosenDay === row.index"
          :hour="chosenTime"
          @select="choose(row.index, $event)"
        />

        <div class="heat-key">
          <span
            v-for="item in ['Quiet', 'Moderate', 'Busy', 'Closed']"
            :key="item"
            :class="item"
          >
            <i />
            {{ item }}
          </span>

          <span>
            <i class="sample-forecast" />
            Forecast
          </span>

          <span>
            <i class="sample-now" />
            Now
          </span>
        </div>
      </div>
    </div>

    <section class="weekly-access">
      <h3>
        <Clock3 :size="17" />
        Typical access hours
      </h3>
      <p v-if="venue.access">{{ venue.access }}</p>

      <button
        v-for="row in week"
        :key="row.name"
        :class="{ chosen: row.index === chosenDay }"
        :aria-pressed="row.index === chosenDay"
        @click="choose(row.index, chosenTime)"
      >
        <strong>{{ row.name }}</strong>
        <span>{{ row.access }}</span>
      </button>

      <p>Hatched times are closed. Hours and estimates are simulated for September 14–20.</p>
    </section>
  </div>

  <div class="tool-footer week-footer">
    <div class="heat-selection">
      <button
        class="icon-btn"
        aria-label="Earlier half hour"
        :disabled="chosenTime <= firstHour"
        @click="chosenTime -= timeStep"
      >
        <ChevronLeft :size="18" />
      </button>

      <div aria-live="polite">
        <strong>{{ dayLabel(chosenDay) }} · {{ clock(chosenTime) }}</strong>
        <span
          class="occupancy"
          :class="selection.status"
        >
          {{ selection.status }}
          <template v-if="selection.value !== null">· {{ capacity(selection.value, selection.future) }}</template>
          <span v-else>· {{ notice }}</span>
        </span>
      </div>

      <button
        class="icon-btn"
        aria-label="Later half hour"
        :disabled="chosenTime >= lastHour"
        @click="chosenTime += timeStep"
      >
        <ChevronRight :size="18" />
      </button>
    </div>

    <div class="spot-actions">
      <button
        class="secondary"
        @click="apply(false)"
      >
        {{ showDetails ? "View place" : "View in Trends" }}
      </button>

      <button
        class="primary"
        :disabled="selection.value === null"
        @click="apply(true)"
      >
        <CalendarPlus :size="16" />
        Plan a visit
      </button>
    </div>
  </div>
</template>
