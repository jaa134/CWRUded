<script setup lang="ts">
  import {
    Box,
    Map as MapIcon,
    Plus,
    Minus,
    Scan,
    RotateCcw,
    RotateCw,
    ArrowUp,
    Layers,
    Footprints,
  } from "@lucide/vue";

  const props = defineProps<{ failed: boolean; noiseMode: boolean }>();
  const emit = defineEmits<{ zoom: [factor: number]; reset: [] }>();
  const angle = defineModel<number>("angle", { required: true });

  const { is3d, walk, panel, layers, soundMap, startWalk } = useCampus();
  const legend = computed(() => (props.noiseMode ? ["Low", "Medium", "High"] : ["Quiet", "Moderate", "Busy"]));
</script>

<template>
  <div
    v-show="!failed || !walk"
    class="map-toolbar raised"
  >
    <button
      v-show="!failed"
      :aria-pressed="!is3d"
      @click="is3d = false"
    >
      <MapIcon />
      2D
    </button>

    <button
      v-show="!failed"
      :aria-pressed="is3d"
      @click="is3d = true"
    >
      <Box />
      3D
    </button>

    <template v-if="!walk">
      <button
        class="map-action"
        title="Map layers"
        aria-label="Map layers"
        :class="{ chosen: layers.length || soundMap }"
        @click="panel = 'layers'"
      >
        <Layers />
        <span>Layers</span>
      </button>

      <button
        class="map-action"
        title="Walking routes"
        aria-label="Walking routes"
        @click="startWalk()"
      >
        <Footprints />
        <span>Walk</span>
      </button>
    </template>
  </div>

  <div
    v-show="!walk && !failed"
    class="legend raised"
  >
    <span
      v-for="(label, index) in legend"
      :key="label"
      :class="['Quiet', 'Moderate', 'Busy'][index]"
    >
      <i class="dot" />
      {{ label }}
    </span>
  </div>

  <div
    v-show="!failed"
    class="map-tools"
  >
    <button
      class="north raised"
      aria-label="Point north"
      title="Point north"
      @click="angle = 0"
    >
      <span :style="{ transform: 'rotate(' + angle + 'rad)' }">
        <b>N</b>
        <ArrowUp />
      </span>
    </button>

    <div
      v-if="is3d"
      class="raised rotate-tools"
    >
      <button
        aria-label="Rotate left"
        title="Rotate left"
        @click="angle -= Math.PI / 6"
      >
        <RotateCcw />
      </button>

      <button
        aria-label="Rotate right"
        title="Rotate right"
        @click="angle += Math.PI / 6"
      >
        <RotateCw />
      </button>
    </div>

    <div class="raised">
      <button
        aria-label="Zoom in"
        title="Zoom in"
        @click="emit('zoom', 1.25)"
      >
        <Plus />
      </button>

      <button
        aria-label="Zoom out"
        title="Zoom out"
        @click="emit('zoom', 0.8)"
      >
        <Minus />
      </button>
    </div>

    <button
      class="raised"
      aria-label="Reset map view"
      title="Reset map view"
      @click="emit('reset')"
    >
      <Scan />
    </button>
  </div>
</template>
