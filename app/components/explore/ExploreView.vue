<script setup lang="ts">
  import {
    Search,
    Layers,
    List,
    Map as MapIcon,
    ChevronUp,
    SlidersHorizontal,
    ChevronDown,
    ArrowLeft,
    Bookmark,
    X,
    Headphones,
    Coffee,
    ArrowUpDown,
  } from "@lucide/vue";
  import { activities, type Place } from "~/data/places";
  import { walkingRoute } from "~/lib/walking";
  import { clock } from "~/lib/time";
  import { crowd, level, capacity } from "~/lib/occupancy";
  import { initialFilters, searchPlaces, sortOrders } from "~/lib/directory";

  const {
    time,
    forecast,
    day,
    selected,
    saved,
    settings: filters,
    expanded,
    panel,
    layers,
    walk,
    editingWalk,
    showPlace,
    toggleSaved,
  } = useCampus();

  const props = defineProps<{ current?: Place }>();
  const drawer = ref<HTMLElement>();
  const scroll = ref<HTMLElement>();

  const count = computed(
    () =>
      Number(filters.value.open) +
      Number(filters.value.quiet) +
      Number(filters.value.floors) +
      filters.value.extras.length,
  );

  const categories = ["All", ...activities] as const;

  const list = computed(() =>
    searchPlaces(filters.value, (place) => crowd(place, day.value, time.value), layers.value),
  );

  const layerLabel = computed(() => (layers.value.length > 1 ? layers.value.length + " layers" : layers.value[0]));

  const route = computed(() => {
    if (!walk.value) return;
    // Only the crowd-weighted path needs a new camera fit when the clock moves.
    if (walk.value.mode === "quiet") return walkingRoute(walk.value, day.value, time.value);
    return walkingRoute(walk.value);
  });

  function clearFilters() {
    filters.value = initialFilters();
    layers.value = [];
  }

  const map = useTemplateRef("map");
  const overall = computed(() => (props.current ? crowd(props.current, day.value, time.value) : null));

  // The list scrolls on tall screens. On short landscape screens the whole drawer scrolls.
  let listPosition = 0;
  let drawerPosition = 0;
  let listWasOpen = false;

  watch([selected, expanded], async ([id], [previous, wasOpen]) => {
    if (id === previous) return;

    if (!previous) {
      listWasOpen = wasOpen;
      listPosition = scroll.value?.scrollTop ?? 0;
      drawerPosition = drawer.value?.scrollTop ?? 0;
    }

    if (!id) expanded.value = listWasOpen;

    await nextTick();
    scroll.value?.scrollTo(0, id ? 0 : listPosition);
    drawer.value?.scrollTo(0, id ? 0 : drawerPosition);
  });

  // A route temporarily replaces the drawer. Keep the user's place in a long list
  // or the nearby suggestions when they close it without changing destinations.
  let beforeWalk: { id?: string; content: number; drawer: number } | undefined;

  watch(
    () => !!walk.value,
    async (walking) => {
      if (walking) {
        beforeWalk = {
          id: selected.value,
          content: scroll.value?.scrollTop ?? 0,
          drawer: drawer.value?.scrollTop ?? 0,
        };

        drawer.value?.scrollTo(0, 0);
        return;
      }

      if (!beforeWalk || selected.value !== beforeWalk.id) return;

      await nextTick();
      scroll.value?.scrollTo(0, beforeWalk.content);
      drawer.value?.scrollTo(0, beforeWalk.drawer);
    },
  );

  watch(filters, () => scroll.value?.scrollTo(0, 0), { deep: true });

  const touch = ref(0);

  function swipe(e: TouchEvent) {
    const y = e.changedTouches[0]!.clientY - touch.value;
    if (Math.abs(y) > 18) expanded.value = y < 0;
  }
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
        @touchstart="touch = $event.touches[0]!.clientY"
        @touchend="swipe"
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

      <template v-if="!current">
        <div class="drawer-top">
          <div class="sidebar-title">
            <h1>Explore campus</h1>
            <p>Case Western Reserve University</p>
          </div>

          <div class="searchline">
            <label class="search">
              <Search :size="19" />
              <input
                v-model="filters.search"
                type="search"
                placeholder="Place, room or code…"
                aria-label="Search places"
                @focus="expanded = true"
              />

              <button
                v-if="filters.search"
                aria-label="Clear search"
                @click.prevent="filters.search = ''"
              >
                <X :size="17" />
              </button>
            </label>

            <button
              class="filter-btn"
              aria-label="Filter places"
              :class="{ chosen: count }"
              @click="panel = 'filters'"
            >
              <SlidersHorizontal :size="19" />
              <small v-if="count">{{ count }}</small>
            </button>
          </div>

          <div class="quick-actions">
            <button @click="panel = 'quiet'">
              <Headphones :size="18" />
              Find a quiet spot
            </button>

            <button @click="panel = 'break'">
              <Coffee :size="18" />
              Plan a break
            </button>
          </div>
        </div>

        <div class="places-list">
          <div
            class="categories"
            role="group"
            aria-label="Activity"
          >
            <button
              v-for="c in categories"
              :key="c"
              :aria-pressed="filters.activity === c"
              @click="filters.activity = c"
            >
              <SpotIcon
                :activity="c"
                :size="18"
              />
              {{ c }}
            </button>
          </div>

          <div class="list-header">
            <strong
              class="result-count"
              role="status"
            >
              {{ list.length }} {{ list.length === 1 ? "place" : "places" }}
            </strong>

            <button
              v-if="layers.length"
              class="layer-tag"
              :title="layers.join(', ')"
              :aria-label="'Edit map layers · ' + layers.join(', ')"
              @click="panel = 'layers'"
            >
              <span class="layer-label">{{ layerLabel }}</span>
              <span class="layer-count">
                <Layers :size="14" />
                {{ layers.length }}
              </span>
            </button>

            <label class="sort">
              <ArrowUpDown :size="14" />
              {{ filters.order }}
              <ChevronDown :size="14" />
              <select
                v-model="filters.order"
                aria-label="Sort places"
              >
                <option
                  v-for="o in sortOrders"
                  :key="o"
                >
                  {{ o }}
                </option>
              </select>
            </label>
          </div>

          <div
            ref="scroll"
            class="row-scroll"
          >
            <PlaceRow
              v-for="p in list"
              :key="p.id"
              :spot="p"
              with-spaces
            />

            <div
              v-if="!list.length"
              class="empty"
            >
              <h3>No places match</h3>
              <button
                class="text-btn"
                @click="clearFilters"
              >
                Clear filters
              </button>
            </div>
          </div>
        </div>
      </template>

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
          ref="scroll"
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
