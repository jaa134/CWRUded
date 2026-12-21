import type { Place } from "../../data/places";
import { level } from "../occupancy";
import { overlaps, type MapBounds } from "./markerLayout";
import { projection, type Camera } from "./projection";
import { palettes } from "./palette";
import { heightScale, type Scene } from "./scene";

interface DrawOptions {
  scene: Scene;
  camera: Camera;
  readings: ReadonlyMap<string, number | null>;
  selected?: Place;
  dark: boolean;
  reserved: readonly MapBounds[];
}

function canvasContext(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas rendering unavailable");
  return context;
}

export function draw(canvas: HTMLCanvasElement, { scene, camera, readings, selected, dark, reserved }: DrawOptions) {
  const { width, height, scale, tilt } = camera;
  const palette = dark ? palettes.night : palettes.day;

  const ctx = canvasContext(canvas);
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

  // Most trees are outside the viewport. Only allocate a record for visible ones.
  const trees = [];

  for (const tree of scene.trees) {
    const { x, y } = project(tree.x, tree.y);
    if (x > -15 && x < width + 15 && y > -15 && y < height + 30) trees.push({ x, y, r: tree.r * scale });
  }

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
    const tinted = spot && readings.has(spot.id);
    const colors = tinted ? palette.spots[level(readings.get(spot.id) ?? null)] : palette.building;

    const lift = z * h * heightScale;

    if (tilt) {
      screen();

      for (const { u, v, dx, dy } of faces) {
        const sx = a * dx + c * dy;
        const sy = b * dx + d * dy;

        if (sx * dir > 0) continue;

        const start = project(u, v);

        const x = start.x;
        const y = start.y;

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
      return item.spot && readings.has(item.spot.id) ? item.spot : undefined;
    }

    screen();
    return undefined;
  };
}
