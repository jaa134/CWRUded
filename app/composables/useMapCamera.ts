import { places, type Place } from "../data/places";
import type { Route } from "../lib/walking";
import { projectedBounds, fitRoute, maxRouteZoom } from "../lib/map/fit";
import type { MapBounds } from "../lib/map/markerLayout";
import type { Camera } from "../lib/map/projection";

export function useMapCamera(
  props: { list: Place[]; selected?: Place; route?: Route },
  onTap: (x: number, y: number) => void,
) {
  const { is3d } = useCampus();

  const camera = reactive<Camera>({ width: 0, height: 0, scale: 1, angle: 0, tilt: 0, x: 0, y: 0 });
  const routeFrame = shallowRef<MapBounds>();
  const mobile = computed(() => camera.width < 620);

  function baseScale() {
    const { width: w, height: h } = camera;
    return mobile.value ? Math.max(0.56, Math.min(w / 590, h / 610)) : Math.max(0.65, Math.min(w / 990, h / 875, 1.5));
  }

  function resetOrientation() {
    camera.angle = is3d.value ? -0.48 : 0;
    camera.tilt = is3d.value ? 0.89 : 0;
  }

  function fitWalk() {
    if (!props.route || !routeFrame.value || !camera.width || !camera.height) return;
    Object.assign(camera, fitRoute(camera, props.route.points, routeFrame.value));
  }

  function fitPlaces() {
    const { left, right, top, bottom } = projectedBounds(camera, props.list);

    camera.scale = Math.max(
      0.32,
      Math.min(1.25, (camera.width - 145) / (right - left), (camera.height - 262) / (bottom - top)),
    );

    camera.x = 0;
    camera.y = 0;
    move((-(left + right) * camera.scale) / 2, (-(top + bottom) * camera.scale) / 2);
  }

  function reset() {
    resetOrientation();
    camera.scale = baseScale() * (is3d.value ? 1 : 0.86);
    camera.x = mobile.value ? -20 : 42;
    camera.y = mobile.value ? 50 : 75;

    // Keep the library cluster below the toolbar in very shallow map panes.
    if (camera.height < 220) camera.y = -10;

    if (props.route) fitWalk();
    else if (props.selected) focus(props.selected);
    else if (props.list.length === 1) focus(props.list[0]!);
    else if (props.list.length > 1 && props.list.length < places.length) fitPlaces();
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

  watch(
    () => props.route,
    (route, old) => {
      if (route && route.points !== old?.points) fitWalk();
      else if (!route) reset();
    },
  );

  watch([() => camera.angle, routeFrame], fitWalk);

  watch(is3d, () => {
    if (props.route) {
      reset();
      return;
    }

    if (props.list.length < places.length && !props.selected) reset();
    else resetOrientation();
  });

  function zoom(by: number) {
    const maximum = props.route ? maxRouteZoom : 5;
    camera.scale = Math.min(maximum, Math.max(props.route ? 0.015 : 0.32, camera.scale * by));
  }

  function move(dx: number, dy: number) {
    const { angle, scale, tilt } = camera;

    // Invert the ground projection. Undo foreshortening before rotating the
    // drag vector back into metres east and south of the campus origin.
    const u = dx / scale;
    const v = dy / (Math.cos(tilt) * scale);

    camera.x = Math.min(720, Math.max(-1150, camera.x - u * Math.cos(angle) - v * Math.sin(angle)));
    camera.y = Math.min(940, Math.max(-940, camera.y + u * Math.sin(angle) - v * Math.cos(angle)));
  }

  const touches = new Map<number, { x: number; y: number }>();
  let tap: { x: number; y: number } | undefined;

  function cancelPointer(e: PointerEvent) {
    touches.delete(e.pointerId);
    tap = undefined;
  }

  function endPointer(e: PointerEvent) {
    touches.delete(e.pointerId);
    if (!tap || e.button !== 0 || Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 5) return;
    tap = undefined;
    onTap(e.offsetX, e.offsetY);
  }

  function movePointer(e: PointerEvent) {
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

  function startPointer(e: PointerEvent) {
    tap = touches.size === 0 && e.button === 0 ? { x: e.clientX, y: e.clientY } : undefined;
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);

    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  const shortcuts: Record<string, () => void> = {
    ArrowUp: () => move(0, 50),
    ArrowDown: () => move(0, -50),
    ArrowLeft: () => move(50, 0),
    ArrowRight: () => move(-50, 0),
    "+": () => zoom(1.25),
    "-": () => zoom(0.8),
    Home: reset,
  };

  function keys(e: KeyboardEvent) {
    const action = shortcuts[e.key];
    if (!action || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    action();
  }

  return { camera, routeFrame, zoom, reset, keys, startPointer, movePointer, endPointer, cancelPointer };
}
