<script setup lang="ts">
  import { days, hours, clock } from "~/lib/time";

  const day = defineModel<number>("day", { required: true });
  const start = defineModel<number>("start", { required: true });
  const duration = defineModel<number>("duration", { required: true });
</script>

<template>
  <div class="form-grid time-fields">
    <label class="field">
      Day
      <select v-model.number="day">
        <option
          v-for="(d, i) in days"
          :key="d"
          :value="i"
        >
          {{ d }} {{ 14 + i }}
        </option>
      </select>
    </label>

    <label class="field">
      Start
      <select v-model.number="start">
        <option
          v-for="h in hours"
          :key="h"
          :value="h"
        >
          {{ clock(h) }}
        </option>
      </select>
    </label>

    <label class="field">
      Duration
      <select v-model.number="duration">
        <option
          v-for="m in [15, 30, 45, 60, 90, 120, 180]"
          :key="m"
          :value="m"
        >
          {{ m }} min
        </option>
      </select>
    </label>
  </div>
</template>
