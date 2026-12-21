<script setup lang="ts">
  import { amenities, type Amenity } from "~/data/places";

  const selected = defineModel<Amenity[]>({ required: true });

  function toggle(amenity: Amenity) {
    selected.value = selected.value.includes(amenity)
      ? selected.value.filter((item) => item !== amenity)
      : [...selected.value, amenity];
  }
</script>

<template>
  <div>
    <h3>Amenities</h3>
    <div class="chips">
      <button
        v-for="amenity in amenities"
        :key="amenity"
        :aria-pressed="selected.includes(amenity)"
        @click="toggle(amenity)"
      >
        {{ amenity }}
      </button>
    </div>
  </div>
</template>
