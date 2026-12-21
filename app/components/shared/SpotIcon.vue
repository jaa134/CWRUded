<script setup lang="ts">
  import { BookOpen, Utensils, Dumbbell, Users, Trees, Coffee, House, LayoutGrid } from "@lucide/vue";
  import type { Activity, Place } from "~/data/places";

  defineProps<{ place?: Place; activity?: Activity | "All"; size?: number }>();

  const icons = {
    All: LayoutGrid,
    Study: BookOpen,
    Dining: Utensils,
    Fitness: Dumbbell,
    Social: Users,
    Outdoors: Trees,
    Housing: House,
  };
</script>

<template>
  <component
    :is="place?.id === 'tomlinson' ? Coffee : icons[activity ?? place?.activities[0] ?? 'All']"
    :size="size ?? 18"
    aria-hidden="true"
  />
</template>
