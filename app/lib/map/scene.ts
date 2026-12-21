import { places } from "../../data/places";
import { isGeometry, type Geometry } from "./geometry";

export const heightScale = 1.32;
const placesByBuilding = new Map(places.filter((p) => p.building).map((p) => [p.building, p]));

function path(points: number[], close = true) {
  const p = new Path2D();
  p.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) p.lineTo(points[i]!, points[i + 1]!);
  if (close) p.closePath();
  return p;
}

function prepare(data: Geometry) {
  const ground: Record<string, Path2D> = {};

  for (const [key, values] of Object.entries(data.layers)) {
    const layer = new Path2D();
    for (const points of values) layer.addPath(path(points, false));
    ground[key] = layer;
  }

  const buildings = data.buildings.map(([id, h, pts]) => {
    const xs = pts.filter((_, i) => !(i % 2));
    const ys = pts.filter((_, i) => i % 2);

    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const y = (Math.min(...ys) + Math.max(...ys)) / 2;

    let area = 0;
    for (let i = 0; i < pts.length; i += 2)
      area += pts[i]! * pts[(i + 3) % pts.length]! - pts[i + 1]! * pts[(i + 2) % pts.length]!;

    const faces = xs.map((u, i) => {
      const v = ys[i]!;
      const dx = xs[(i + 1) % xs.length]! - u;
      const dy = ys[(i + 1) % ys.length]! - v;

      return { u, v, dx, dy };
    });

    return { x, y, h, faces, outline: path(pts), dir: Math.sign(area), spot: placesByBuilding.get(id) };
  });

  const trees = [];

  for (let i = 0; i < data.trees.length; i += 2) {
    const x = data.trees[i]!;
    const y = data.trees[i + 1]!;

    trees.push({ x, y, r: 3.1 + Math.abs((x * 7 + y * 13) % 31) / 8 });
  }

  const roofs = new Map<string, number>();
  for (const { spot, h } of buildings) if (spot) roofs.set(spot.id, h * heightScale);
  return { buildings, trees, ground, roads: data.roads, roofs };
}

export type Scene = ReturnType<typeof prepare>;

// Geometry is camera- and theme-independent. Only cache a completed scene.
let cachedScene: Scene | undefined;

export async function loadScene(signal: AbortSignal): Promise<Scene> {
  if (cachedScene) return cachedScene;

  const response = await fetch("/campus.json", { signal });
  if (!response.ok) throw new Error("Campus drawing request failed (" + response.status + ")");

  const data: unknown = await response.json();
  if (!isGeometry(data)) throw new Error("Invalid campus drawing");

  cachedScene = prepare(data);
  return cachedScene;
}
