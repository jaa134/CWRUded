import type { Point } from "../walking";
import type { MapBounds } from "./markerLayout";
import { projection, type Camera } from "./projection";

// Project at unit scale so that the same bounds work in flat and rotated views.
export function projectedBounds(camera: Camera, points: readonly Point[]): MapBounds {
  const { project } = projection({ ...camera, x: 0, y: 0, width: 0, height: 0, scale: 1 });
  const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };

  for (const point of points) {
    const { x, y } = project(point.x, point.y);
    bounds.left = Math.min(bounds.left, x);
    bounds.right = Math.max(bounds.right, x);
    bounds.top = Math.min(bounds.top, y);
    bounds.bottom = Math.max(bounds.bottom, y);
  }

  return bounds;
}

const markerSpacing = 32;

export function routeViewport(width: number, toolbar: MapBounds, tools: MapBounds, timeline: MapBounds): MapBounds {
  const padding = 24;
  const acrossTop = tools.bottom <= toolbar.bottom + 4;
  const top = acrossTop ? Math.max(toolbar.bottom, tools.bottom) : toolbar.bottom;

  // If the space below the buttons is too shallow for both badges, use
  // the open column between the two groups of controls instead.
  if (timeline.top - top < 2 * padding + markerSpacing && tools.left - toolbar.right > 2 * padding + markerSpacing) {
    return {
      top: padding,
      bottom: timeline.top - padding,
      left: toolbar.right + padding,
      right: tools.left - padding,
    };
  }

  return {
    top: top + padding,
    bottom: timeline.top - padding,
    left: padding,
    right: (acrossTop ? width : tools.left) - padding,
  };
}

export const maxRouteZoom = 6;

export function fitRoute(camera: Camera, points: readonly Point[], viewport: MapBounds) {
  const route = projectedBounds(camera, points);

  const width = Math.max(1, viewport.right - viewport.left);
  const height = Math.max(1, viewport.bottom - viewport.top);

  const scale = Math.min(
    maxRouteZoom,
    width / Math.max(1, route.right - route.left),
    height / Math.max(1, route.bottom - route.top),
  );

  // Align the middle of the route to the middle of the usable map. Undo the
  // tilt and rotation to convert this offset back into campus coordinates.
  const origin = projection({ ...camera, x: 0, y: 0 }).project(0, 0);
  const dx = origin.x - (viewport.left + viewport.right) / 2;
  const dy = origin.y - (viewport.top + viewport.bottom) / 2;

  const u = (route.left + route.right) / 2 + dx / scale;
  const v = ((route.top + route.bottom) / 2 + dy / scale) / Math.cos(camera.tilt);

  return {
    scale,
    x: u * Math.cos(camera.angle) + v * Math.sin(camera.angle),
    y: -u * Math.sin(camera.angle) + v * Math.cos(camera.angle),
  };
}

// When zoomed out, visually separate adjacent entrances along their shared axis.
export function routeMarkers(start: Point, end: Point) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance >= markerSpacing || !distance) return [start, end];

  const shift = (markerSpacing - distance) / (2 * distance);

  return [
    { x: start.x - dx * shift, y: start.y - dy * shift },
    { x: end.x + dx * shift, y: end.y + dy * shift },
  ];
}
