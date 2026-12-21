import { expect, test, type Page } from "@playwright/test";
import { places, place } from "../../app/data/places";
import { projection } from "../../app/lib/map/projection";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("a selected floor has its own chart and survives planning a visit", async ({ page, isMobile }) => {
  await page.goto("/");
  await page.locator('.map-pin[data-place="ksl"]').click();
  if (isMobile) await click(page, "View details and activity");
  const rooms = page.locator(".room");
  await expect(rooms.locator("strong")).toHaveText(["Overall", "Basement", "1st floor", "2nd floor", "3rd floor"]);

  await page.locator(".bars button").nth(8).click();
  await expect(rooms.first()).toContainText("43%");
  await rooms.last().click();
  await expect(page.locator(".chart-heading")).toContainText("3rd floor");
  await expect(page.locator(".chart-heading")).toContainText("26%");
  await click(page, "View photo of Kelvin Smith Library");
  const image = page.locator(".full-photo");
  await expect(image).toHaveAttribute("src", "/spots/ksl.webp");
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(650);
  await click(page, "Close");
  await click(page, "Plan a visit");
  await expect(page.getByRole("combobox", { name: "Floor", exact: true })).toHaveValue("3rd floor");
  await click(page, "Add to My day");

  await page.reload();
  await click(page, "My day");
  await expect(page.locator(".plan-row")).toContainText("Kelvin Smith Library · 3rd floor");

  await page.locator(".plan-main").click();
  if (isMobile) await click(page, "View details and activity");
  await expect(rooms.last()).toHaveAttribute("aria-pressed", "true");
  await click(page, "Back to places");
  await page.getByRole("searchbox").fill("thinkbox");
  await page.locator(".place-main").click();
  if (isMobile) await click(page, "View details and activity");
  await expect(rooms).toHaveCount(8);
  await expect(rooms.first()).toHaveAttribute("aria-pressed", "true");
  await expect(rooms.last()).toContainText("Startup incubator");
});

test("the expanded campus directory, icons and sharing metadata ship in the static build", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".place-row")).toHaveCount(places.length);

  const manifest = await page.locator('link[rel="manifest"]').getAttribute("href");
  const app = await (await page.request.get(manifest!)).json();
  expect(app.short_name).toBe("CWRUded");
  expect(app.display).toBe("standalone");
  expect(app.screenshots.map((shot: { form_factor: string }) => shot.form_factor).sort()).toEqual(["narrow", "wide"]);

  expect(app.icons.map((icon: { purpose: string }) => icon.purpose)).toEqual(
    expect.arrayContaining(["maskable", "any", "monochrome"]),
  );

  const shortcutIcons = app.shortcuts.flatMap(
    (shortcut: { icons: { src: string; sizes: string }[] }) => shortcut.icons,
  );

  expect(shortcutIcons).toHaveLength(3);

  const tabIcons = await page
    .locator('link[rel="apple-touch-icon"], link[rel="icon"][type="image/png"]')
    .evaluateAll((links: HTMLLinkElement[]) =>
      links.map((el) => ({ src: el.getAttribute("href")!, sizes: el.sizes.value })),
    );

  expect(tabIcons.map((icon) => icon.sizes)).toEqual(
    expect.arrayContaining(["16x16", "32x32", "48x48", "120x120", "152x152", "167x167", "180x180"]),
  );

  for (const { src, sizes } of [
    ...app.icons,
    ...app.screenshots,
    ...shortcutIcons,
    ...tabIcons,
    { src: "/social-preview.png", sizes: "1200x630" },
    { src: "/social-wide.png", sizes: "1200x600" },
    { src: "/social-square.png", sizes: "1080x1080" },
  ]) {
    const dimensions = await page.evaluate(async (path) => {
      const img = new Image();
      img.src = path;
      await img.decode();
      return img.naturalWidth + "x" + img.naturalHeight;
    }, src);

    if (sizes !== "any") expect(dimensions, src).toBe(sizes);
  }

  const icons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="mask-icon"]')
    .evaluateAll((nodes) => nodes.map((el) => el.getAttribute("href")!));

  expect(icons).toContain("/apple-touch-icon.png");
  expect(icons).toContain("/favicon.ico");
  expect(icons).toContain("/favicon.svg");

  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
    "content",
    /^https:\/\/.+\/social-wide\.png$/,
  );

  for (const src of icons) expect((await page.request.get(src)).ok()).toBe(true);

  expect(await page.locator('meta[property="og:image"]').getAttribute("content")).toMatch(
    /^https:\/\/.+social-preview.png$/,
  );

  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  const failed = await page.evaluate(
    async (items) => {
      const failures: string[] = [];

      for (const id of items)
        for (const folder of ["/spots/", "/spots/thumbs/"]) {
          const im = new Image();
          im.src = folder + id + ".webp";

          try {
            await im.decode();
          } catch {
            failures.push(im.src);
          }
        }

      return failures;
    },
    places.map((p) => p.id),
  );

  expect(failed).toEqual([]);
});

test("find a building by its class code or address and get walking directions", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(page.locator(".place-row")).toHaveCount(places.length);

  const search = page.getByRole("searchbox");
  await search.fill("SMTH");
  await expect(page.locator(".place-main")).toContainText("A.W. Smith Building");
  await search.fill("2104 Adelbert");
  await page.locator(".place-main").click();
  if (isMobile) await click(page, "View details and activity");
  await click(page, "View photo of Bingham Building");
  await expect(page.locator(".address-card")).toContainText("BING");
  await expect(page.locator(".address-card")).toContainText("2104 Adelbert Road");

  await expect(page.getByRole("link", { name: "CWRU map" })).toHaveAttribute(
    "href",
    "https://map.case.edu/?id=2244#!m/1046175",
  );

  const url = new URL(
    (await page.getByRole("link", { name: "Walking directions", exact: true }).getAttribute("href"))!,
  );

  expect(url.searchParams.get("destination")).toBe("2104 Adelbert Road, Cleveland, OH 44106");
  expect(url.searchParams.get("travelmode")).toBe("walking");
  await expect(page.locator(".full-photo")).toHaveAttribute("src", "/spots/bingham.webp");
});

test("tap a colored building when its label is hidden", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/");
  await expect(page.locator('.map-pin[data-place="ksl"]')).toBeVisible();

  const target = place("severance");
  const map = page.locator(".campus-map canvas");
  const { width, height } = (await map.boundingBox())!;

  const data = await (await page.request.get("/campus.json")).json();
  const roof = data.buildings.find(([id]: [number]) => id === target.building)[1];

  const camera = { width, height, x: -20, y: 50, angle: -0.48, tilt: 0.89, scale: width / 590 };
  const point = projection(camera).project(target.x, target.y, roof * 1.32);

  await expect(page.locator('.map-pin[data-place="severance"]')).toHaveCount(0);
  await map.click({ position: point });
  await expect(page.locator(".detail-name")).toContainText(target.name);
});

test("search by room, filter by floor and open a residence hall’s shared spaces", async ({ page }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox");
  await search.fill("Nord 204");
  await click(page, "View 6 floors at Nord Hall");

  await expect(page.locator(".room strong")).toHaveText([
    "Overall",
    "Basement",
    "1st floor",
    "2nd floor",
    "3rd floor",
    "4th floor",
    "5th floor",
  ]);

  await expect(page.locator(".room").nth(3)).toContainText("204");
  await click(page, "Back to places");
  await search.fill("dorm");
  await click(page, "Filter places");
  await click(page, "Floor details");
  await click(page, "Show places");
  await expect(page.locator(".place-row").filter({ hasText: "Norton House" })).toHaveCount(0);
  await click(page, "View 12 floors at Clarke Tower");
  await expect(page.locator(".space-note")).toContainText("shared spaces");
  await expect(page.locator(".room").last()).toContainText("11th floor");
});

test("home screen shortcuts open the intended view", async ({ page }) => {
  const manifest = await (await page.request.get("/site.webmanifest")).json();

  for (const [name, target] of [
    ["Find a quiet spot", "dialog"],
    ["Campus events", "Events"],
    ["Compare crowd trends", "Trends"],
  ] as const) {
    const shortcut = manifest.shortcuts.find((s: { name: string }) => s.name === name);

    await page.goto(shortcut.url);
    if (target === "dialog") await expect(page.getByRole("dialog")).toContainText("Find a quiet spot");
    else await expect(page.getByRole("button", { name: target, exact: true })).toHaveAttribute("aria-current", "page");
  }
});
