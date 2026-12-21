# CWRUded

[![CI](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml) [![Nuxt 4](docs/images/badges/nuxt.svg)](nuxt.config.ts) [![Vue 3](docs/images/badges/vue.svg)](app/app.vue) [![TypeScript](docs/images/badges/typescript.svg)](tsconfig.json) [![Playwright](docs/images/badges/playwright.svg)](playwright.config.ts)

**Find a quiet floor before you walk across campus.** CWRUded (say “crowded”) simulates a week at 70 places around Case Western Reserve University. Explore campus in 2D or 3D, compare study spots and fit a visit between classes.

[Try a study session](#try-a-study-session) · [Explore campus](#explore-campus) · [Run locally](#run-locally) · [Development](docs/development.md) · [Deploy](#deploy)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/campus-small.webp">
  <img src="docs/images/campus.webp" alt="The 3D campus map on desktop and Kelvin Smith Library on a phone. At 10 AM the library is 43% full overall and its third floor is 26% full.">
</picture>

This independent demo takes place **September 14–20, 2026** in Cleveland. Crowd levels, opening hours, amenities and events are fictional. The campus map and photographs show real places. CWRUded uses no location tracking, sign-in or university feed.

## Try a study session

1. **Find Kelvin Smith Library.** Select its marker or search for `KSL`. On a phone, tap **View details and activity**. The demo opens on Wednesday at 12:30 PM during a research and writing clinic.
2. **Choose a time.** Select the **10 AM** bar in the chart. The library is 43% full overall. The first floor is at 62%, while the third floor is at 26%.
3. **Pick the third floor.** Select **3rd floor** to see its half-hour chart. Choose **Plan a visit** and add a 30-minute study session to **My day**. Reopen it to return to the same floor.
4. **Compare alternatives.** Try **Find a quiet spot** with Study and Outlets. A suggested spot must stay below 40% occupancy for your whole visit. A quiet floor can qualify even when the building is busy.

## Explore campus

| View        | What to try                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Explore** | Switch between the street map and 3D campus. Tap a colored building or marker, then open the photo for a closer look. Play the timeline to see the lunch rush. |
| **Trends**  | Compare up to three places on one chart. Drag the time slider to find a quieter half hour.                                                                     |
| **Events**  | Browse 36 activities by time, location or calendar. Open an event to see the venue at its start time.                                                          |
| **Saved**   | Bookmark a few regular stops and compare their crowd levels together.                                                                                          |
| **My day**  | Combine events and visits, check for overlaps or use **Plan a break** to allow time for both walks.                                                            |

**Quiet** is under 40%, **Moderate** is 40–69% and **Busy** starts at 70%. A closed place shows **Closed**. The map always shows overall occupancy. Floor and area selections change the detail chart and the planned destination.

**Reading a forecast.** The demo clock stays at Wednesday, 12:30 PM. Drag the map timeline to 3:30 PM and look for `≈` beside each percentage. In Trends, the lines turn dashed after **Now**. On a floor chart, dashed bars show the same forecast period. Try Tuesday and Thursday to see a whole day of earlier readings or forecasts.

**Looking for a floor?** Choose **Floor details** in the filters or search for a room like `Nord 204`. Tap **6 floors** beside Nord Hall to see the basement through fifth floor. Residence halls show shared spaces for residents and guests. The quiet finder and break planner skip restricted buildings.

**Have a building code from your schedule?** Search for `SMTH` to find A.W. Smith or `2104 Adelbert` to find Bingham. Tap the address for walking directions. Open a thumbnail to see a larger photo, building code and a link to the university map where available.

<details>
<summary>See the comparison chart and events on mobile</summary>

![Three campus crowd curves and Wednesday’s event schedule in dark mode](docs/images/trends-and-events.webp)

</details>

<details>
<summary>Map controls, appearance and saved data</summary>

- Drag to pan, pinch or scroll to zoom, and use the rotation buttons in 3D. A right-button drag also rotates the scene. Zoom in to reveal more names.
- With the map focused, use the arrow keys to pan, **+** and **−** to zoom and **Home** to reset.
- Tap the place count above search or swipe up to browse on a phone. Choose **Show map** to return to the map.
- On supported devices, the installed app offers shortcuts to quiet spots, events and trends. In **Find a quiet spot** or **Plan a break**, tap the match count to jump to the results. Tap **Edit** to return to your choices.
- The sun or moon switches themes. CWRUded follows the device setting until you choose a theme. Your choice, bookmarks and schedule stay in this browser.

</details>

## Run locally

Use [Node.js 24](.nvmrc) and npm. With nvm, run `nvm install` in the cloned repository before installing dependencies.

```sh
git clone https://github.com/jaa134/CWRUded.git
cd CWRUded
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address Nuxt prints. The site bundles its maps, images, icons and fonts. It needs no API key or database. Walking directions open Google Maps in a separate tab.

## How it works

A [canvas renderer](app/lib/scene.ts) draws both projections of the same OpenStreetMap building footprints. The [label layout](app/lib/mapLayout.ts) reserves room for controls and markers before placing names. A selected place gets priority.

[Daily crowd profiles](app/data/campus.ts) change with time, day of the week and nearby activity at the venue. [Floor and area data](app/data/spaces.ts) cover 148 floors across 41 buildings and 48 areas at 19 other places. The demo covers selected spaces, including all four KSL levels and all seven floors of Sears think[box].

## Test a change

```sh
npx playwright install chromium webkit
npm run check
```

The full check runs linting, formatting, type checks, unit tests, static generation and browser tests in desktop Chromium and mobile WebKit. The [development guide](docs/development.md) covers adding a building, editing floor estimates and testing the generated site.

## Deploy

Run `npm run build`, then `npm run preview` to open the static site at [localhost:4398](http://127.0.0.1:4398). Publish the **contents** of `.output/public` at the root of a static host. Set `NUXT_PUBLIC_SITE_URL` before building to use your own domain for canonical and sharing links.

[GitHub Actions](.github/workflows/ci.yml) saves the tested site as the **cwruded-static** artifact after a successful push to `main`.

[Campus data and imagery](docs/campus.md) · [Image credits](public/photo-credits.txt) · [Report an issue](https://github.com/jaa134/CWRUded/issues/new) · [Development guide](docs/development.md)
