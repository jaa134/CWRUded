<script setup lang="ts">
  import { routeMarkers } from "~/lib/map/fit";
  import { projection, type Camera } from "~/lib/map/projection";
  import type { Route } from "~/lib/walking";

  const { camera, route } = defineProps<{ camera: Camera; route: Route }>();

  const line = computed(() => {
    const { project } = projection(camera);
    return route.points.map((p) => project(p.x, p.y));
  });

  const points = computed(() => line.value.map((p) => p.x + "," + p.y).join(" "));
  const ends = computed(() => routeMarkers(line.value[0]!, line.value.at(-1)!));
</script>

<template>
  <svg
    class="walk-overlay"
    aria-hidden="true"
  >
    <polyline
      :points="points"
      stroke="white"
      stroke-width="9"
    />

    <polyline
      :points="points"
      stroke="#254bdd"
      stroke-width="5"
    />

    <polyline
      :points="points"
      stroke="#adc9ff"
      stroke-width="2"
      stroke-dasharray="2 12"
    />

    <g
      v-for="(point, i) in ends"
      :key="i"
      :transform="'translate(' + point.x + ' ' + point.y + ')'"
    >
      <circle
        r="13"
        :fill="i ? '#254bdd' : '#17233c'"
        stroke="white"
        stroke-width="2.5"
      />

      <text
        y="5"
        text-anchor="middle"
        fill="white"
      >
        {{ i ? "B" : "A" }}
      </text>
    </g>
  </svg>
</template>
