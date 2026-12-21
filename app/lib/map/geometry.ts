export interface Geometry {
  layers: Record<string, number[][]>;
  buildings: [number, number, number[]][];
  roads: [string, number, number, number, number][];
  trees: number[];
}

function coordinates(points: unknown, minimum: number): points is number[] {
  return Array.isArray(points) && points.length >= minimum && points.length % 2 === 0 && points.every(Number.isFinite);
}

// The static file is fetched separately from the app. Reject incomplete data
// before constructing canvas paths or retaining it for subsequent map visits.
export function isGeometry(value: unknown): value is Geometry {
  if (!value || typeof value !== "object") return false;
  const { layers, buildings, roads, trees } = value as Partial<Geometry>;
  return (
    !!layers &&
    typeof layers === "object" &&
    !Array.isArray(layers) &&
    Object.values(layers).every((paths) => Array.isArray(paths) && paths.every((points) => coordinates(points, 4))) &&
    Array.isArray(buildings) &&
    buildings.length > 0 &&
    buildings.every(
      (building) =>
        Array.isArray(building) &&
        Number.isInteger(building[0]) &&
        Number.isFinite(building[1]) &&
        building[1] > 0 &&
        coordinates(building[2], 6),
    ) &&
    Array.isArray(roads) &&
    roads.every(
      (road) =>
        Array.isArray(road) && road.length === 5 && typeof road[0] === "string" && road.slice(1).every(Number.isFinite),
    ) &&
    coordinates(trees, 0)
  );
}
