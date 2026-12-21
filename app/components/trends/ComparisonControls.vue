<script setup lang="ts">
  import { Plus, X } from "@lucide/vue";
  import { places } from "~/data/places";
  import { capacity } from "~/lib/occupancy";
  import { comparisonLimit, type TrendReading } from "~/lib/trends";

  defineProps<{ readings: TrendReading[] }>();
  const { compared, forecast } = useCampus();

  function change(index: number, e: Event) {
    compared.value[index] = (e.target as HTMLSelectElement).value;
  }

  function add() {
    const p = places.find((p) => !compared.value.includes(p.id));
    if (p) compared.value.push(p.id);
  }
</script>

<template>
  <div class="compare-fields">
    <div
      v-for="(item, i) in readings"
      :key="item.destination.id"
      class="compare-field"
    >
      <i :style="{ background: item.color }" />
      <select
        :value="item.destination.id"
        :aria-label="'Place ' + (i + 1)"
        @change="change(i, $event)"
      >
        <option
          v-for="p in places"
          :key="p.id"
          :value="p.id"
          :disabled="p.id !== item.destination.id && compared.includes(p.id)"
        >
          {{ p.short }}
        </option>
      </select>

      <strong>{{ capacity(item.occupancy, forecast) }}</strong>
      <button
        v-if="readings.length > 1"
        :aria-label="'Remove ' + item.destination.name"
        @click="compared.splice(i, 1)"
      >
        <X :size="16" />
      </button>
    </div>

    <button
      v-if="readings.length < comparisonLimit"
      class="text-btn"
      @click="add"
    >
      <Plus :size="17" />
      Add place
    </button>
  </div>
</template>
