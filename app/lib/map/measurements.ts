import { routeViewport } from "./fit";
import type { MapBounds, Size } from "./markerLayout";

export interface MapMeasurements extends Size {
  controls: MapBounds[];
  names: ReadonlyMap<string, Size>;
  routeFrame: MapBounds;
}

// Canvas coordinates start at the map's top left, even when a drawer or
// a safe-area inset has moved the whole pane away from the viewport edge.
function relativeBounds(element: Element, origin: DOMRect): MapBounds {
  const rect = element.getBoundingClientRect();

  return {
    left: rect.left - origin.left,
    top: rect.top - origin.top,
    right: rect.right - origin.left,
    bottom: rect.bottom - origin.top,
  };
}

export function observeMap(frame: HTMLElement, onMeasure: (bounds: MapMeasurements) => void) {
  const toolbar = frame.querySelector(".map-toolbar")!;
  const tools = frame.querySelector(".map-tools")!;
  const timeline = frame.querySelector(".time-bar")!;
  const overlays = Array.from(frame.querySelectorAll(".legend, .source"));
  const drawer = frame.parentElement?.querySelector(".drawer");
  if (drawer) overlays.push(drawer);

  const samples = Array.from(frame.querySelectorAll<HTMLElement>("[data-measure]"));
  const names = new Map<string, Size>();

  const observer = new ResizeObserver((entries) => {
    // The initial observation includes every label. Later font or pane changes
    // only require measuring the names that changed size. Panning needs no DOM reads.
    for (const { target } of entries) {
      const id = target.getAttribute("data-measure");
      if (!id) continue;

      const { width, height } = target.getBoundingClientRect();
      names.set(id, { width: Math.ceil(width), height: Math.ceil(height) });
    }

    const rect = frame.getBoundingClientRect();
    const width = Math.round(rect.width);
    const bar = relativeBounds(toolbar, rect);
    const buttons = relativeBounds(tools, rect);
    const clock = relativeBounds(timeline, rect);

    onMeasure({
      width,
      height: Math.round(rect.height),
      names,
      controls: [bar, buttons, clock, ...overlays.map((element) => relativeBounds(element, rect))],
      routeFrame: routeViewport(width, bar, buttons, clock),
    });
  });

  for (const element of [frame, toolbar, tools, timeline, ...overlays, ...samples]) observer.observe(element);

  return observer;
}
