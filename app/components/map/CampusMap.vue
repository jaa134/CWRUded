<script setup lang="ts">
  import type { Place } from "~/data/places";
  import type { Route } from "~/lib/walking";

  const props = defineProps<{ list: Place[]; selected?: Place; route?: Route }>();
  const emit = defineEmits<{ select: [place: Place] }>();
  const { walk } = useCampus();

  const frame = useTemplateRef("frame");
  const canvas = useTemplateRef("canvas");

  const {
    camera,
    pins,
    noiseMode,
    failed,
    loadMap,
    zoom,
    reset,
    keys,
    startPointer,
    movePointer,
    endPointer,
    cancelPointer,
  } = useMapRenderer(props, frame, canvas, (place) => emit("select", place));

  const timeline = useTemplateRef("timeline");
  defineExpose({ chooseTime: (hour: number) => timeline.value?.chooseTime(hour) });
</script>

<template>
  <section
    ref="frame"
    class="campus-map"
    :class="{ walking: walk, 'map-unavailable': failed }"
    aria-label="Interactive campus map"
  >
    <canvas
      ref="canvas"
      :tabindex="failed ? -1 : 0"
      aria-label="Campus map. Use arrow keys to pan, plus and minus to zoom, Home to reset."
      @keydown="keys"
      @contextmenu.prevent
      @pointerdown="startPointer"
      @pointermove="movePointer"
      @pointerup="endPointer"
      @pointercancel="cancelPointer"
      @lostpointercapture="cancelPointer"
      @wheel.prevent="zoom(Math.exp(-$event.deltaY * 0.0018))"
    />

    <p
      v-if="failed"
      class="map-error"
      role="status"
    >
      Campus drawing unavailable.
      <span>Select a place from the list.</span>
      <button
        class="text-btn"
        @click="loadMap"
      >
        Retry map
      </button>
    </p>

    <WalkOverlay
      v-if="route && !failed"
      :camera="camera"
      :route="route"
    />

    <MapPins
      :pins="pins"
      :selected="selected"
      :noise-mode="noiseMode"
      @select="emit('select', $event)"
    />

    <MapControls
      v-model:angle="camera.angle"
      :failed="failed"
      :noise-mode="noiseMode"
      @zoom="zoom"
      @reset="reset"
    />

    <MapTimeline ref="timeline" />
    <a
      class="source"
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noopener"
    >
      © OpenStreetMap contributors
    </a>
  </section>
</template>
