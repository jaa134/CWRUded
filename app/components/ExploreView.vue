<script setup lang="ts">
  import {
    Search,
    List,
    Map as MapIcon,
    ChevronUp,
    Expand,
    SlidersHorizontal,
    ChevronDown,
    ArrowLeft,
    Bookmark,
    X,
    Headphones,
    Coffee,
    ArrowUpDown,
    CalendarPlus,
    ChevronRight,
    ChartNoAxesColumn,
    MapPin,
    ArrowUpRight,
    Clock3,
    CalendarDays,
  } from "@lucide/vue";
  import {
    activities,
    amenities,
    clock,
    crowd,
    level,
    capacity,
    today,
    now,
    isForecast,
    places,
    events,
    activeEvents,
    typical,
    hours,
    type Place,
  } from "../data/campus";
  import { breakdowns, reading } from "../data/spaces";
  import { locations, walkingDirections } from "../data/locations";
  import { quieter } from "../lib/planning";
  const {
    time,
    forecast,
    day,
    selected,
    space,
    saved,
    settings: filters,
    expanded,
    panel,
    three,
    toggleSaved,
    showEvent,
    navigate,
    compared,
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
  const list = computed(() => {
    const f = filters.value;
    const terms = f.search.trim().toLowerCase().split(/\s+/);
    const matches = places.filter((p) => {
      const n = crowd(p, day.value, time.value);
      const listing = breakdowns[p.id];
      const location = locations[p.id];
      const text = [
        p.name,
        p.aliases,
        location?.code,
        location?.address,
        p.area,
        ...p.activities,
        ...(listing?.spaces.map((s) => s.name + " " + s.detail) ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return (
        (f.activity === "All" || p.activities.some((a) => a === f.activity)) &&
        (!f.floors || listing?.type === "Floor") &&
        terms.every((term) => text.includes(term)) &&
        (!f.open || n !== null) &&
        (!f.quiet || level(n) === "Quiet") &&
        f.extras.every((i) => p.extras.includes(i))
      );
    });
    const score = (p: Place) => crowd(p, day.value, time.value) ?? 101;
    if (f.order === "Quietest") matches.sort((a, b) => score(a) - score(b));
    if (f.order === "Name") matches.sort((a, b) => a.name.localeCompare(b.name));
    if (f.order === "Busiest")
      matches.sort((a, b) => (crowd(b, day.value, time.value) ?? -1) - (crowd(a, day.value, time.value) ?? -1));
    return matches;
  });
  function clearFilters() {
    filters.value = initialFilters();
  }
  function selectPin(p: Place) {
    space.value = undefined;
    selected.value = p.id;
    expanded.value = false;
  }
  const n = computed(() => (props.current ? crowd(props.current, day.value, time.value) : null));
  const chart = computed(() => {
    const p = props.current;
    if (!p) return [];
    return hours.map((h) => {
      const value = reading(p, day.value, h, space.value);
      const future = isForecast(day.value, h) && value !== null;
      const isNow = day.value === today && h === now;
      const label = [clock(h), isNow ? "Now" : future ? "Forecast" : "", capacity(value)].filter(Boolean).join(" · ");
      return { h, value, future, isNow, label };
    });
  });
  const currentReading = computed(() =>
    props.current ? reading(props.current, day.value, time.value, space.value) : null,
  );
  const related = computed(() => events.filter((e) => e.location === selected.value && e.day === day.value));
  const active = computed(() => (props.current ? activeEvents(props.current, day.value, time.value) : []));
  const next = computed(() => (props.current ? quieter(props.current, day.value, time.value, space.value) : undefined));
  function compare(p: Place) {
    compared.value = [p.id, ...compared.value.filter((id) => id !== p.id)].slice(0, 3);
    navigate("Trends");
  }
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
    :class="{ expanded, details: current }"
    aria-label="Places"
  >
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
      <template v-else-if="expanded"><MapIcon :size="15" />Show map<ChevronDown :size="15" /></template>
      <template v-else
        ><List :size="16" />{{ list.length }} {{ list.length === 1 ? "place" : "places" }}<ChevronUp :size="15"
      /></template>
    </button>
    <template v-if="!current">
      <div class="drawer-top">
        <div class="sidebar-title">
          <h1>Explore campus</h1>
          <p>Case Western Reserve University</p>
        </div>
        <div class="searchline">
          <label class="search"
            ><Search :size="19" /><input
              v-model="filters.search"
              type="search"
              placeholder="Place, room or code…"
              aria-label="Search places"
              @focus="expanded = true" /><button
              v-if="filters.search"
              aria-label="Clear search"
              @click.prevent="filters.search = ''"
            >
              <X :size="17" /></button
          ></label>
          <button
            class="filter-btn"
            aria-label="Filter places"
            :class="{ chosen: count }"
            @click="panel = 'filters'"
          >
            <SlidersHorizontal :size="19" /><small v-if="count">{{ count }}</small>
          </button>
        </div>
        <div class="quick-actions">
          <button @click="panel = 'quiet'"><Headphones :size="18" />Find a quiet spot</button>
          <button @click="panel = 'break'"><Coffee :size="18" />Plan a break</button>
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
            />{{ c }}
          </button>
        </div>
        <div class="list-header">
          <strong
            class="result-count"
            role="status"
          >
            {{ list.length }} {{ list.length === 1 ? "place" : "places" }}
          </strong>
          <label class="sort"
            ><ArrowUpDown :size="14" />{{ filters.order }}<ChevronDown :size="14" /><select
              v-model="filters.order"
              aria-label="Sort places"
            >
              <option
                v-for="o in ['Recommended', 'Quietest', 'Busiest', 'Name']"
                :key="o"
              >
                {{ o }}
              </option>
            </select></label
          >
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
            :class="level(n)"
            class="occupancy"
            ><i class="dot" />{{ level(n) }} {{ n === null ? "" : capacity(n, forecast) }} · {{ clock(time)
            }}{{ forecast && n !== null ? " · Forecast" : "" }}</span
          >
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
        <button
          class="show-details"
          @click="expanded = !expanded"
        >
          {{ expanded ? "Show map" : "View details and activity" }}<ChevronDown :size="16" />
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
              <MapPin :size="16" />{{ locations[current.id]?.address }}<ArrowUpRight :size="14" /> </a
            ><span><Clock3 :size="16" />{{ clock(current.open, true) }} – {{ clock(current.close, true) }}</span
            ><span
              ><SpotIcon
                :place="current"
                :size="16"
              />{{ current.activities.join(" · ") }}</span
            >
          </div>
        </div>
        <div class="spot-actions">
          <button
            class="primary"
            @click="panel = 'block'"
          >
            <CalendarPlus :size="17" />Plan a visit</button
          ><button
            class="secondary"
            @click="compare(current)"
          >
            <ChartNoAxesColumn :size="17" />Compare
          </button>
        </div>
        <SpaceSelector :place="current" />
        <section class="detail-section">
          <h3 class="chart-heading">
            {{ space || "Overall" }} · {{ clock(time) }}
            <span
              class="occupancy"
              :class="level(currentReading)"
              >{{ capacity(currentReading, forecast) }}</span
            >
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
              @click="time = h"
            >
              <span :style="{ height: (value ?? 3) + '%' }" />
              <i
                v-if="isNow"
                class="now-marker"
                aria-hidden="true"
                >Now</i
              >
            </button>
          </div>
          <div class="axis"><span>6 AM</span><span>12 PM</span><span>6 PM</span><span>12 AM</span></div>
          <p
            v-if="active.length"
            class="in-session"
          >
            <CalendarDays :size="16" /><b>{{ active[0]?.title }}</b> adds
            {{ (n ?? 0) - (typical(current, day, time) ?? 0) }} percentage points overall until
            {{ clock(active[0]!.end) }}.
          </p>
          <p v-else>
            {{ n === null ? "Closed at this time." : "Typical activity for this time. No events in progress." }}
          </p>
          <button
            v-if="next && level(currentReading) !== 'Quiet'"
            class="text-btn"
            @click="time = next"
          >
            Next quiet time · {{ clock(next) }} <ChevronRight :size="16" />
          </button>
        </section>
        <section class="detail-section">
          <h3>Amenities</h3>
          <div class="tags">
            <span
              v-for="i in current.extras"
              :key="i"
              >{{ amenities[i] }}</span
            >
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
            <span
              ><strong>{{ e.title }}</strong
              ><small>{{ clock(e.start) }} – {{ clock(e.end) }} · {{ e.room }}</small></span
            ><ChevronRight :size="18" />
          </button>
          <p v-if="!related.length">No events scheduled here this day.</p>
          <button
            class="text-btn"
            @click="navigate('Events')"
          >
            Browse all events <ChevronRight :size="16" />
          </button>
        </section>
      </div>
    </template>
  </aside>
  <CampusMap
    v-model:time="time"
    v-model:day="day"
    v-model:three="three"
    :selected="current"
    :list="list"
    @select="selectPin"
  />
</template>
