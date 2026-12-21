<script setup lang="ts">
  import { ChevronRight, MapPin } from "@lucide/vue";
  import { locations, walkingDirections, campusMap } from "~/data/locations";
  import { photos } from "~/data/photos";
  import { place } from "~/data/places";

  const { selected } = defineProps<{ selected: string }>();

  const destination = computed(() => locations[selected]);
  const photo = computed(() => photos[selected]);

  const failed = ref(false);
</script>

<template>
  <img
    v-if="photo && !failed"
    class="full-photo"
    :src="'/spots/' + selected + '.webp'"
    :alt="photo.alt ?? 'Photo of ' + place(selected).name"
    @error="failed = true"
  />

  <p
    v-else
    role="status"
    class="notice"
  >
    Photo unavailable. Use the address below to find the building.
  </p>

  <div
    v-if="destination"
    class="address-card"
  >
    <div>
      <strong>{{ destination.address }}</strong>
      <span>
        {{ place(selected).area }}
        <template v-if="destination.code">· {{ destination.code }}</template>
      </span>
    </div>
  </div>
  <p v-if="destination?.hint">{{ destination?.hint }}</p>
  <div class="location-actions">
    <a
      :href="walkingDirections(selected)"
      target="_blank"
      rel="noopener noreferrer"
    >
      <MapPin :size="17" />
      Walking directions
    </a>

    <a
      v-if="destination?.marker"
      :href="campusMap(destination?.marker)"
      target="_blank"
      rel="noopener noreferrer"
    >
      CWRU map
      <ChevronRight :size="16" />
    </a>
  </div>

  <p
    v-if="photo"
    class="photo-credit"
  >
    Photo · {{ photo.credit }} ·
    <a
      :href="photo.source"
      target="_blank"
      rel="noopener noreferrer"
    >
      {{ photo.link }}
    </a>
    ·
    <a
      href="/photo-credits.txt"
      target="_blank"
      rel="noopener"
    >
      All credits
    </a>
  </p>
</template>
