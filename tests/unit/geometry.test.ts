import { test } from "node:test";
import assert from "node:assert/strict";
import { isGeometry } from "../../app/lib/map/geometry";

test("invalid coordinates, footprints and road labels fail before the first paint", () => {
  const drawing = {
    layers: { street: [[1, 2, 3, 4]] },
    buildings: [[1, 5, [0, 0, 10, 0, 10, 10]]],
    trees: [1, 2],
    roads: [["Main", 4, 5, 0, 100]],
  };

  assert.ok(isGeometry(drawing));
  assert.equal(isGeometry(null), false);
  assert.equal(isGeometry({}), false);

  for (const broken of [
    { layers: { street: [[1, 2, 3]] } },
    { buildings: [] },
    { buildings: [[1, -1, []]] },
    { trees: [1, Infinity] },
    { trees: [0] },
    { roads: [["Main", 1, 2]] },
    { roads: [null] },
  ]) {
    assert.equal(isGeometry({ ...drawing, ...broken }), false);
  }
});
