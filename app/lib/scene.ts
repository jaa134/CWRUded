import { places, level, crowd } from "../data/campus";
import type { Place } from "../data/campus";

import { overlaps, type MapBounds } from "./mapLayout";

const heightScale = 1.32;
export interface Camera {
  width: number;
  height: number;
  scale: number;
  angle: number;
  tilt: number;
  x: number;
  y: number;
}
interface Geometry {
  layers: Record<string, number[][]>;
  buildings: [number, number, number[]][];
  roads: [string, number, number, number, number][];
  trees: number[];
}
function path(points: number[], close = true) {
  const p = new Path2D();
  p.moveTo(points[0]!, points[1]!);
  for (let i = 2; i < points.length; i += 2) p.lineTo(points[i]!, points[i + 1]!);
  if (close) p.closePath();
  return p;
}
const light = {
  Quiet: ["#85d6b2", "#449a83", "#65b79c"],
  Moderate: ["#ffd78c", "#df9f54", "#f0b963"],
  Busy: ["#ffada4", "#d46863", "#eb867c"],
  Closed: ["#d4d9e1", "#9eaab5", "#b8c2cb"],
};
const night = {
  Quiet: ["#35b998", "#196a62", "#268b77"],
  Moderate: ["#ecb157", "#9a613c", "#bc8346"],
  Busy: ["#eb786e", "#984750", "#c15954"],
  Closed: ["#8595ad", "#4b5c75", "#677692"],
};
// Ground and building colors stay separate so the streets remain legible in both projections.
const palettes = {
  day: {
    land: "#eeeee9",
    park: "#c5e6bc",
    grass: "#d0ebc6",
    field: "#acdba9",
    chalk: "#f3f9ed",
    water: "#98d2f2",
    shore: "#91c9eb",
    parking: "#e2e3e1",
    rail: "#d3d4d2",
    paving: "#faf9f3",
    path: "#fffefa",
    drive: "#fcfcfb",
    curb: "#dcded9",
    street: "#fff",
    main: "#fff",
    building: ["#fdfcfa", "#abb3bd", "#cdd1d4"],
    floor: "#ffffff46",
    flat: "#d8dce0",
    edge: "#bdc4cb",
    outline: "#c5cbd2",
    highlight: "#335bf8",
    spots: light,
    leaves: ["#92c593", "#acd49c", "#86be92", "#9ece93"],
    sun: "#d5efa051",
    shade: "#42674122",
    shadow: "#46526825",
    halo: "#ffffffde",
    roadName: "#728092",
    areaName: "#627781",
  },
  night: {
    land: "#202d42",
    park: "#163738",
    grass: "#21413f",
    field: "#205046",
    chalk: "#407063",
    water: "#164e79",
    shore: "#25669a",
    parking: "#253449",
    rail: "#1a263e",
    paving: "#304355",
    path: "#384b5c",
    drive: "#34445a",
    curb: "#1a2738",
    street: "#435470",
    main: "#516381",
    building: ["#445773", "#233249", "#31425d"],
    floor: "#90b1da40",
    flat: "#374a67",
    edge: "#5a708c",
    outline: "#506484",
    highlight: "#c1d4ff",
    spots: night,
    leaves: ["#23524a", "#326458", "#24564f", "#2c5e50"],
    sun: "#72babf24",
    shade: "#0617245c",
    shadow: "#080f217a",
    halo: "#111d31e0",
    roadName: "#b6c8df",
    areaName: "#a5b9cb",
  },
};
export function prepare(data: Geometry) {
  const ground: Record<string, Path2D> = {};
  for (const [key, values] of Object.entries(data.layers)) {
    const layer = new Path2D();
    for (const points of values) layer.addPath(path(points, false));
    ground[key] = layer;
  }
  const buildings = data.buildings
    .filter((b) => b[2].length >= 6)
    .map(([id, h, pts]) => {
      const xs = pts.filter((_, i) => !(i % 2)),
        ys = pts.filter((_, i) => i % 2);
      const x = (Math.min(...xs) + Math.max(...xs)) / 2,
        y = (Math.min(...ys) + Math.max(...ys)) / 2;
      let area = 0;
      for (let i = 0; i < pts.length; i += 2)
        area += pts[i]! * pts[(i + 3) % pts.length]! - pts[i + 1]! * pts[(i + 2) % pts.length]!;
      const faces = xs.map((u, i) => {
        const v = ys[i]!,
          dx = xs[(i + 1) % xs.length]! - u,
          dy = ys[(i + 1) % ys.length]! - v;
        return { u, v, dx, dy };
      });
      return { x, y, h, faces, outline: path(pts), dir: Math.sign(area), spot: places.find((p) => p.building === id) };
    });
  const trees = [];
  for (let i = 0; i < data.trees.length; i += 2) {
    const x = data.trees[i]!,
      y = data.trees[i + 1]!;
    trees.push({ x, y, r: 3.1 + Math.abs((x * 7 + y * 13) % 31) / 8 });
  }
  const roofs = new Map<string, number>();
  for (const { spot, h } of buildings) if (spot) roofs.set(spot.id, h * heightScale);
  return { buildings, trees, ground, roads: data.roads, roofs };
}
export type Scene = ReturnType<typeof prepare>;
export function projection(camera: Camera) {
  const { width, height, scale, angle, tilt, x, y } = camera;
  const a = Math.cos(angle) * scale,
    c = -Math.sin(angle) * scale;
  const b = -c * Math.cos(tilt),
    d = a * Math.cos(tilt),
    z = Math.sin(tilt) * scale;
  const e = width * 0.5 - a * x - c * y,
    f = height * 0.49 - b * x - d * y;
  const project = (u: number, v: number, h = 0) => ({ x: u * a + v * c + e, y: u * b + v * d + f - h * z });
  return { a, b, c, d, e, f, z, project };
}
export function draw(
  canvas: HTMLCanvasElement,
  scene: Scene,
  camera: Camera,
  visible: Place[],
  day: number,
  time: number,
  selected?: Place,
  dark = false,
  reserved: readonly MapBounds[] = [],
) {
  const { width, height, scale, tilt } = camera;
  const palette = dark ? palettes.night : palettes.day;
  const ctx = canvas.getContext("2d")!;
  const density = Math.min(window.devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * density) || canvas.height !== Math.round(height * density)) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const { a, b, c, d, e, f, z, project } = projection(camera);
  const world = (x = 0, y = 0) =>
    ctx.setTransform(a * density, b * density, c * density, d * density, (e + x) * density, (f + y) * density);
  const screen = () => ctx.setTransform(density, 0, 0, density, 0, 0);
  screen();
  ctx.fillStyle = palette.land;
  ctx.fillRect(0, 0, width, height);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  world();
  function paint(key: string, fill: string, line?: string, w = 1) {
    const shape = scene.ground[key];
    if (!shape) return;
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(shape);
    }
    if (line) {
      ctx.strokeStyle = line;
      ctx.lineWidth = w;
      ctx.stroke(shape);
    }
  }
  paint("green", palette.park);
  paint("lawn", palette.grass);
  paint("field", palette.field, palette.chalk, 2);
  paint("water", palette.water, palette.shore, 2);
  paint("stream", "", palette.water, 9);
  paint("parking", palette.parking);
  paint("rail", "", palette.rail, 5);
  ctx.setLineDash([4, 5]);
  paint("rail", "", palette.street, 2);
  ctx.setLineDash([]);
  paint("square", palette.paving);
  paint("walk", "", palette.path, 3.5);
  paint("drive", "", palette.drive, 5);
  paint("street", "", palette.curb, 14);
  paint("main", "", palette.curb, 19);
  paint("street", "", palette.street, 11);
  paint("main", "", palette.main, 16);
  const buildings = scene.buildings
    .map((item) => ({ ...project(item.x, item.y), item }))
    .filter((o) => o.x > -200 * scale && o.x < width + 200 * scale && o.y > -200 * scale && o.y < height + 200 * scale)
    .sort((l, r) => l.y - r.y);
  const trees = scene.trees
    .map((item) => ({ ...project(item.x, item.y), r: item.r * scale }))
    .filter((o) => o.x > -15 && o.x < width + 15 && o.y > -15 && o.y < height + 30);
  ctx.fillStyle = palette.shadow;
  for (const { item } of buildings) {
    const shadow = tilt ? item.h * scale * 0.52 : 2;
    world(shadow, shadow * 0.58);
    ctx.fill(item.outline);
  }
  screen();
  ctx.fillStyle = palette.shade;
  ctx.beginPath();
  for (const t of trees) {
    ctx.moveTo(t.x + t.r * 1.7, t.y);
    ctx.ellipse(t.x + t.r * 0.55, t.y, t.r * 1.1, t.r * 0.65, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  // Extrude each footprint vertically. Winding determines which wall normals face the viewer.
  for (const { item } of buildings) {
    const { spot, h, outline, dir, faces } = item;
    const tinted = spot && (spot === selected || visible.includes(spot));
    const colors = tinted ? palette.spots[level(crowd(spot, day, time))] : palette.building;
    const lift = z * h * heightScale;
    if (tilt) {
      screen();
      for (const { u, v, dx, dy } of faces) {
        const sx = a * dx + c * dy,
          sy = b * dx + d * dy;
        if (sx * dir > 0) continue;
        const start = project(u, v);
        const x = start.x,
          y = start.y;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + sx, y + sy);
        ctx.lineTo(x + sx, y + sy - lift);
        ctx.lineTo(x, y - lift);
        ctx.closePath();
        ctx.fillStyle = colors[sy * dir > 0 ? 1 : 2]!;
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 0.8;
        ctx.fill();
        ctx.stroke();
        if (lift > 12 && Math.abs(sx) > 7) {
          ctx.beginPath();
          const floors = Math.max(2, Math.floor(h / 4));
          for (let floor = 1; floor < floors; floor++) {
            const offset = (lift * floor) / floors;
            ctx.moveTo(x, y - offset);
            ctx.lineTo(x + sx, y + sy - offset);
          }
          ctx.strokeStyle = palette.floor;
          ctx.lineWidth = Math.min(1.45, scale);
          ctx.stroke();
          if (dark && !tinted && Math.abs(sx) > 15) {
            // Small groups of lit windows, stable while moving the camera.
            ctx.strokeStyle = "#ffdb98a8";
            ctx.lineWidth = Math.min(2.4, scale * 1.35);
            const count = Math.max(2, Math.round(Math.hypot(dx, dy) / 6));
            ctx.beginPath();
            for (let j = 1; j < floors; j++) {
              for (let k = 0; k < count; k++) {
                if (Math.abs(u * 19 + v * 17 + j * 13 + k * 7) % 17 > 3) continue;
                const t = (k + 0.25) / count;
                const base = y - (lift * j) / floors;
                ctx.moveTo(x + t * sx, base + t * sy);
                ctx.lineTo(x + (t + 0.4 / count) * sx, base + (t + 0.4 / count) * sy);
              }
            }
            ctx.stroke();
          }
        }
      }
    }
    world(0, -lift);
    ctx.fillStyle = tinted ? colors[0]! : tilt ? palette.building[0]! : palette.flat;
    ctx.fill(outline);
    ctx.lineWidth = (tinted ? 1.7 : 0.85) / scale;
    ctx.strokeStyle = tinted ? colors[1]! : tilt ? palette.edge : palette.outline;
    ctx.stroke(outline);
    if (spot && spot === selected) {
      ctx.strokeStyle = palette.highlight;
      ctx.lineWidth = 3 / scale;
      ctx.stroke(outline);
    }
  }
  screen();
  const leaf = palette.leaves;
  for (const { x, y, r } of trees) {
    const cy = y - (tilt ? r * 0.85 : 0);
    ctx.beginPath();
    ctx.arc(x, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = leaf[Math.floor(r * 13) % 4]!;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - r * 0.2, cy - r * 0.22, r * 0.72, 0, Math.PI * 2);
    ctx.fillStyle = palette.sun;
    ctx.fill();
  }
  const used: { x: number; y: number; name: string }[] = [];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  const occupied = [...reserved];
  function caption(name: string, x: number, y: number, angle: number, color: string, size: number) {
    ctx.font = "600 " + size + 'px "DM Sans Variable", sans-serif';
    const half = ctx.measureText(name).width / 2;
    const dx = Math.abs(Math.cos(angle)) * half + Math.abs(Math.sin(angle)) * size * 0.6 + 2;
    const dy = Math.abs(Math.sin(angle)) * half + Math.abs(Math.cos(angle)) * size * 0.6 + 2;
    const box = { left: x - dx, right: x + dx, top: y - dy, bottom: y + dy };
    if (
      box.left < 0 ||
      box.right > width ||
      box.top < 0 ||
      box.bottom > height ||
      occupied.some((other) => overlaps(box, other, 5))
    )
      return false;
    occupied.push(box);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.strokeStyle = palette.halo;
    ctx.lineWidth = 3;
    ctx.strokeText(name, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(name, 0, 0);
    ctx.restore();
    return true;
  }
  for (const [name, u, v, direction, len] of scene.roads) {
    if (len * scale < 100) continue;
    const { x, y } = project(u, v);
    if (
      x < 10 ||
      x > width - 10 ||
      y < 10 ||
      y > height - 10 ||
      used.some((p) => Math.hypot(x - p.x, y - p.y) < (name === p.name ? 300 : 102))
    )
      continue;
    const theta = (direction * Math.PI) / 180 + camera.angle;
    const angle = Math.atan(Math.tan(theta) * Math.cos(tilt));
    if (caption(name, x, y, angle, palette.roadName, Math.min(13, 10 + scale))) used.push({ x, y, name });
  }
  for (const [name, u, v] of [
    ["WADE OVAL", -325, -435],
    ["UNIVERSITY CIRCLE", -475, 170],
    ["CASE QUAD", -54, 378],
    ["LITTLE ITALY", 640, -40],
    ["NORTH CAMPUS", 84, -603],
    ["UNIVERSITY HOSPITALS", 205, 134],
    ["SOUTH CAMPUS", 445, 805],
  ] as const) {
    const { x, y } = project(u, v);
    if (scale > 0.53) caption(name, x, y, 0, palette.areaName, 11);
  }

  // Hit-test roofs in reverse paint order, including buildings whose labels
  // were omitted from the overview. A foreground roof obscures roofs behind it.
  return (x: number, y: number) => {
    for (let i = buildings.length - 1; i >= 0; i--) {
      const { item } = buildings[i]!;
      world(0, -z * item.h * heightScale);
      if (!ctx.isPointInPath(item.outline, x * density, y * density)) continue;
      screen();
      return item.spot && (item.spot === selected || visible.includes(item.spot)) ? item.spot : undefined;
    }
    screen();
    return undefined;
  };
}
