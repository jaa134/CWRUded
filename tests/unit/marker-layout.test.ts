import { test } from "node:test";
import assert from "node:assert/strict";
import { place, places } from "../../app/data/places";
import { layoutMarkers, overlaps, type Anchor } from "../../app/lib/map/markerLayout";
import { projection } from "../../app/lib/map/projection";

const phone = { width: 390, height: 580 };

function point(id: string, x: number, y: number): Anchor {
  return { p: place(id), x, y, name: { width: 114, height: 15 } };
}

test("a name moves above its own marker to clear a later location", () => {
  const { markers } = layoutMarkers([point("ksl", 200, 160), point("tink", 200, 204)], phone, []);
  assert.equal(markers.length, 2);
  const library = markers[0]!;
  assert.ok(library.label && library.label.bottom < library.badge.top);
  assert.ok(markers[1]!.label);
  assert.ok(!overlaps(library.label, markers[1]!.badge));
});

test("a long name can align with its badge edge to clear a neighboring marker", () => {
  const points = [point("ksl", 135, 250), point("tink", 150, 200), point("thwing", 190, 250)];
  const { markers } = layoutMarkers(points, phone, []);
  const { badge, label } = markers[0]!;
  assert.ok(label && label.top > badge.bottom);
  assert.equal(label.right, badge.right);
  assert.ok(!overlaps(label, markers[2]!.badge, 8));
});

test("a label leaves the center of an unmarked roof available for taps", () => {
  const library = point("ksl", 102, 160);
  const roof = { ...point("severance", 145, 195), secondary: true };
  const { markers } = layoutMarkers([library, roof], phone, []);
  assert.equal(markers.length, 1);
  const { label } = markers[0]!;
  assert.ok(label);
  assert.ok(!overlaps(label, { left: roof.x - 5, right: roof.x + 5, top: roof.y - 5, bottom: roof.y + 5 }));
});

test("tight groups shrink in place and give the first point priority when even icons would collide", () => {
  const group = [point("thwing", 150, 180), point("tink", 180, 180), point("ksl", 151, 181)];
  const { markers } = layoutMarkers(group, phone, []);

  assert.deepEqual(
    markers.map((m) => [m.p.id, m.variant]),
    [
      ["thwing", "icon"],
      ["tink", "icon"],
    ],
  );

  assert.ok(markers[0]!.label);
  assert.ok(!overlaps(markers[0]!.badge, markers[1]!.badge));
  assert.equal(layoutMarkers(group.reverse(), phone, []).markers[0]!.p.id, "ksl");
});

test("omit a name with no clear side, and omit markers outside the map or behind a control", () => {
  const controls = [{ left: 0, right: 390, top: 135, bottom: 170 }];
  const points = [point("ksl", 25, 110), point("tink", 180, 160), point("thwing", -5, 390)];
  points[0]!.name.width = 400;
  const { markers } = layoutMarkers(points, phone, controls);
  assert.equal(markers.length, 1);
  assert.equal(markers[0]!.p.id, "ksl");
  assert.equal(markers[0]!.label, undefined);
});

test("both projections preserve exact point centers and clear space through zoom and rotation", () => {
  for (const size of [phone, { width: 1010, height: 810 }]) {
    const tools = { left: size.width - 64, right: size.width - 14, top: 115, bottom: 390 };

    for (const scale of [0.32, 0.48, 0.65, 1, 1.5, 2.5])
      for (let step = -1; step < 24; step++) {
        const { project } = projection({
          ...size,
          scale,
          x: -70,
          y: 0,
          tilt: step === -1 ? 0 : 0.89,
          angle: step === -1 ? 0 : -0.48 + (step * Math.PI) / 12,
        });

        const anchors = places.map((p) => ({
          p,
          ...project(p.x, p.y, p.building ? 16 : 0),
          name: { width: p.short.length * 7, height: 16 },
        }));

        const { markers, reserved } = layoutMarkers(anchors, size, [tools]);
        assert.ok(markers.length);

        for (const { p, badge } of markers) {
          const { x, y } = anchors.find((a) => a.p === p)!;
          assert.ok(Math.abs((badge.left + badge.right) / 2 - x) < 0.001);
          assert.ok(Math.abs((badge.top + badge.bottom) / 2 - y) < 0.001);
        }

        for (const [i, box] of reserved.entries()) {
          assert.ok(box.left >= 0 && box.right <= size.width && box.top >= 0 && box.bottom <= size.height);
          for (const neighbor of reserved.slice(i + 1)) assert.ok(!overlaps(box, neighbor, 4));
        }
      }
  }
});
