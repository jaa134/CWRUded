<script setup lang="ts">
  import {
    Box,
    Map as MapIcon,
    Plus,
    Minus,
    Scan,
    RotateCcw,
    RotateCw,
    Play,
    Pause,
    ArrowUp,
    RefreshCcw,
  } from "@lucide/vue";
  import { places, type Place, clock, crowd, level, capacity, now, today } from "../data/campus";
  import { prepare, draw, projection, type Scene, type Camera } from "../lib/scene";
  import { layoutMarkers, type MapBounds, type Size, type Marker } from "../lib/mapLayout";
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
  const props = defineProps<{ list: Place[]; selected?: Place }>();
  const emit = defineEmits<{ select: [p: Place] }>();
  const day = defineModel<number>("day", { required: true });
  const time = defineModel<number>("time", { required: true });
  const ticks = computed(() => [6, 9, day.value === today ? now : 12, 15, 18, 21, 23.5]);
  const isNow = (hour: number) => day.value === today && hour === now;
  const is3d = defineModel<boolean>("three", { required: true });
  const canvas = ref<HTMLCanvasElement>();
  const frame = ref<HTMLElement>();
  const camera = reactive<Camera>({ width: 0, height: 0, scale: 1, angle: 0, tilt: 0, x: 0, y: 0 });
  let scene: Scene | undefined;
  let atPoint: ReturnType<typeof draw> | undefined;
  let observer: ResizeObserver;
  let controls: MapBounds[] = [];
  const metrics = new Map<string, Size>();
  const pins = shallowRef<(Marker & { n: number | null })[]>([]);
  const failed = ref(false);
  const playing = ref(false);
  const dark = useState<boolean>("dark");
  const { panel, forecast } = useCampus();
  watch(panel, stop);
  watch(() => props.selected, stop);
  let timer: ReturnType<typeof setInterval> | undefined;
  const mobile = computed(() => camera.width < 620);
  function stop() {
    clearInterval(timer);
    playing.value = false;
  }
  function play() {
    if (playing.value) {
      stop();
      return;
    }
    if (time.value >= 23.5) time.value = 6;
    playing.value = true;
    timer = setInterval(() => {
      time.value += 0.5;
      if (time.value >= 23.5) stop();
    }, 700);
  }
  function resetTime() {
    stop();
    time.value = now;
    day.value = today;
  }
  let animation = 0;
  function render() {
    cancelAnimationFrame(animation);
    animation = requestAnimationFrame(paint);
  }
  function paint() {
    if (!canvas.value || !metrics.size) return;
    const { project } = projection(camera);
    // Keep priority independent of the list sort and changing crowd levels.
    const ordered = places.filter((p) => p.id !== props.selected?.id && props.list.some((q) => q.id === p.id));
    if (props.selected) ordered.unshift(props.selected);
    const anchors = ordered.map((p) => ({
      p,
      name: metrics.get(p.id)!,
      secondary: ordered.length > 12 && camera.scale < 1.08 && p.id !== props.selected?.id && !landmarks.has(p.id),
      ...project(p.x, p.y, scene?.roofs.get(p.id)),
    }));
    const { markers, reserved } = layoutMarkers(anchors, camera, controls);
    pins.value = markers.map((marker) => ({ ...marker, n: crowd(marker.p, day.value, time.value) }));
    if (scene)
      atPoint = draw(
        canvas.value,
        scene,
        camera,
        props.list,
        day.value,
        time.value,
        props.selected,
        dark.value,
        reserved,
      );
  }
  function baseScale() {
    const { width: w, height: h } = camera;
    return mobile.value ? Math.max(0.56, Math.min(w / 590, h / 610)) : Math.max(0.65, Math.min(w / 990, h / 875, 1.5));
  }
  function reset() {
    camera.angle = is3d.value ? -0.48 : 0;
    camera.tilt = is3d.value ? 0.89 : 0;
    camera.scale = baseScale() * (is3d.value ? 1 : 0.86);
    camera.x = mobile.value ? -20 : 42;
    camera.y = mobile.value ? 50 : 75;
    if (props.selected) focus(props.selected);
    else if (props.list.length === 1) focus(props.list[0]!);
    else if (props.list.length > 1 && props.list.length < places.length) {
      const { project } = projection({ ...camera, x: 0, y: 0, scale: 1, width: 0, height: 0 });
      const points = props.list.map((p) => project(p.x, p.y));
      const xs = points.map((p) => p.x),
        ys = points.map((p) => p.y);
      const l = Math.min(...xs),
        r = Math.max(...xs),
        t = Math.min(...ys),
        bottom = Math.max(...ys);
      camera.scale = Math.max(
        0.32,
        Math.min(1.25, (camera.width - 145) / (r - l), (camera.height - 262) / (bottom - t)),
      );
      camera.x = 0;
      camera.y = 0;
      move((-(l + r) * camera.scale) / 2, (-(t + bottom) * camera.scale) / 2);
    }
  }
  function focus(p: Place) {
    camera.x = p.x;
    camera.y = p.y;
    camera.scale = Math.max(baseScale() * 1.55, 1.18);
  }
  watch(
    () => props.selected,
    (p) => {
      if (p) focus(p);
      else reset();
    },
  );
  watch(
    () =>
      props.list
        .map((p) => p.id)
        .sort()
        .join(","),
    () => {
      if (!props.selected) reset();
    },
  );
  watch(is3d, () => {
    camera.tilt = is3d.value ? 0.89 : 0;
    camera.angle = is3d.value ? -0.48 : 0;
    if (props.list.length < places.length && !props.selected) reset();
  });
  function zoom(by: number) {
    camera.scale = Math.min(4, Math.max(0.32, camera.scale * by));
  }
  function move(dx: number, dy: number) {
    const { angle, scale, tilt } = camera;
    const u = dx / scale,
      v = dy / (Math.cos(tilt) * scale);
    camera.x = Math.min(720, Math.max(-1150, camera.x - u * Math.cos(angle) - v * Math.sin(angle)));
    camera.y = Math.min(940, Math.max(-940, camera.y + u * Math.sin(angle) - v * Math.cos(angle)));
  }
  const touches = new Map<number, { x: number; y: number }>();
  let tap: { x: number; y: number } | undefined;
  function release(e: PointerEvent) {
    if (!tap || e.button !== 0 || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 5) return;
    tap = undefined;
    const spot = atPoint?.(e.offsetX, e.offsetY);
    if (spot) emit("select", spot);
  }
  function pointer(e: PointerEvent) {
    const old = touches.get(e.pointerId);
    if (!old) return;
    if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 5) tap = undefined;
    const other = [...touches.entries()].find(([key]) => key !== e.pointerId)?.[1];
    if (other) {
      const initial = Math.hypot(other.x - old.x, other.y - old.y);
      if (initial > 5) zoom(Math.hypot(e.clientX - other.x, e.clientY - other.y) / initial);
    } else if (e.buttons === 2 && is3d.value) camera.angle += (e.clientX - old.x) * 0.008;
    else move(e.clientX - old.x, e.clientY - old.y);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function down(e: PointerEvent) {
    tap = touches.size === 0 && e.button === 0 ? { x: e.clientX, y: e.clientY } : undefined;
    canvas.value!.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function keys(e: KeyboardEvent) {
    const action: Record<string, () => void> = {
      ArrowUp: () => move(0, 50),
      ArrowDown: () => move(0, -50),
      ArrowLeft: () => move(50, 0),
      ArrowRight: () => move(-50, 0),
      "+": () => zoom(1.25),
      "-": () => zoom(0.8),
      Home: reset,
    };
    if (action[e.key]) {
      e.preventDefault();
      action[e.key]!();
    }
  }
  function position(rect: MapBounds, origin?: MapBounds) {
    return {
      left: rect.left - (origin?.left ?? 0) + "px",
      top: rect.top - (origin?.top ?? 0) + "px",
      width: rect.right - rect.left + "px",
      height: rect.bottom - rect.top + "px",
    };
  }
  onMounted(async () => {
    const container = frame.value!;
    const overlays = Array.from(container.querySelectorAll(".map-toolbar,.legend,.map-tools,.time-bar,.source"));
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
      const width = Math.round(rect.width),
        height = Math.round(rect.height);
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
    try {
      const res = await fetch("/campus.json");
      if (!res.ok) throw new Error();
      scene = prepare(await res.json());
      render();
    } catch {
      failed.value = true;
    }
  });
  watch([camera, dark, day, time, () => props.list, () => props.selected], render, { deep: true });
  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(animation);
    stop();
  });
</script>

<template>
  <section
    ref="frame"
    class="campus-map"
    aria-label="Interactive campus map"
  >
    <canvas
      ref="canvas"
      tabindex="0"
      aria-label="Campus map. Use arrow keys to pan, plus and minus to zoom, Home to reset."
      @keydown="keys"
      @contextmenu.prevent
      @pointerdown="down"
      @pointermove="pointer"
      @pointerup="release"
      @lostpointercapture="touches.delete($event.pointerId)"
      @wheel.prevent="zoom(Math.exp(-$event.deltaY * 0.0018))"
    />
    <p
      v-if="failed"
      class="map-error"
    >
      Campus drawing unavailable. Select a place from the list.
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
    <button
      v-for="pin in pins"
      :key="pin.p.id"
      class="map-pin"
      :data-place="pin.p.id"
      :data-size="pin.variant"
      :class="[level(pin.n), { focused: selected?.id === pin.p.id, forecast: forecast && pin.n !== null }]"
      :style="position(pin.badge)"
      :aria-label="
        pin.p.name +
        ' · ' +
        (pin.n === null ? 'Closed' : (forecast ? 'Forecast · ' : '') + level(pin.n) + ' ' + capacity(pin.n))
      "
      @click="emit('select', pin.p)"
    >
      <span class="pin-badge">
        <SpotIcon
          v-if="pin.variant === 'icon' || (pin.variant === 'full' && pin.n !== null)"
          :place="pin.p"
          :size="16"
        />
        <span v-if="pin.variant !== 'icon'">{{ capacity(pin.n, forecast) }}</span>
      </span>
      <span
        v-if="pin.label"
        class="pin-name pin-type"
        :style="position(pin.label, pin.badge)"
        >{{ pin.p.short }}</span
      >
    </button>
    <div class="map-toolbar raised">
      <button
        :aria-pressed="!is3d"
        @click="is3d = false"
      >
        <MapIcon />2D
      </button>
      <button
        :aria-pressed="is3d"
        @click="is3d = true"
      >
        <Box />3D
      </button>
    </div>
    <div class="legend raised">
      <span
        v-for="label in ['Quiet', 'Moderate', 'Busy']"
        :key="label"
        :class="label"
        ><i class="dot" />{{ label }}</span
      >
    </div>
    <div class="map-tools">
      <button
        class="north raised"
        aria-label="Point north"
        title="Point north"
        @click="camera.angle = 0"
      >
        <span :style="{ transform: 'rotate(' + camera.angle + 'rad)' }"><b>N</b><ArrowUp /></span>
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
    <div class="time-bar raised">
      <button
        class="play"
        :aria-label="playing ? 'Pause timeline' : 'Play timeline'"
        :title="playing ? 'Pause timeline' : 'Play timeline'"
        @click="play"
      >
        <Pause
          v-if="playing"
          fill="currentColor"
        /><Play
          v-else
          fill="currentColor"
        />
      </button>
      <div class="time-value">
        <strong>{{ clock(time) }}</strong><button
          v-if="time !== now || day !== today"
          class="reset-time"
          aria-label="Reset"
          title="Reset to demo time"
          @click="resetTime"
        >
          <RefreshCcw :size="11" />{{ forecast ? "Forecast" : "Reset" }}</button
        ><small v-else>Demo time</small>
      </div>
      <div class="timeline">
        <input
          v-model.number="time"
          type="range"
          aria-label="Campus time"
          :aria-valuetext="clock(time) + (forecast ? ' forecast' : isNow(time) ? ' now' : '')"
          min="6"
          max="23.5"
          step=".5"
          :style="{ '--progress': ((time - 6) / 17.5) * 100 + '%' }"
          @input="stop"
        />
        <div>
          <button
            v-for="n in ticks"
            :key="n"
            :class="{ 'now-tick': isNow(n) }"
            :style="{ left: ((n - 6) / 17.5) * 100 + '%' }"
            :title="isNow(n) ? 'Now · ' + clock(n) : undefined"
            @click="
              stop();
              time = n;
            "
          >
            {{ isNow(n) ? "Now" : clock(n, true) }}
          </button>
        </div>
      </div>
    </div>
    <a
      class="source"
      href="https://www.openstreetmap.org/copyright"
      target="_blank"
      rel="noopener"
      >© OpenStreetMap contributors</a
    >
  </section>
</template>
