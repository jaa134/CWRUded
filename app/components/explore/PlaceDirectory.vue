<script setup lang="ts">
  import { Search, Layers, SlidersHorizontal, ChevronDown, X, Headphones, Coffee, ArrowUpDown } from "@lucide/vue";
  import { activities, type Place } from "~/data/places";
  import { initialFilters, sortOrders } from "~/lib/directory";

  defineProps<{ list: Place[] }>();

  const { settings: filters, expanded, panel, layers } = useCampus();
  const scroller = useTemplateRef("scroller");
  defineExpose({ scroller });

  const count = computed(
    () =>
      Number(filters.value.open) +
      Number(filters.value.quiet) +
      Number(filters.value.floors) +
      filters.value.amenities.length,
  );

  const categories = ["All", ...activities] as const;
  const layerLabel = computed(() => (layers.value.length > 1 ? layers.value.length + " layers" : layers.value[0]));

  function clearFilters() {
    filters.value = initialFilters();
    layers.value = [];
  }
</script>

<template>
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
      ref="scroller"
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
