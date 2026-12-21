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
    Volume2,
  } from "@lucide/vue";
  import { places, type Place } from "~/data/places";
  import { crowd, level, capacity } from "~/lib/occupancy";
  import { noise, sounds } from "~/lib/insights";
  import type { Route } from "~/lib/walking";
  import { loadScene, type Scene } from "~/lib/map/scene";
  import { draw } from "~/lib/map/renderer";
  import { routeViewport } from "~/lib/map/fit";
  import { projection } from "~/lib/map/projection";
  import { layoutMarkers, type MapBounds, type Size, type Marker } from "~/lib/map/markerLayout";

  const landmarks = new Set([
    "ksl",
    "tink",
    "thwing",
    "veale",
    "leutner",
    "nord",
    "pbl",
    "cafe",
    "wyant",
    "fribley",
    "think",
    "lagoon",
    "field",
    "uptown",
    "onetoone",
    "wade",
  ]);

  const props = defineProps<{ list: Place[]; selected?: Place; route?: Route }>();
  const emit = defineEmits<{ select: [p: Place] }>();

  const { day, time, forecast, panel, layers, soundMap, walk, startWalk } = useCampus();
  const dark = useState<boolean>("dark");

  const noiseMode = computed(() => soundMap.value && !walk.value);
  const legend = computed(() => (noiseMode.value ? ["Low", "Medium", "High"] : ["Quiet", "Moderate", "Busy"]));

  const timeline = useTemplateRef("timeline");
  defineExpose({ chooseTime: (hour: number) => timeline.value?.chooseTime(hour) });

  const canvas = ref<HTMLCanvasElement>();
  const frame = ref<HTMLElement>();

  let scene: Scene | undefined;
  let atPoint: ReturnType<typeof draw> | undefined;
  let observer: ResizeObserver;

  let controls: MapBounds[] = [];
  const metrics = new Map<string, Size>();

  const pins = shallowRef<(Marker & { occupancy: number | null; tone: ReturnType<typeof level> })[]>([]);
  const failed = ref(false);

  const { camera, routeFrame, is3d, zoom, reset, keys, startPointer, movePointer, endPointer, cancelPointer } =
    useMapCamera(props, (x, y) => {
      if (walk.value) return;
      const spot = atPoint?.(x, y);
      if (spot) emit("select", spot);
    });

  // Keep landmark priority independent of directory sorting and crowd levels.
  const ordered = computed(() => {
    if (walk.value) return places.filter((p) => p.id === walk.value?.from || p.id === walk.value?.to);

    const selected = props.selected;
    const ids = new Set(props.list.map((place) => place.id));
    const visible = places.filter((place) => place.id !== selected?.id && ids.has(place.id));

    if (selected) visible.unshift(selected);
    return visible;
  });

  const readings = computed(
    () => new Map(ordered.value.map((place) => [place.id, crowd(place, day.value, time.value)])),
  );

  const tones = computed(
    () =>
      new Map(
        ordered.value.map((p) => {
          const value = readings.value.get(p.id) ?? null;
          return [p.id, noiseMode.value ? noise(p, day.value, time.value, value) : level(value)];
        }),
      ),
  );

  let animation = 0;

  function render() {
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(paint);
  }

  function paint() {
    if (!canvas.value || !metrics.size || !scene || failed.value) return;

    const { project } = projection(camera);

    const anchors = walk.value
      ? []
      : ordered.value.map((p) => ({
          p,
          name: metrics.get(p.id)!,
          secondary:
            ordered.value.length > 12 && camera.scale < 1.08 && p.id !== props.selected?.id && !landmarks.has(p.id),
          ...project(p.x, p.y, scene?.roofs.get(p.id)),
        }));

    const { markers, reserved } = layoutMarkers(anchors, camera, controls);

    try {
      atPoint = draw(canvas.value, {
        scene,
        camera,
        tones: tones.value,
        selected: props.selected,
        dark: dark.value,
        reserved,
      });

      pins.value = markers.map((marker) => ({
        ...marker,
        occupancy: readings.value.get(marker.p.id) ?? null,
        tone: tones.value.get(marker.p.id)!,
      }));
    } catch (error) {
      showError(error);
    }
  }

  function showError(error: unknown) {
    console.warn("Campus drawing unavailable", error);
    failed.value = true;
    atPoint = undefined;
    pins.value = [];
  }

  let request: AbortController | undefined;

  async function loadMap() {
    failed.value = false;
    const controller = new AbortController();
    request = controller;

    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const drawing = await loadScene(controller.signal);
      if (request !== controller) return;
      scene = drawing;
      render();
    } catch (error) {
      if (request === controller) showError(error);
    } finally {
      clearTimeout(timeout);
      if (request === controller) request = undefined;
    }
  }

  function pinLabel(name: string, occupancy: number | null, tone: keyof typeof sounds) {
    if (occupancy === null) return `${name} · Closed`;

    const prefix = forecast.value ? "Forecast · " : "";
    const sound = noiseMode.value ? " · " + sounds[tone] + " noise" : "";
    return `${name} · ${prefix}${level(occupancy)} ${capacity(occupancy)}${sound}`;
  }

  function position(rect: MapBounds, origin?: MapBounds) {
    return {
      left: rect.left - (origin?.left ?? 0) + "px",
      top: rect.top - (origin?.top ?? 0) + "px",
      width: rect.right - rect.left + "px",
      height: rect.bottom - rect.top + "px",
    };
  }

  onMounted(() => {
    const container = frame.value!;

    const overlays = [".map-toolbar", ".map-tools", ".time-bar", ".legend", ".source"].map((selector) =>
      container.querySelector(selector)!,
    );

    const drawer = container.parentElement?.querySelector(".drawer");
    if (drawer) overlays.push(drawer);

    const samples = Array.from(container.querySelectorAll<HTMLElement>("[data-measure]"));

    observer = new ResizeObserver(() => {
      // Measure the real font once per size change, never on each pan frame.
      for (const sample of samples) {
        const { width, height } = sample.getBoundingClientRect();
        metrics.set(sample.dataset.measure!, { width: Math.ceil(width), height: Math.ceil(height) });
      }

      const rect = container.getBoundingClientRect();

      controls = overlays.map((el) => {
        const b = el.getBoundingClientRect();

        return {
          left: b.left - rect.left,
          top: b.top - rect.top,
          right: b.right - rect.left,
          bottom: b.bottom - rect.top,
        };
      });

      const width = Math.round(rect.width);
      const height = Math.round(rect.height);

      if (walk.value) {
        const [toolbar, tools, timeline] = controls;
        routeFrame.value = routeViewport(width, toolbar!, tools!, timeline!);
      }

      if (camera.width !== width || camera.height !== height) {
        camera.width = width;
        camera.height = height;
        reset();
      }

      // ResizeObserver runs after animation callbacks and before the screen is
      // painted. Apply the new bounds now so the new toolbar and labels agree.
      cancelAnimationFrame(animation);
      paint();
    });

    observer.observe(container);

    for (const el of [...overlays, ...samples]) observer.observe(el);

    void loadMap();
  });

  watch([camera, dark, readings, tones], render);

  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(animation);
    request?.abort();
    request = undefined;
  });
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

    <div
      class="pin-measurements"
      aria-hidden="true"
      inert
    >
      <span
        v-for="p in places"
        :key="p.id"
        class="pin-type"
        :data-measure="p.id"
        :data-name="p.short"
      />
    </div>

    <WalkOverlay
      v-if="route && !failed"
      :camera="camera"
      :route="route"
    />

    <button
      v-for="pin in pins"
      :key="pin.p.id"
      class="map-pin"
      :data-place="pin.p.id"
      :data-size="pin.variant"
      :class="[pin.tone, { focused: selected?.id === pin.p.id, forecast: forecast && pin.occupancy !== null }]"
      :style="position(pin.badge)"
      :aria-label="pinLabel(pin.p.name, pin.occupancy, pin.tone)"
      @click="emit('select', pin.p)"
    >
      <span class="pin-badge">
        <template v-if="noiseMode && pin.occupancy !== null">
          <Volume2
            v-if="pin.variant === 'icon'"
            :size="16"
          />

          <span
            v-else
            class="noise-badge"
          >
            {{ forecast ? "≈\u00a0" : "" }}{{ pin.tone === "Moderate" ? "Med" : sounds[pin.tone] }}
          </span>
        </template>

        <template v-else>
          <SpotIcon
            v-if="pin.variant === 'icon' || (pin.variant === 'full' && pin.occupancy !== null)"
            :place="pin.p"
            :size="16"
          />
          <span v-if="pin.variant !== 'icon'">{{ capacity(pin.occupancy, forecast) }}</span>
        </template>
      </span>

      <span
        v-if="pin.label"
        class="pin-name pin-type"
        :style="position(pin.label, pin.badge)"
      >
        {{ pin.p.short }}
      </span>
    </button>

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
        @click="camera.angle = 0"
      >
        <span :style="{ transform: 'rotate(' + camera.angle + 'rad)' }">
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
          @click="camera.angle -= Math.PI / 6"
        >
          <RotateCcw />
        </button>

        <button
          aria-label="Rotate right"
          title="Rotate right"
          @click="camera.angle += Math.PI / 6"
        >
          <RotateCw />
        </button>
      </div>

      <div class="raised">
        <button
          aria-label="Zoom in"
          title="Zoom in"
          @click="zoom(1.25)"
        >
          <Plus />
        </button>

        <button
          aria-label="Zoom out"
          title="Zoom out"
          @click="zoom(0.8)"
        >
          <Minus />
        </button>
      </div>

      <button
        class="raised"
        aria-label="Reset map view"
        title="Reset map view"
        @click="reset"
      >
        <Scan />
      </button>
    </div>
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
