import { places, type Place } from "../data/places";
import { crowd, level } from "../lib/occupancy";
import { noise } from "../lib/insights";
import type { Scene } from "../lib/map/scene";
import { projection, type Camera } from "../lib/map/projection";
import { layoutMarkers, type Anchor, type Marker } from "../lib/map/markerLayout";
import type { MapMeasurements } from "../lib/map/measurements";

export type MapPin = Marker & { occupancy: number | null; tone: ReturnType<typeof level> };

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

export function useMapMarkers(props: { list: Place[]; selected?: Place }) {
  const { day, time, walk, soundMap } = useCampus();
  const noiseMode = computed(() => soundMap.value && !walk.value);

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

  // The camera moves much more often than the clock. Reuse the readings
  // and tones above while projecting the roofs into each new frame.
  function positionPins(camera: Camera, scene: Scene, bounds: MapMeasurements) {
    const { project } = projection(camera);
    const overview = ordered.value.length > 12 && camera.scale < 1.08;

    const anchors: Anchor[] = [];

    // A delayed measurement should only postpone that label, never the map.
    if (!walk.value) {
      for (const p of ordered.value) {
        const name = bounds.names.get(p.id);
        if (!name) continue;

        anchors.push({
          p,
          name,
          secondary: overview && p.id !== props.selected?.id && !landmarks.has(p.id),
          ...project(p.x, p.y, scene.roofs.get(p.id)),
        });
      }
    }

    const { markers, reserved } = layoutMarkers(anchors, camera, bounds.controls);

    const pins = markers.map((marker) => ({
      ...marker,
      occupancy: readings.value.get(marker.p.id) ?? null,
      tone: tones.value.get(marker.p.id)!,
    }));

    return { pins, reserved };
  }

  return { noiseMode, tones, positionPins };
}
