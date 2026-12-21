<script setup lang="ts">
  import { CalendarPlus, Clock3 } from "@lucide/vue";
  import { clock } from "~/lib/time";
  import { conflict, type Slot } from "~/lib/schedule";

  const { entry, disabled } = defineProps<{ entry: Slot; disabled?: boolean }>();
  const { day, plan, toggleSlot, navigate } = useCampus();

  const collision = computed(() => plan.value.find((other) => conflict(other, entry)));
  const planned = computed(() => plan.value.some((item) => item.id === entry.id));

  function updatePlan() {
    day.value = entry.day;
    toggleSlot(entry);
    navigate("My day");
  }
</script>

<template>
  <p
    v-if="!disabled && collision"
    class="notice"
  >
    <Clock3 :size="16" />
    Overlaps with {{ collision.title }} at {{ clock(collision.start) }}.
  </p>

  <button
    class="primary"
    :disabled="disabled"
    @click="updatePlan"
  >
    <CalendarPlus :size="18" />
    {{ planned ? "Remove from My day" : "Add to My day" }}
  </button>
</template>
