import network from "../data/walkways.json";
import { places, type Place } from "../data/places";
import { crowd } from "./occupancy";
import { today, now } from "./time";

export const routeTypes = {
  fastest: "Fastest",
  quiet: "Less crowded",
  cover: "More cover",
  stairs: "Avoid stairs",
};

export type RouteMode = keyof typeof routeTypes;

export interface Walk {
  from: string;
  to: string;
  mode: RouteMode;
  area?: string;
}

export interface Point {
  x: number;
  y: number;
}

interface Segment {
  from: number;
  to: number;
  meters: number;
  path: Point[];
  steps: boolean;
  covered: boolean;
}

const stops: Record<string, number> = network.stops;
const junctions = network.nodes.map(([x, y]) => ({ x: x!, y: y! }));
const paths: Segment[][] = junctions.map(() => []);

const walkingSpeed = 76;

// Each undirected segment stores two junctions, a path type and its original
// length in metres, then the intermediate bends needed to draw it.
for (const row of network.edges) {
  const from = row[0]!;
  const to = row[1]!;
  const path: Point[] = [];

  for (let i = 4; i < row.length; i += 2) path.push({ x: row[i]!, y: row[i + 1]! });

  const edge = { meters: row[3]!, steps: row[2] === 1, covered: row[2] === 2 };
  paths[from]!.push({ from, to, path, ...edge });
  paths[to]!.push({ from: to, to: from, path: [...path].reverse(), ...edge });
}

const nearby = junctions.map((node) => places.filter((p) => Math.hypot(p.x - node.x, p.y - node.y) < 65));

function penalties(day: number, time: number) {
  const demand = new Map(places.map((p) => [p.id, crowd(p, day, time) ?? 0]));

  return nearby.map((spots) => Math.max(0, ...spots.map((p) => (demand.get(p.id)! - 40) / 45)));
}

function shortestPaths(start: number, mode: RouteMode, day: number, time: number) {
  const busy = mode === "quiet" ? penalties(day, time) : undefined;
  const queue = [{ node: start, score: 0 }];

  const cost = new Float64Array(paths.length).fill(Infinity);
  const distance = new Float64Array(paths.length).fill(Infinity);
  const previous: (Segment | undefined)[] = [];

  cost[start] = 0;
  distance[start] = 0;

  // Dijkstra's algorithm. Keep the small frontier ordered by descending cost.
  // Arrival times always use metres, independent of the selected preference.
  while (queue.length) {
    const { node, score } = queue.pop()!;
    if (score > cost[node]!) continue;

    for (const edge of paths[node]!) {
      const { to, meters } = edge;
      if (mode === "stairs" && edge.steps) continue;

      let weight = 1;
      if (mode === "cover" && edge.covered) weight = 0.55;
      if (busy) weight += (busy[node]! + busy[to]!) / 2;

      const next = score + weight * meters;
      if (next >= cost[to]!) continue;

      cost[to] = next;
      previous[to] = edge;
      distance[to] = distance[node]! + meters;

      let at = queue.length;
      while (at && queue[at - 1]!.score < next) at--;
      queue.splice(at, 0, { node: to, score: next });
    }
  }

  return { distance, previous };
}

const fastest = new Map<number, ReturnType<typeof shortestPaths>>();

function fromStop(index: number) {
  let tree = fastest.get(index);

  if (!tree) {
    tree = shortestPaths(index, "fastest", 0, 0);
    fastest.set(index, tree);
  }

  return tree;
}

export function walkingMinutes(from: Place, to: Place) {
  const origin = stops[from.id];
  const destination = stops[to.id];
  if (origin === undefined || destination === undefined) return Infinity;

  // Paths are bidirectional, so a planner with two fixed endpoints only
  // needs two searches for all the possible places in between.
  const reverse = fastest.get(destination);
  const meters = reverse ? reverse.distance[origin]! : fromStop(origin).distance[destination]!;
  return Math.ceil(meters / walkingSpeed);
}

export function walkingRoute({ from, to, mode }: Walk, day = today, time = now) {
  const start = stops[from];
  const end = stops[to];
  if (start === undefined || end === undefined || start === end) return;

  const { distance, previous } = mode === "fastest" ? fromStop(start) : shortestPaths(start, mode, day, time);
  const meters = distance[end]!;
  if (!Number.isFinite(meters)) return;

  const sections: Segment[] = [];
  let node = end;

  while (node !== start) {
    const edge = previous[node]!;
    sections.unshift(edge);
    node = edge.from;
  }

  const points = [junctions[start]!];
  let covered = 0;

  for (const edge of sections) {
    points.push(...edge.path, junctions[edge.to]!);
    if (edge.covered) covered += edge.meters;
  }

  const minutes = Math.ceil(meters / walkingSpeed);

  return {
    points,
    meters: Math.round(meters),
    minutes,
    covered: Math.round(covered),
    steps: sections.some((e) => e.steps),
  };
}

export type Route = NonNullable<ReturnType<typeof walkingRoute>>;

export function samePath(a: Route, b: Route) {
  if (a.points.length !== b.points.length) return false;

  return a.points.every(({ x, y }, i) => {
    const other = b.points[i]!;
    return x === other.x && y === other.y;
  });
}

export function walkingDistance(meters: number) {
  return meters < 1000 ? meters + " m" : (meters / 1000).toFixed(1) + " km";
}
