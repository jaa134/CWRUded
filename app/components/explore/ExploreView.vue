<script setup lang="ts">
  import { List, Map as MapIcon, ChevronUp, ChevronDown, ArrowLeft, Bookmark } from "@lucide/vue";
  import type { Place } from "~/data/places";
  import { walkingRoute } from "~/lib/walking";
  import { clock } from "~/lib/time";
  import { crowd, level, capacity } from "~/lib/occupancy";
  import { searchPlaces } from "~/lib/directory";

  const {
    time,
    forecast,
    day,
    selected,
    saved,
    settings: filters,
    expanded,
    layers,
    walk,
    editingWalk,
    showPlace,
    toggleSaved,
  } = useCampus();

  const props = defineProps<{ current?: Place }>();

  const drawer = useTemplateRef("drawer");
  const directory = useTemplateRef("directory");
  const details = useTemplateRef("details");
  const content = computed(() => directory.value?.scroller ?? details.value);
  const { startSwipe, endSwipe } = useExploreDrawer(drawer, content);

  const list = computed(() =>
    searchPlaces(filters.value, (place) => crowd(place, day.value, time.value), layers.value),
  );

  const route = computed(() => {
    if (!walk.value) return;
    // Only the crowd-weighted path needs a new camera fit when the clock moves.
    if (walk.value.mode === "quiet") return walkingRoute(walk.value, day.value, time.value);
    return walkingRoute(walk.value);
  });

  const map = useTemplateRef("map");
  const overall = computed(() => (props.current ? crowd(props.current, day.value, time.value) : null));
</script>

<template>
  <aside
    ref="drawer"
    class="drawer"
    :class="{ expanded: walk ? editingWalk : expanded, details: current && !walk }"
    :aria-label="walk ? 'Walking route' : 'Places'"
  >
    <WalkPanel
      v-if="walk"
      :trip="walk"
      :route="route"
    />

    <template v-else>
      <button
        class="grab"
        :aria-label="expanded ? 'Collapse list' : 'Expand list'"
        :aria-expanded="expanded"
        @touchstart="startSwipe"
        @touchend="endSwipe"
        @click="expanded = !expanded"
      >
        <span
          v-if="current"
          class="grip"
        />

        <template v-else-if="expanded">
          <MapIcon :size="15" />
          Show map
          <ChevronDown :size="15" />
        </template>

        <template v-else>
          <List :size="16" />
          {{ list.length }} {{ list.length === 1 ? "place" : "places" }}
          <ChevronUp :size="15" />
        </template>
      </button>

      <PlaceDirectory
        v-if="!current"
        ref="directory"
        :list="list"
      />

      <template v-else>
        <div class="detail-head">
          <button
            class="icon-btn"
            aria-label="Back to places"
            @click="selected = undefined"
          >
            <ArrowLeft :size="21" />
          </button>

          <button
            class="detail-name"
            @click="expanded = !expanded"
          >
            <strong>{{ current.name }}</strong>
            <span
              :class="level(overall)"
              class="occupancy"
            >
              <i class="dot" />
              {{ level(overall) }} {{ overall === null ? "" : capacity(overall, forecast) }} · {{ clock(time) }}
              <span
                v-if="forecast && overall !== null"
                class="forecast-label"
              >
                · Forecast
              </span>
            </span>
          </button>

          <button
            class="save-button icon-btn"
            :aria-label="(saved.includes(current.id) ? 'Unsave ' : 'Save ') + current.name"
            :aria-pressed="saved.includes(current.id)"
            @click="toggleSaved(current.id)"
          >
            <Bookmark
              :size="21"
              :fill="saved.includes(current.id) ? 'currentColor' : 'none'"
            />
          </button>
        </div>

        <div
          ref="details"
          class="detail-scroll"
        >
          <PlaceDetails
            :current="current"
            :overall="overall"
            @choose-time="map?.chooseTime($event)"
          />
        </div>
      </template>
    </template>
  </aside>

  <CampusMap
    ref="map"
    :selected="current"
    :route="route"
    :list="list"
    @select="showPlace"
  />
</template>
