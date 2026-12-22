# CWRUded

[![CI](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml) [![Nuxt 4](docs/images/badges/nuxt.svg)](nuxt.config.ts) [![Vue 3](docs/images/badges/vue.svg)](app/app.vue) [![TypeScript](docs/images/badges/typescript.svg)](tsconfig.json) [![Playwright](docs/images/badges/playwright.svg)](playwright.config.ts)

**Find a quiet floor before you walk across campus.** CWRUded (pronounced “crowded”) simulates a week at Case Western Reserve University. Explore 70 places in 2D or 3D, compare crowd levels and fit a study session between classes.

**[Open CWRUded](https://cwruded.jacob-alspaw.com/)** · [Try a study session](#try-a-study-session) · [Explore campus](#explore-campus) · [Run locally](#run-locally) · [Development](docs/development.md) · [Deploy](#deploy) · [Changelog](CHANGELOG.md)

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/campus-small.webp">
  <img src="docs/images/campus.webp" alt="At 10 AM the campus map shows Kelvin Smith Library at 43% occupancy. The phone shows its four floors, with the third floor selected at 26%.">
</picture>

This independent demo uses real campus maps and photos. **Crowd levels, noise, hours, amenities and events are fictional.** The demo opens at 12:30 PM on Wednesday, September 16, 2026, in Cleveland.

## Try a study session

1. Drag the map timeline back to **10 AM**. Kelvin Smith Library shows **43%** occupancy.
2. Search for `KSL` and tap **4 floors**. The first floor is **62%** full, while the third floor is **26%** full.
3. Select **3rd floor**, choose **Plan a visit** and tap **Add to My day**. Reopen the visit to see the same floor and time.

Flexible about where to study? **Find a quiet spot** checks which spaces stay below 40% occupancy throughout your visit. Choose an activity, duration and amenities such as outlets or whiteboards. Select **Low noise for the whole visit** to exclude louder spots even when they have space.

## Try the map tools

- **Weekly heatmap** opens in place details and Trends. Pick a floor, then tap or drag across a day to see a half-hour reading. A dot marks **Now**, an outline marks your selection and hatching shows closures. Use the arrow keys to step through the day.
- **Nearby alternatives** shows up to three less crowded places for the same activity. At the demo time, open KSL and tap the two-minute walk to Thwing Center to preview the route and the basement estimate on arrival.
- **Layers** switches between crowds and noise in 2D and 3D. Combine layers such as dining, printers, water fountains and bike racks. The list updates with the map.
- **Walk** lets you choose two places, reverse the route and favor less crowded or covered paths, or avoid mapped stairs. Routes are estimates between approximate entrances. Check posted signs for access and accessibility.

![On mobile, switch on the printer layer, compare weekly crowds, walk to Nord Hall or find a quieter alternative to KSL.](docs/images/explore-tools.webp)

## Explore campus

| View        | What to try                                                                                            |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| **Explore** | Search for a room like `Nord 204`, check the entrance photo or open walking directions.                |
| **Trends**  | Compare up to three places and drag the timeline to find a quieter half hour.                          |
| **Events**  | Browse 36 activities by time, location or calendar. Open an event to see its venue at the start time.  |
| **Saved**   | Bookmark your usual stops to check them together.                                                      |
| **My day**  | Check for overlapping visits and events. Use **Plan a break** in Explore to allow time for both walks. |

<picture>
  <source media="(max-width: 600px)" srcset="docs/images/trends-and-events.webp">
  <img src="docs/images/campus-day.webp" alt="Wednesday afternoon on mobile. Trends forecasts 76% occupancy at Kelvin Smith Library at 3:30 PM, during the study skills workshop shown in Events.">
</picture>

Move the timeline past **Now** to see forecasts. The map adds `≈` before each estimate and charts switch to dashed lines or bars. On the crowd map, green means **quiet** (under 40%), amber means **moderate** (40–69%) and red means **busy** (70% or more).

Open a place to compare the selected time with its typical crowd and see the change over the last 30 minutes. Closing warnings appear in the final hour. A planned visit must fit within one continuous opening period, including at dining halls with afternoon closures.

## Run locally

For authorized development, use [Node.js 24](.nvmrc) and npm. See [usage and credits](#usage-and-credits) for the source policy.

```sh
git clone https://github.com/jaa134/CWRUded.git
cd CWRUded
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) or the address Nuxt prints. The app bundles its maps, photos and fonts. Your theme, bookmarks and schedule stay in your browser. CWRUded uses no accounts or location tracking.

## Development

The [map renderer](app/lib/map/renderer.ts) draws both views from OpenStreetMap building footprints. [Daily profiles](app/data/places.ts) and [events](app/data/events.ts) determine each building’s [occupancy](app/lib/occupancy.ts). [Floor data](app/data/spaces.ts) covers 148 floors across 41 buildings.

The deployment tests use Bash and Git.

```sh
npx playwright install chromium firefox webkit
npm run check
```

`npm run check` runs all three stages locally without publishing.
You can also run them separately.

| Command               | What it checks                                        |
| --------------------- | ----------------------------------------------------- |
| `npm run check:code`  | Lint, formatting, types and unit tests                |
| `npm run test:deploy` | Publishing and live verification with local test data |
| `npm run check:site`  | Static build, release files and browser tests         |

The [development guide](docs/development.md) explains how to add a building, adjust floor estimates and update events.

## Deploy

Run `npm run build` followed by `npm run preview` to inspect the static site locally.

After a push to `main` passes both CI jobs, GitHub Actions publishes the tested static files to [`production`](https://github.com/jaa134/CWRUded/tree/production).
Hostinger pulls that branch through its Git integration. CI then verifies the [live site](https://cwruded.jacob-alspaw.com/).

[CI commands and troubleshooting](docs/ci.md) · [Hosting guide](docs/development.md#publish-a-static-build) · [GitHub Actions](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml)

## Usage and credits

Copyright © 2026 Jacob Alspaw ([@jaa134](https://github.com/jaa134)). **All rights reserved.** You can [explore the demo](https://cwruded.jacob-alspaw.com/) in a browser. Reuse of the original code requires [written permission](LICENSE). Third-party photos, map data, icons and fonts have separate terms.

[Campus data and imagery](docs/campus.md) · [Photo credits](public/photo-credits.txt) · [GitHub Actions builds](https://github.com/jaa134/CWRUded/actions/workflows/ci.yml) · [Report an issue](https://github.com/jaa134/CWRUded/issues/new/choose)
