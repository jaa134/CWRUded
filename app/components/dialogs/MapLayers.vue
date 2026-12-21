<script setup lang="ts">
  import {
    BookOpen,
    Utensils,
    Dumbbell,
    Trees,
    Printer,
    Droplets,
    Bike,
    CarFront,
    Bath,
    Check,
    Volume2,
    Users,
  } from "@lucide/vue";
  import { place } from "~/data/places";
  import { activityLayers, services, matchesLayers, type Layer } from "~/data/layers";
  import { initialFilters, searchPlaces } from "~/lib/directory";
  import { crowd } from "~/lib/occupancy";

  const icons = {
    Study: BookOpen,
    Dining: Utensils,
    Fitness: Dumbbell,
    Outdoors: Trees,
    Printers: Printer,
    Restrooms: Bath,
    "Water fountains": Droplets,
    "Bike racks": Bike,
    "Parking nearby": CarFront,
  };

  const groups = [
    { title: "Activities", items: activityLayers },
    { title: "Facilities", items: services },
  ];

  const { layers, soundMap, day, time, settings, panel, selected, space, expanded } = useCampus();

  const sound = ref(soundMap.value);
  const draft = ref([...layers.value]);
  const clearSearch = ref(false);

  const count = computed(() => {
    const filters = clearSearch.value ? initialFilters() : settings.value;
    return searchPlaces(filters, (p) => crowd(p, day.value, time.value), draft.value).length;
  });

  function toggle(layer: Layer) {
    draft.value = draft.value.includes(layer) ? draft.value.filter((item) => item !== layer) : [...draft.value, layer];
  }

  function reset() {
    draft.value = [];
    sound.value = false;
    clearSearch.value = false;
  }

  async function apply() {
    if (clearSearch.value) settings.value = initialFilters();
    layers.value = draft.value;
    soundMap.value = sound.value;

    if (selected.value && !matchesLayers(place(selected.value), draft.value)) {
      selected.value = undefined;
      space.value = undefined;

      // Let the directory restore its position before showing the filtered map.
      await nextTick();
    }

    expanded.value = false;
    panel.value = undefined;
  }
</script>

<template>
  <div class="tool-scroll layer-options">
    <section>
      <h3>Color the map by</h3>
      <div class="layer-mode">
        <button
          :aria-pressed="!sound"
          @click="sound = false"
        >
          <Users :size="17" />
          Crowd level
        </button>

        <button
          :aria-pressed="sound"
          @click="sound = true"
        >
          <Volume2 :size="17" />
          Noise level
        </button>
      </div>
    </section>

    <section
      v-for="group in groups"
      :key="group.title"
    >
      <h3>{{ group.title }}</h3>

      <div class="layer-grid">
        <button
          v-for="name in group.items"
          :key="name"
          :aria-pressed="draft.includes(name)"
          @click="toggle(name)"
        >
          <component
            :is="icons[name]"
            :size="17"
          />
          {{ name }}
          <Check
            v-if="draft.includes(name)"
            :size="15"
          />
        </button>
      </div>
    </section>

    <p>Places can match any selected layer. Facilities at or near each building are simulated.</p>
  </div>

  <div class="tool-footer">
    <p
      v-if="!count"
      role="status"
    >
      No matches.
      <button
        class="text-btn"
        @click="clearSearch = true"
      >
        Clear search filters
      </button>
    </p>

    <p
      v-else-if="clearSearch"
      role="status"
    >
      Applying these layers will clear your search filters.
    </p>

    <div class="spot-actions">
      <button
        class="secondary"
        @click="reset"
      >
        Reset layers
      </button>

      <button
        class="primary"
        :disabled="!count"
        @click="apply"
      >
        Show {{ count }} {{ count === 1 ? "place" : "places" }}
      </button>
    </div>
  </div>
</template>
