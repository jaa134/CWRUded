import { expect, test, type Page } from "@playwright/test";

function button(page: Page, name: string) {
  return page.getByRole("button", { name, exact: true });
}

async function checkVisit(page: Page) {
  const visit = button(page, "Plan a visit");
  await expect(visit).toBeVisible();

  await page.evaluate(() => document.fonts.ready);

  const geometry = await visit.evaluate((el) => {
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const lines = new Set<number>();

    for (let node = text.nextNode(); node; node = text.nextNode()) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      for (const r of Array.from(range.getClientRects())) lines.add(Math.round(r.top));
    }

    const b = el.getBoundingClientRect();
    const parent = el.parentElement!.getBoundingClientRect();

    return {
      lines: lines.size,
      fits:
        el.scrollWidth <= el.clientWidth + 1 &&
        b.right <= Math.min(parent.right, window.innerWidth) + 1 &&
        b.left >= parent.left - 1,
    };
  });

  expect(geometry).toEqual({ lines: 1, fits: true });
}

test("Plan a visit stays on a single line on My day and place details", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  await button(page, "My day").click();

  for (const width of [320, 375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await checkVisit(page);
    const actions = page.locator(".page-title .spot-actions button");
    const boxes = await actions.evaluateAll((nodes) => nodes.map((n) => n.getBoundingClientRect()));
    expect(boxes).toHaveLength(2);
    expect(boxes[0]!.height).toBe(boxes[1]!.height);
    expect(boxes[0]!.top).toBe(boxes[1]!.top);
  }

  await button(page, "Explore").click();
  await page.locator(".place-main").first().click();
  await checkVisit(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await button(page, "View details and activity").click();
  await checkVisit(page);
  await button(page, "Plan a visit").click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("theme follows the system until overridden, survives reload and updates both maps", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });

  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  const root = page.locator("html");
  const canvas = page.locator("canvas");

  const brightness = () =>
    canvas.evaluate((node) => {
      const el = node as HTMLCanvasElement;
      const buffer = el.getContext("2d")!.getImageData(0, 0, el.width, el.height).data;

      let sum = 0;
      let count = 0;

      for (let i = 0; i < buffer.length; i += 4 * 233) {
        if (buffer[i + 3]) {
          sum += buffer[i + 1]!;
          count++;
        }
      }

      return count ? sum / count : NaN;
    });

  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect.poll(brightness).toBeLessThan(140);
  await page.emulateMedia({ colorScheme: "light" });
  await expect(root).toHaveAttribute("data-theme", "light");
  await expect.poll(brightness).toBeGreaterThan(160);

  await button(page, "2D").click();

  await button(page, "Switch to dark mode").click();
  await expect.poll(brightness).toBeLessThan(140);
  await expect(button(page, "2D")).toHaveAttribute("aria-pressed", "true");

  await page.reload();
  await expect(button(page, "Switch to light mode")).toBeVisible();
  await expect(root).toHaveAttribute("data-theme", "dark");

  await button(page, "My day").click();
  await button(page, "Switch to light mode").click();
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveAttribute("data-theme", "light");

  await page.reload();
  await expect(root).toHaveAttribute("data-theme", "light");
});

async function checkMap(page: Page) {
  const result = await page.locator(".campus-map").evaluate(async (map) => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const viewport = map.getBoundingClientRect();

    const nodes = Array.from(
      map.querySelectorAll<HTMLElement>(".legend, .map-tools, .map-toolbar, .time-bar, .source, .pin-badge, .pin-name"),
    );

    const drawer = document.querySelector<HTMLElement>(".drawer");
    if (drawer) nodes.push(drawer);

    const boxes = nodes.map((el) => ({
      el,
      name: (el.closest<HTMLElement>(".map-pin")?.dataset.place ?? "control") + " " + el.className,
      rect: el.getBoundingClientRect(),
    }));

    const problems: string[] = [];

    for (const [i, { rect, name, el }] of boxes.entries()) {
      for (const other of boxes.slice(i + 1)) {
        const b = other.rect;
        if (rect.left < b.right && rect.right > b.left && rect.top < b.bottom && rect.bottom > b.top)
          problems.push(name + " overlaps " + other.name);
      }

      const pin = el.closest(".map-pin");
      if (!pin) continue;
      if (
        rect.left < viewport.left ||
        rect.right > viewport.right ||
        rect.top < viewport.top ||
        rect.bottom > viewport.bottom
      )
        problems.push(name + " is clipped");
      if (el.scrollWidth > el.clientWidth + 1) problems.push(name + " overflows");
      const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
      if (hit?.closest(".map-pin") !== pin) problems.push(name + " is blocked");
    }

    return { problems, badges: map.querySelectorAll(".pin-badge").length };
  });

  expect(result.problems).toEqual([]);
  expect(result.badges).toBeGreaterThan(0);
}

test("names, markers and controls have separate tap targets on both maps", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  for (const [width, height] of [
    [1440, 900],
    [768, 900],
    [1024, 768],
    [390, 844],
    [320, 620],
    [320, 480],
    [320, 320],
    [412, 380],
    [480, 320],
    [568, 320],
    [844, 390],
    [960, 480],
    [1024, 768],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });

    for (const mode of ["3D", "2D"]) {
      await button(page, mode).click();
      await checkMap(page);
    }
  }
});

test("markers remain selectable during map navigation, time changes and dense views", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('.map-pin[data-place="ksl"] .pin-name')).toBeVisible();
  await expect(page.locator(".leader")).toHaveCount(0);

  const map = page.locator(".campus-map canvas");

  const centers = () =>
    page.locator(".map-pin").evaluateAll((nodes) =>
      nodes.map((n) => {
        const b = n.getBoundingClientRect();
        return [n.getAttribute("data-place"), b.x + b.width / 2, b.y + b.height / 2];
      }),
    );

  await checkMap(page);
  const initial = await centers();

  await button(page, "11:30 PM").click();
  await expect(page.locator(".map-pin.Closed").first()).toBeVisible();
  await checkMap(page);
  expect(await centers()).toEqual(initial);

  await button(page, "Reset").click();
  await button(page, "Zoom out").click();
  await button(page, "Rotate right").click();
  await checkMap(page);

  await map.press("ArrowLeft");
  await checkMap(page);

  await button(page, "Switch to dark mode").click();
  for (let i = 0; i < 4; i++) await map.press("-");
  await checkMap(page);

  await button(page, "2D").click();
  await checkMap(page);

  const compact = page.locator('.map-pin[data-size="icon"]').first();
  const id = await compact.getAttribute("data-place");
  await compact.click();
  await expect(page.locator(".map-pin.focused")).toHaveAttribute("data-place", id!);
  await expect(page.locator(".map-pin.focused .pin-name")).toBeVisible();
  await checkMap(page);

  await button(page, "Zoom in").click();
  await checkMap(page);
});

test("on a small screen the directory remembers its position and makes every activity visible", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });

  await page.goto("/");
  await button(page, "Expand list").click();
  const categories = page.locator(".categories");
  await expect(categories.locator("button")).toHaveCount(7);
  expect(await categories.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  await button(page, "Housing").click();
  const target = button(page, "View 4 floors at Taplin House");
  await target.scrollIntoViewIfNeeded();
  const list = page.locator(".row-scroll");
  const offset = await list.evaluate((el) => el.scrollTop);
  expect(offset).toBeGreaterThan(0);
  await target.click();
  await expect(page.locator(".detail-name")).toContainText("Taplin House");

  await button(page, "Back to places").click();
  await expect(target).toBeInViewport();
  await expect.poll(() => list.evaluate((el) => el.scrollTop)).toBe(offset);
  await expect(button(page, "Housing")).toHaveAttribute("aria-pressed", "true");
});

test("jump from preferences to quiet matches and back without losing filters", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });

  await page.goto("/");
  await button(page, "Find a quiet spot").click();
  await button(page, "Outlets").click();
  await button(page, "View matching places").click();
  await expect(page.locator(".match").first()).toBeInViewport();

  await button(page, "Edit preferences").click();
  await expect(button(page, "Outlets")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("dialog .field").first()).toBeInViewport();
});
