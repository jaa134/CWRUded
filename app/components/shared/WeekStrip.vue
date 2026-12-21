<script setup lang="ts">
  import { days, dayLabel } from "~/lib/time";

  const { day, plan } = useCampus();
  defineProps<{ schedule?: boolean }>();
</script>

<template>
  <div
    class="week-strip"
    role="group"
    aria-label="September 2026"
  >
    <button
      v-for="(d, i) in days"
      :key="d"
      :aria-label="dayLabel(i)"
      :aria-pressed="day === i"
      @click="day = i"
    >
      <span>{{ d }}</span>
      <b>{{ i + 14 }}</b>
      <i
        v-if="schedule && plan.some((s) => s.day === i)"
        title="Activities planned"
        aria-label="Activities planned"
      />
    </button>
  </div>
</template>
