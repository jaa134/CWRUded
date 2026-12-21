import { test } from "node:test";
import assert from "node:assert/strict";
import { fitRoute, routeMarkers, routeViewport } from "../../app/lib/map/fit";
import { projection } from "../../app/lib/map/projection";
import { walkingRoute } from "../../app/lib/walking";

test("the usable route frame accounts for vertical and horizontal zoom controls", () => {
  const toolbar = { left: 12, right: 72, top: 12, bottom: 52 };
  const timeline = { left: 12, right: 308, top: 180, bottom: 250 };

  const horizontal = { left: 200, right: 308, top: 12, bottom: 48 };
  const vertical = { left: 275, right: 308, top: 12, bottom: 112 };

  const across = routeViewport(320, toolbar, horizontal, timeline);
  const beside = routeViewport(320, toolbar, vertical, timeline);

  assert.ok(across.right > horizontal.left && across.top > horizontal.bottom + 14);
  assert.ok(beside.right < vertical.left - 14);
  assert.ok(beside.bottom < timeline.top - 14);
});

test("shallow maps use the gap between buttons when the timeline leaves little room", () => {
  const toolbar = { left: 12, right: 80, top: 6, bottom: 44 };
  const tools = { left: 194, right: 308, top: 12, bottom: 48 };
  const timeline = { left: 12, right: 308, top: 87, bottom: 132 };

  const frame = routeViewport(320, toolbar, tools, timeline);

  assert.ok(frame.left > toolbar.right + 14);
  assert.ok(frame.right < tools.left - 14);
  assert.ok(frame.bottom < timeline.top - 14);
  assert.ok(frame.bottom - frame.top >= 32);
});

test("every bend fits on compact and desktop maps, including when rotated", () => {
  const routes = [
    walkingRoute({ from: "samson", to: "jones", mode: "fastest" })!,
    walkingRoute({ from: "ksl", to: "thwing", mode: "fastest" })!,
    walkingRoute({ from: "nord", to: "olin", mode: "fastest" })!,
  ];

  for (const [width, height] of [
    [208, 270],
    [320, 275],
    [1440, 900],
  ] as const) {
    const viewport = { left: 24, right: width - 70, top: 76, bottom: height - 117 };

    for (const [angle, tilt] of [
      [0, 0],
      [-0.48, 0.89],
      [1.46, 0.89],
    ] as const) {
      const camera = { width, height, angle, tilt, scale: 2, x: -53, y: 44 };

      for (const { points } of routes) {
        const fitted = fitRoute(camera, points, viewport);
        const { project } = projection({ ...camera, ...fitted });

        for (const point of points) {
          const { x, y } = project(point.x, point.y);
          assert.ok(x >= viewport.left - 0.001 && x <= viewport.right + 0.001);
          assert.ok(y >= viewport.top - 0.001 && y <= viewport.bottom + 0.001);
        }
      }
    }
  }
});

test("nearby entrance badges separate symmetrically as the map zooms out", () => {
  const start = { x: 10, y: 20 };
  const end = { x: 13, y: 24 };

  const markers = routeMarkers(start, end);
  const a = markers[0]!;
  const b = markers[1]!;

  assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 31.99);
  assert.equal(a.x + b.x, start.x + end.x);
  assert.equal(a.y + b.y, start.y + end.y);

  const far = { x: 90, y: 150 };
  assert.deepEqual(routeMarkers(start, far), [start, far]);
});
