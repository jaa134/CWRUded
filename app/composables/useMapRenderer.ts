import type { Place } from "../data/places";
import type { Route } from "../lib/walking";
import { loadScene, type Scene } from "../lib/map/scene";
import { draw } from "../lib/map/renderer";
import { observeMap, type MapMeasurements } from "../lib/map/measurements";
import type { MapPin } from "./useMapMarkers";

export function useMapRenderer(
  props: { list: Place[]; selected?: Place; route?: Route },
  frame: Readonly<Ref<HTMLElement | null>>,
  canvas: Readonly<Ref<HTMLCanvasElement | null>>,
  onSelect: (place: Place) => void,
) {
  const { walk } = useCampus();
  const dark = useState<boolean>("dark");
  const { noiseMode, tones, positionPins } = useMapMarkers(props);
  const pins = shallowRef<MapPin[]>([]);
  const failed = ref(false);

  let scene: Scene | undefined;
  let bounds: MapMeasurements | undefined;
  let observer: ResizeObserver | undefined;
  let atPoint: ReturnType<typeof draw> | undefined;

  const controls = useMapCamera(props, (x, y) => {
    if (walk.value) return;
    const spot = atPoint?.(x, y);
    if (spot) onSelect(spot);
  });

  const { camera, routeFrame, reset } = controls;
  let animation = 0;

  function render() {
    if (animation) return;
    animation = requestAnimationFrame(paint);
  }

  function paint() {
    animation = 0;
    if (!canvas.value || !bounds || !scene || failed.value) return;

    try {
      const layout = positionPins(camera, scene, bounds);

      atPoint = draw(canvas.value, {
        scene,
        camera,
        tones: tones.value,
        selected: props.selected,
        dark: dark.value,
        reserved: layout.reserved,
      });

      pins.value = layout.pins;
    } catch (error) {
      showError(error);
    }
  }

  function resize(next: MapMeasurements) {
    bounds = next;
    if (walk.value) routeFrame.value = next.routeFrame;

    if (camera.width !== next.width || camera.height !== next.height) {
      camera.width = next.width;
      camera.height = next.height;
      reset();
    }

    // ResizeObserver fires after animation callbacks. Paint now to keep
    // labels, controls and the drawing aligned on the first resized frame.
    cancelAnimationFrame(animation);
    paint();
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

  onMounted(() => {
    observer = observeMap(frame.value!, resize);
    void loadMap();
  });

  watch([camera, dark, tones], render);

  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(animation);
    request?.abort();
    request = undefined;
  });

  return { ...controls, noiseMode, pins, failed, loadMap };
}
