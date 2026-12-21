import type { Place } from "../../data/places";

export type MapBounds = Pick<DOMRect, "top" | "left" | "bottom" | "right">;
export type Size = { width: number; height: number };
export type Anchor = { p: Place; x: number; y: number; name: Size; secondary?: boolean };
type Variant = "icon" | "percent" | "full";

export interface Marker {
  p: Place;
  variant: Variant;
  badge: MapBounds;
  label?: MapBounds;
}

export function overlaps(a: MapBounds, b: MapBounds, gap = 0) {
  return a.left < b.right + gap && a.right + gap > b.left && a.top < b.bottom + gap && a.bottom + gap > b.top;
}

function centered(x: number, y: number, { width, height }: Size): MapBounds {
  return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 };
}

const sizes = {
  small: { icon: { width: 24, height: 24 }, percent: { width: 46, height: 26 }, full: { width: 62, height: 29 } },
  large: { icon: { width: 26, height: 26 }, percent: { width: 52, height: 29 }, full: { width: 72, height: 33 } },
};

function options(anchor: Anchor, badge: MapBounds, width: number) {
  const { name, x, y } = anchor;
  const gap = 5;
  // Keep the name over the point, even if the map edge forces it off center.
  const cx = Math.max(name.width / 2 + 5, Math.min(width - name.width / 2 - 5, x));
  const below = badge.bottom + gap + name.height / 2;
  const above = badge.top - gap - name.height / 2;

  const primary = [
    centered(cx, below, name),
    centered(cx, above, name),
    centered(badge.right + gap + name.width / 2, y, name),
    centered(badge.left - gap - name.width / 2, y, name),
  ];

  // For long names, try lining up one edge with the badge as a last resort.
  // Limit the sideways shift to a third of the name.
  const shift = Math.min(name.width / 3, (name.width - (badge.right - badge.left)) / 2);

  const aligned =
    shift > 0 ? [below, above].flatMap((cy) => [centered(x - shift, cy, name), centered(x + shift, cy, name)]) : [];

  return { primary, aligned };
}

// All dimensions are CSS pixels relative to the map. Reserve the points before
// expanding markers or placing text, so an earlier name cannot hide a later point.
export function layoutMarkers(anchors: Anchor[], viewport: Size, controls: readonly MapBounds[]) {
  const { width, height } = viewport;
  const size = width < 620 ? sizes.small : sizes.large;
  const reserved = [...controls];

  function fits(box: MapBounds, ignore?: MapBounds, clearance = 5) {
    return (
      box.left >= 4 &&
      box.top >= 4 &&
      box.right <= width - 4 &&
      box.bottom <= height - 4 &&
      !reserved.some((other) => other !== ignore && overlaps(box, other, clearance))
    );
  }

  const placed: { anchor: Anchor; marker: Marker }[] = [];

  for (const anchor of anchors) {
    const badge = centered(anchor.x, anchor.y, size.icon);
    if (!fits(badge)) continue;

    // In the campus overview, leave room to identify major destinations.
    // The buildings stay color-coded even if a nearby marker takes priority.
    if (
      anchor.secondary &&
      placed.some(({ anchor: other }) => Math.abs(anchor.x - other.x) < 85 && Math.abs(anchor.y - other.y) < 63)
    )
      continue;
    reserved.push(badge);
    placed.push({ anchor, marker: { p: anchor.p, badge, variant: "icon" } });
  }

  // Give each point a chance to show its percentage before adding category icons.
  for (const variant of ["percent", "full"] as const) {
    for (const { anchor, marker } of placed) {
      const larger = centered(anchor.x, anchor.y, size[variant]);
      if (!fits(larger, marker.badge)) continue;
      Object.assign(marker.badge, larger);
      marker.variant = variant;
    }
  }

  // Unmarked roofs are still tap targets. Keep names clear of their centers
  // even in browsers that round fractional pointer coordinates.
  const marked = new Set(placed.map(({ anchor }) => anchor));

  const roofs = anchors
    .filter((a) => a.p.building && !marked.has(a))
    .map(({ x, y }) => centered(x, y, { width: 10, height: 10 }));

  for (const { anchor, marker } of placed) {
    const { primary, aligned } = options(anchor, marker.badge, width);

    const fitsLabel = (box: MapBounds, gap: number) =>
      fits(box, marker.badge, gap) && !roofs.some((roof) => overlaps(box, roof));

    // Prefer open space to a name sandwiched between two nearby badges.
    const label =
      primary.find((box) => fitsLabel(box, 14)) ??
      primary.find((box) => fitsLabel(box, 8)) ??
      aligned.find((box) => fitsLabel(box, 8));

    if (label) {
      marker.label = label;
      reserved.push(label);
    }
  }

  return { markers: placed.map((entry) => entry.marker), reserved };
}
