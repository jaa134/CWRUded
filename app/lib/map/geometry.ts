export interface Geometry {
  layers: Record<string, number[][]>;
  buildings: [number, number, number[]][];
  roads: [string, number, number, number, number][];
  trees: number[];
}

function coordinates(points: unknown, minimum: number): points is number[] {
  return Array.isArray(points) && points.length >= minimum && points.length % 2 === 0 && points.every(Number.isFinite);
}

function isBuilding(entry: unknown): entry is Geometry["buildings"][number] {
  if (!Array.isArray(entry)) return false;

  const [id, height, footprint] = entry;
  return Number.isInteger(id) && Number.isFinite(height) && height > 0 && coordinates(footprint, 6);
}

function isRoad(entry: unknown): entry is Geometry["roads"][number] {
  if (!Array.isArray(entry) || entry.length !== 5) return false;

  const [name, ...measurements] = entry;
  return typeof name === "string" && measurements.every(Number.isFinite);
}

// The static file is fetched separately from the app. Reject incomplete data
// before constructing canvas paths or retaining it for subsequent map visits.
export function isGeometry(value: unknown): value is Geometry {
  if (!value || typeof value !== "object") return false;

  const { layers, buildings, roads, trees } = value as Partial<Geometry>;

  if (!layers || typeof layers !== "object" || Array.isArray(layers)) return false;
  if (!Array.isArray(buildings) || !buildings.length || !buildings.every(isBuilding)) return false;
  if (!Array.isArray(roads) || !roads.every(isRoad)) return false;
  if (!coordinates(trees, 0)) return false;

  return Object.values(layers).every(
    (paths) => Array.isArray(paths) && paths.every((points) => coordinates(points, 4)),
  );
}
