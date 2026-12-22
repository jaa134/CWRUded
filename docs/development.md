# Developing CWRUded

[Back to the README](../README.md) · [Campus sources](campus.md) · [Image credits](../public/photo-credits.txt)

Use Node.js 24 and npm. Run `npm ci` from the project root, then `npm run dev`. The app opens on a fixed Wednesday in Cleveland so a scenario can be reproduced on any day or device.

## Where to make a change

The app separates the [campus catalog](../app/data) from the [calculations](../app/lib) and [Vue state](../app/composables). The [Explore](../app/components/explore) screen opens first. The [other tabs](../app/components/views) load when you open them.

| Change                                         | Start here                                                                                                                                                                                                |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Buildings, amenities, hours and daily profiles | [places.ts](../app/data/places.ts)                                                                                                                                                                        |
| Events and location lookups                    | [events.ts](../app/data/events.ts)                                                                                                                                                                        |
| Floor names and study areas                    | [spaces.ts](../app/data/spaces.ts) and [SpaceSelector.vue](../app/components/explore/SpaceSelector.vue)                                                                                                   |
| Building codes, addresses and photos           | [locations.ts](../app/data/locations.ts) and [photos.ts](../app/data/photos.ts)                                                                                                                           |
| Search, filters and sort order                 | [directory.ts](../app/lib/directory.ts) and [PlaceDirectory.vue](../app/components/explore/PlaceDirectory.vue)                                                                                            |
| Drawer swipes and scroll restoration           | [useExploreDrawer.ts](../app/composables/useExploreDrawer.ts) and [ExploreView.vue](../app/components/explore/ExploreView.vue)                                                                            |
| Timeline, forecasts and room demand            | [time.ts](../app/lib/time.ts) and [occupancy.ts](../app/lib/occupancy.ts)                                                                                                                                 |
| Trends and comparisons                         | [trends.ts](../app/lib/trends.ts), [TrendChart.vue](../app/components/trends/TrendChart.vue) and [ComparisonControls.vue](../app/components/trends/ComparisonControls.vue)                                |
| Access windows, noise and crowd changes        | [access.ts](../app/lib/access.ts), [insights.ts](../app/lib/insights.ts)                                                                                                                                  |
| Weekly heatmap and keyboard controls           | [heatmap.ts](../app/lib/heatmap.ts), [WeeklyHeatmap.vue](../app/components/dialogs/WeeklyHeatmap.vue) and [HeatmapRow.vue](../app/components/dialogs/HeatmapRow.vue)                                      |
| Walking routes and recommendations             | [walking.ts](../app/lib/walking.ts), [walkways.json](../app/data/walkways.json) and [alternatives.ts](../app/lib/alternatives.ts)                                                                         |
| Map layers and simulated facilities            | [layers.ts](../app/data/layers.ts) and [MapLayers.vue](../app/components/dialogs/MapLayers.vue)                                                                                                           |
| Map gestures and controls                      | [useMapCamera.ts](../app/composables/useMapCamera.ts), [fit.ts](../app/lib/map/fit.ts) and [CampusMap.vue](../app/components/map/CampusMap.vue)                                                           |
| Map loading, rendering and recovery            | [useMapRenderer.ts](../app/composables/useMapRenderer.ts), [scene.ts](../app/lib/map/scene.ts) and [renderer.ts](../app/lib/map/renderer.ts)                                                              |
| Map labels and controls                        | [measurements.ts](../app/lib/map/measurements.ts), [useMapMarkers.ts](../app/composables/useMapMarkers.ts), [markerLayout.ts](../app/lib/map/markerLayout.ts) and [map components](../app/components/map) |
| Quiet spots, breaks and visit conflicts        | [planning.ts](../app/lib/planning.ts), [schedule.ts](../app/lib/schedule.ts) and [dialog forms](../app/components/dialogs)                                                                                |
| Navigation, bookmarks and browser storage      | [useCampus.ts](../app/composables/useCampus.ts), [useCampusStorage.ts](../app/composables/useCampusStorage.ts) and [storage.ts](../app/lib/storage.ts)                                                    |
| Themes and responsive layouts                  | [useAppearance.ts](../app/composables/useAppearance.ts), [colors.css](../app/assets/colors.css), [breakpoints.css](../app/assets/breakpoints.css) and [main.css](../app/assets/main.css)                  |
| Home screen icons, metadata and sharing        | [site.webmanifest](../public/site.webmanifest) and [nuxt.config.ts](../nuxt.config.ts)                                                                                                                    |

## Working conventions

Use PascalCase for Vue components, camelCase for TypeScript modules and a `use` prefix for composables. Use lowercase names with hyphens for styles and tests. A unit test ends in `.test.ts` and a browser test ends in `.spec.ts`. TypeScript checks for unused declarations and parameters in app and test code.

Keep responsive rules beside the styles they change. [Shared viewport queries](../app/assets/breakpoints.css) are expanded at build time by PostCSS. The phone layout uses a drawer. A window at least 480 pixels wide and at most 480 pixels high can instead show a short directory beside the map. The [map styles](../app/assets/map) use container queries for the actual space left after the directory, header and navigation.

## Map coordinates and labels

[Projection](../app/lib/map/projection.ts) rotates the campus grid around the camera, tilts it and converts metres to CSS pixels. The canvas uses device pixels only for drawing. A marker uses the same projection with the roof height included. Mixing device and CSS pixels here would shift labels on high-density screens.

[Measurements](../app/lib/map/measurements.ts) supplies the rendered name sizes and control rectangles relative to the map. [Marker layout](../app/lib/map/markerLayout.ts) reserves controls and tap targets first, expands icons into readings where space allows, then places names clear of other badges and roofs. Walking routes use the [remaining viewport](../app/lib/map/fit.ts) to fit both endpoints. Check changes in both map modes, including a 320 × 320 window and a short walk between adjacent buildings.

## Add a place

1. Copy a similar entry in `places`. Give it a stable, unique `id`, a short map label and common search aliases. Use names from the `Amenity` type, such as `amenities: ["Outlets", "Wi-Fi"]`. Saved visits refer to the place by ID.
2. Set `x` and `y` in metres east and south of the origin in [attribution.txt](../public/attribution.txt). Use the matching footprint ID from [campus.json](../public/campus.json) for `building`. Use zero for a point without a footprint.
3. Add hours and a 12-value profile. The times in `knots` run from 6 AM to midnight. The app interpolates between values, applies the weekday factor and adds any active events. The closing time is exclusive.
4. Add the address, any student information system code and the numeric CWRU map marker to `locations`. Open the marker link and verify the building. Check that the destination matches the place students would walk to.
5. Add a local photo in `public/spots/<id>.webp`, a thumbnail in `public/spots/thumbs/<id>.webp`, an entry in `photos` and a source and available license in the credits. Check the crop at 74 × 66 pixels. Favor entrances and readable signs. For a historical photo or shared entrance, explain the view in the alt text and landmark hint.
6. Link the place ID to an entrance junction in the walking network. Check that every other destination is reachable. Add any special weekend hours and facility layers.
7. Search for the new place on a phone, switch maps and check the timeline at opening and closing. Update the counts and screenshots in the README when coverage changes.

## Model a floor or an event

A breakdown groups spaces by floor or area. Each `zone` has a name, a short description and three relative demand offsets for 8 AM, noon and 8 PM. The optional fourth argument lets the quiet study finder consider that space.

```ts
zone("3rd floor", "Quiet study & carrels", [-14, -21, -10], true);
```

The space readings are adjusted together so their mean tracks the overall percentage. The **Overall** row is generated automatically. Selecting a floor changes the chart and the visit editor. The campus map keeps the overall reading.

Use the `access` field for locations that require special access. This displays a note and excludes the location from quiet and break suggestions. The `residence` helper sets the shared access note and demo hours for residence halls.

The event schedule uses Monday as day 0 and decimal hours in Cleveland time. The fields are day, start, end, place ID, title, room, description and occupancy increase in percentage points. Start a room label with the exact floor or area name to associate its increase with that space. Use a unique combination of day, place and start time for each event.

The simulation uses `today` and `now` in [time.ts](../app/lib/time.ts) as its fixed reference. Moving the slider changes the selected time. `isForecast` checks both day and time against the reference. The chart paths share the same point at **Now** to avoid a break in the lines. Closed places have no numeric estimate.

The quiet finder checks every minute of a proposed stay. It stops early if every eligible space hits 40% or violates an enabled noise limit. Noise estimates use the activity, occupancy, floor and active events. The typical baseline leaves out the event contribution, including its effect on how people are distributed between floors.

`accessHours` returns one or more half-open intervals for the selected day, or an empty array for a full-day closure. Visits can end at closing. The planner, saved-visit validation and nearby suggestions use `canVisit` so a visit cannot straddle a break in access.

## Walking network

[walkways.json](../app/data/walkways.json) contains a compact, undirected network derived from the local OpenStreetMap extract. `stops` maps place IDs to junction indices. Each junction in `nodes` holds a pair of coordinates in the same metre grid as the campus drawing. Each edge stores its endpoint indices, a category (0 for ordinary paths, 1 for steps, 2 for cover), its length in metres and optional coordinate pairs for bends. Lengths come from the original paths before simplifying their shape.

The planner searches this network locally and assumes 76 metres per minute. Fastest paths are cached by origin. Other preferences adjust search costs for nearby crowds or mapped cover, or exclude steps. Estimates always use the actual path length. Break planning allows both walks and at least ten minutes at the destination. Nearby alternatives favor walks within five minutes and check that the place stays open at least fifteen minutes after arrival.

## Run checks

Install the Playwright browsers once with `npx playwright install chromium firefox webkit`. The [browser projects](../playwright.config.ts) use desktop Chromium, Firefox at 1024 × 768 and mobile WebKit with touch input.

| Command                            | Scope                                                                            |
| ---------------------------------- | -------------------------------------------------------------------------------- |
| `npm test`                         | Data consistency, crowd calculations, planning, map layout and directory entries |
| `npm run lint:fix`                 | Apply ESLint fixes, including spacing between functions and Vue sections         |
| `npm run format`                   | Apply Prettier formatting and ESLint layout fixes                                |
| `npm run check:code`               | Lint, formatting, types and unit tests                                           |
| `npm run test:deploy`              | Publisher and live checks with local repositories and simulated responses        |
| `npm run check:site`               | Build, release validation and Playwright                                         |
| `npm run check`                    | Code checks, unit and deployment tests, static release validation and Playwright |
| `npm run build && npm run preview` | Generate the site and serve it at [127.0.0.1:4398](http://127.0.0.1:4398)        |
| `npm run test:e2e`                 | Run all three browser projects against an existing build on port 4399            |

Keep short declarations together when they describe the same state. Leave a blank line between unrelated groups, functions and distinct steps in longer tests. Run `npm run format` before committing. Prettier wraps the markup and ESLint adds spacing between larger statements and template elements.

To run one suite after a build, use `npm run test:e2e -- planning.spec.ts --project=phone`. The project names are `desktop`, `firefox` and `phone`. Failed browser tests leave screenshots and traces in `test-results/`.

[Unit tests](../tests/unit) check the crowd model, floor estimates, walking time, saved visits and label placement. [Browser tests](../tests/e2e) exercise the generated site, including image loading, keyboard navigation and recovery when storage or the campus drawing is unavailable. Both suites run in CI, and `npm run typecheck` also checks the test files.

The browser stores saved places and visits in `cwruded-v1` and the theme override in `cwruded-appearance`. Use a fresh browser profile to test first use. The site keeps operating in memory if browser storage is unavailable.

## Refresh the icons and previews

Run `npm run generate:brand` after installing Playwright Chromium. The [generator](../scripts/generate-brand.mjs) uses the [app mark](../public/mark.svg) for tab, home screen and shortcut icons. It keeps Apple icons opaque and leaves space for Android masks. The [Safari silhouette](../public/safari-pinned-tab.svg) is also the monochrome icon in the [manifest](../public/site.webmanifest).

The generator renders the [wide X card](../public/social-wide.png) and [square image for social posts](../public/social-square.png) from [one template](../scripts/study-card.html) and the demo’s Wednesday 11 AM readings at KSL. If you change the data, review the image descriptions in [nuxt.config.ts](../nuxt.config.ts). The [Open Graph map preview](../public/social-preview.png) and [desktop](../public/preview-desktop.webp) and [phone](../public/preview-phone.webp) install screenshots come from the app. Refresh those separately when the interface changes.

## Repository maintenance

[Dependabot](../.github/dependabot.yml) proposes weekly updates for npm packages and GitHub Actions. Review major changes separately. A Playwright upgrade should also update the pinned test image in [CI](../.github/workflows/ci.yml) to the same version and the corresponding image digest.

Record user-visible changes under Unreleased in the [changelog](../CHANGELOG.md). When assigning a version, update both npm manifests with `npm version --no-git-tag-version` followed by the version and move those notes under a dated heading. The static deployment workflow runs independently of tags.

## Publish a static build

For Hostinger, connect the Git integration using these settings.

| Setting                   | Value                                                                           |
| ------------------------- | ------------------------------------------------------------------------------- |
| Repository                | `https://github.com/jaa134/CWRUded.git`                                         |
| Branch                    | [`production`](https://github.com/jaa134/CWRUded/tree/production)               |
| Automatic deployment      | On                                                                              |
| Site directory            | The document root for the domain or subdomain                                   |
| Build command on the host | None. The branch already contains `index.html`, `_nuxt/` and the campus assets. |

The [workflow](../.github/workflows/ci.yml) runs deployment tests alongside the code checks, static build and Playwright.
After both jobs pass on a push to `main`, the [publisher](../hosting/publish-production.sh) copies the verified site to `production`.
It skips identical trees and rejects stale revisions.

### Sharing links and previews

Set `NUXT_PUBLIC_SITE_URL` to the HTTPS origin before building to generate canonical links and social cards.
Without it, the page omits its canonical link and uses public repository images for sharing.
`HOSTINGER_URL` sets the address used for live verification.

To preview locally, run `npm run build` and `npm run preview`.
For another host, publish the contents of `.output/public/` at the domain root. Keep the credits and licenses with the site.

### Verification and recovery

CI checks the live build, campus map, manifest and representative photos.
See [live verification](ci.md#strict-live-verification) to diagnose failures or repeat the check.
To roll back, revert the source change on `main` and let CI publish the tested result.
