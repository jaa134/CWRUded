<script setup lang="ts">
  import { initialFilters } from "~/lib/directory";

  const { settings, panel, expanded } = useCampus();

  // Editing or cancelling a draft must not mutate the directory.
  const filter = ref({ ...settings.value, amenities: [...settings.value.amenities] });

  function apply() {
    settings.value = filter.value;
    expanded.value = true;
    panel.value = undefined;
  }
</script>

<template>
  <div class="chips">
    <button
      :aria-pressed="filter.open"
      @click="filter.open = !filter.open"
    >
      Open now
    </button>

    <button
      :aria-pressed="filter.quiet"
      @click="filter.quiet = !filter.quiet"
    >
      Quiet only
    </button>

    <button
      :aria-pressed="filter.floors"
      @click="filter.floors = !filter.floors"
    >
      Floor details
    </button>
  </div>
  <AmenityPicker v-model="filter.amenities" />
  <div class="spot-actions">
    <button
      class="secondary"
      @click="filter = initialFilters()"
    >
      Reset filters
    </button>

    <button
      class="primary"
      @click="apply"
    >
      Show places
    </button>
  </div>
</template>
