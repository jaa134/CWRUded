<script setup lang="ts">
  import { BookOpen, Utensils, Dumbbell, Users, Trees, Coffee, House } from "@lucide/vue";
  import type { Place } from "../data/campus";
  defineProps<{ place: Place; size?: number }>();
  const icons = {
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
    :is="place.id === 'tomlinson' ? Coffee : icons[place.activities[0]!]"
    :size="size ?? 18"
    aria-hidden="true"
  />
</template>
