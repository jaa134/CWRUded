import assert from "node:assert/strict";
import { test } from "node:test";
import { initialFilters, searchPlaces } from "../../app/lib/directory";
import { places } from "../../app/data/places";

test("text search combines building codes, addresses and room details without reading the clock", () => {
  const results = searchPlaces({ ...initialFilters(), search: "   Carrels  KSL   11055  " }, () =>
    assert.fail("unexpected reading"),
  );

  assert.deepEqual(
    results.map((place) => place.id),
    ["ksl"],
  );
});

test("both crowd sort orders sample once per place, keep ties stable and put closed places last", () => {
  for (const order of ["Busiest", "Quietest"] as const) {
    let calls = 0;

    const results = searchPlaces({ ...initialFilters(), order }, (place) => {
      calls++;
      if (place.id === "ksl") return 95;
      if (place.id === "tink") return 15;
      return null;
    });

    assert.equal(calls, places.length);
    const top = order === "Busiest" ? ["ksl", "tink"] : ["tink", "ksl"];

    assert.deepEqual(
      results.slice(0, 2).map((p) => p.id),
      top,
    );

    assert.deepEqual(
      results.slice(2),
      places.filter((p) => !top.includes(p.id)),
    );
  }
});

test("amenity drafts are independent and quiet searches exclude closed and moderate places", () => {
  const filters = initialFilters();
  filters.amenities.push("Outlets");
  assert.deepEqual(initialFilters().amenities, []);

  const matches = searchPlaces({ ...filters, quiet: true, floors: true }, (p) =>
    p.id === "ksl" ? 39 : p.id === "tink" ? 40 : null,
  );

  assert.deepEqual(
    matches.map((p) => p.id),
    ["ksl"],
  );
});
