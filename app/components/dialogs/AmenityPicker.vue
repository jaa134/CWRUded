<script setup lang="ts">
  import { amenities } from "~/data/places";

  const extras = defineModel<number[]>({ required: true });

  function toggle(index: number) {
    extras.value = extras.value.includes(index) ? extras.value.filter((id) => id !== index) : [...extras.value, index];
  }
</script>

<template>
  <div>
    <h3>Amenities</h3>
    <div class="chips">
      <button
        v-for="(a, i) in amenities"
        :key="a"
        :aria-pressed="extras.includes(i)"
        @click="toggle(i)"
      >
        {{ a }}
      </button>
    </div>
  </div>
</template>
