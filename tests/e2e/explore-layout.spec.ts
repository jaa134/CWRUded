import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
});

async function headerLayout(page: Page) {
  return page.locator(".masthead button, .date-button svg").evaluateAll((elements) =>
    elements.map((element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    }),
  );
}

test("all seven dates leave the header controls in place", async ({ page }) => {
  for (const size of [page.viewportSize()!, { width: 320, height: 480 }, { width: 480, height: 320 }]) {
    await page.setViewportSize(size);
    const before = await headerLayout(page);

    for (const index of [4, 0, 1, 3, 5, 6, 2]) {
      await page.locator(".date-button").click();
      await page.locator(".day-choice").nth(index).click();
      await expect(page.locator(".date-button")).toContainText("Sep " + (14 + index));

      expect(await headerLayout(page)).toEqual(before);

      expect(
        await page.locator(".date-button span").evaluate((label) => label.scrollWidth <= label.clientWidth + 1),
      ).toBe(true);
    }
  }
});

test("route selects keep a usable arrow inset even with long place names", async ({ page }) => {
  await button(page, "Walking routes").click();
  if (await button(page, "Edit route").isVisible()) await button(page, "Edit route").click();

  const from = page.getByLabel("Walk from");
  const to = page.getByLabel("Walk to");
  await from.selectOption("samson");
  await to.selectOption("jones");

  for (const size of [page.viewportSize()!, { width: 320, height: 480 }, { width: 480, height: 320 }]) {
    await page.setViewportSize(size);
    if (await button(page, "Edit route").isVisible()) await button(page, "Edit route").click();

    const fields = await page.locator(".walk-fields select").evaluateAll((selects) =>
      selects.map((select) => {
        const shell = select.parentElement!;
        const arrow = getComputedStyle(shell, "::after");
        const field = getComputedStyle(select);

        return {
          inset: parseFloat(arrow.right),
          reserved: parseFloat(field.paddingRight),
          hitTarget: arrow.pointerEvents,
          nativeArrow: field.appearance,
          clipped: select.getBoundingClientRect().right > shell.getBoundingClientRect().right + 1,
        };
      }),
    );

    expect(fields).toHaveLength(2);

    for (const field of fields) {
      expect(field.inset).toBeGreaterThanOrEqual(12);
      expect(field.reserved).toBeGreaterThanOrEqual(field.inset + 18);
      expect(field.hitTarget).toBe("none");
      expect(field.nativeArrow).toBe("none");
      expect(field.clipped).toBe(false);
    }
  }

  await button(page, "Reverse route").click();
  await expect(from).toHaveValue("jones");
  await expect(to).toHaveValue("samson");
});

async function markersClear(page: Page) {
  return page.locator(".campus-map").evaluate((map) => {
    const frame = map.getBoundingClientRect();

    const controls = Array.from(document.querySelectorAll(".map-tools, .map-toolbar, .time-bar, .drawer"), (el) =>
      el.getBoundingClientRect(),
    );

    const points = Array.from(map.querySelectorAll(".walk-overlay circle"), (el) => el.getBoundingClientRect());

    const overlaps = (a: DOMRect, b: DOMRect) =>
      a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    if (points.length !== 2) return false;

    // Circles on a diagonal can have overlapping bounding boxes while both labels are clear.
    const [start, end] = points as [DOMRect, DOMRect];
    const separation = Math.hypot(start.x - end.x, start.y - end.y);
    if (separation < (start.width + end.width) / 2 + 3) return false;

    return points.every(
      (point) =>
        point.left >= frame.left &&
        point.right <= frame.right &&
        point.top >= frame.top &&
        point.bottom <= frame.bottom &&
        controls.every((control) => !overlaps(point, control)),
    );
  });
}

test("short and cross-campus walks keep both markers clear of controls in 2D and 3D", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 320 });
  await button(page, "Walking routes").click();

  for (const [origin, destination] of [
    ["nord", "olin"],
    ["samson", "jones"],
  ] as const) {
    await page.getByLabel("Walk from").selectOption("ksl");
    await page.getByLabel("Walk to").selectOption(destination);
    await page.getByLabel("Walk from").selectOption(origin);

    for (const mode of ["2D", "3D"]) {
      await button(page, mode).click();
      await expect.poll(() => markersClear(page)).toBe(true);
      await button(page, "Zoom out").click();
      await expect.poll(() => markersClear(page)).toBe(true);
    }
  }
});

test("a shallow phone keeps the route, directory and forecast header usable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 320 });
  await button(page, "Wed, Sep 16").click();
  await button(page, "Saturday, September 19").click();
  await button(page, "Walking routes").click();

  await expect.poll(() => markersClear(page)).toBe(true);
  await button(page, "2D").click();
  await expect.poll(() => markersClear(page)).toBe(true);
  await button(page, "Close route").click();

  await button(page, "Expand list").click();
  await page.locator(".place-main").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".place-main").last()).toBeInViewport();
  await expect(button(page, "Collapse list")).toBeInViewport();

  await page.getByRole("searchbox").fill("KSL");
  await page.locator(".place-main").first().click();
  const status = page.locator(".detail-name .occupancy");
  await expect(status).toContainText("≈");
  expect((await status.boundingBox())!.height).toBeLessThan(22);
  await button(page, "View details and activity").click();
  await expect(page.locator(".usual")).toContainText("Forecast");
});

test("landscape floor links have separate tap targets from bookmarks and crowd readings", async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 320 });
  const links = page.locator(".spaces-link");
  await expect(links.first()).toBeVisible();

  const collisions = await links.evaluateAll((items) =>
    items.flatMap((link) => {
      const row = link.closest(".place-row")!;
      const floor = link.getBoundingClientRect();
      const controls = row.querySelectorAll(".save-button,.row-type > span,.occupancy > *");

      return Array.from(controls)
        .filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width && box.right > floor.left && box.bottom > floor.top;
        })
        .map(() => link.getAttribute("aria-label"));
    }),
  );

  expect(collisions).toEqual([]);
  await button(page, "View 4 floors at Kelvin Smith Library").click();
  await expect(page.locator(".room")).toHaveCount(5);
});

test("Now preserves the crowd color while hovering, dragging and stepping to a different block", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await button(page, "Trends").click();
  await button(page, "Weekly heatmap").click();

  const dialog = page.getByRole("dialog");
  const now = dialog.locator(".heat-track .now");
  const sample = dialog.locator(".sample-now");
  const row = dialog.getByRole("slider", { name: /Wed/ });

  await expect(now).toHaveCount(1);
  await expect(sample).toBeInViewport({ ratio: 1 });

  const marker = await sample.evaluate((el) => getComputedStyle(el, "::after").backgroundColor);

  for (const [place, status] of [
    ["thwing", "Quiet"],
    ["nord", "Moderate"],
    ["ksl", "Busy"],
  ] as const) {
    await dialog.getByLabel("Place").selectOption(place);
    await expect(now).toHaveClass(new RegExp(status));

    // Compare the fill with another half hour at the same occupancy intensity.
    const strength = await now.evaluate((el) => el.style.getPropertyValue("--strength"));

    const fill = await dialog.locator(`.heat-track i.${status}:not(.now)`).evaluateAll((cells, intensity) => {
      const match = cells.find((cell) => (cell as HTMLElement).style.getPropertyValue("--strength") === intensity);
      return match && getComputedStyle(match).backgroundColor;
    }, strength);

    expect(fill).toBeTruthy();
    await expect(now).toHaveCSS("background-color", fill!);

    const dot = await now.evaluate((el) => {
      const style = getComputedStyle(el, "::after");
      return { color: style.backgroundColor, width: style.width, height: style.height };
    });

    expect(dot.color).toBe(marker);
    expect(dot.width).toEqual(dot.height);
    expect(parseFloat(dot.width)).toBeGreaterThanOrEqual(4);
  }

  const fill = await now.evaluate((el) => getComputedStyle(el).backgroundColor);

  await row.press("ArrowRight");
  await expect(row).toHaveAttribute("aria-valuetext", /1:00 PM · Forecast/);
  await row.locator("i").nth(15).hover();
  await expect(now).toHaveCSS("background-color", fill);
  await expect(now).not.toHaveClass(/active/);
  await expect(row.locator(".active")).toHaveCSS("outline-style", "solid");

  const box = (await row.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 5, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 2, y, { steps: 6 });
  await page.mouse.up();

  await expect(row).toHaveAttribute("aria-valuetext", /11:30 PM/);
  await expect(dialog.locator(".heat-selection")).toContainText("11:30 PM");
  await expect(now).toHaveCSS("background-color", fill);

  await page.setViewportSize({ width: 480, height: 320 });
  await dialog.locator(".weekly-access button").last().click();
  await expect(dialog.locator(".tool-footer")).toBeInViewport({ ratio: 0.99 });
  await expect(dialog.locator(".modal-head")).toBeInViewport({ ratio: 0.99 });
});

test("a long layer name leaves room for the count and sort on a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await button(page, "Map layers").click();

  const dialog = page.getByRole("dialog");
  await button(page, "Water fountains").click();
  await expect(dialog.locator(".tool-footer")).toBeInViewport({ ratio: 0.99 });
  await button(page, "Show 16 places").click();
  await button(page, "Expand list").click();

  const tag = page.getByRole("button", { name: /Edit map layers · Water fountains/ });
  await expect(tag).toBeVisible();

  const count = (await page.locator(".result-count").boundingBox())!;
  const badge = (await tag.boundingBox())!;
  const sort = (await page.locator(".sort").boundingBox())!;

  expect(count.x + count.width).toBeLessThan(badge.x);
  expect(badge.x + badge.width).toBeLessThan(sort.x);
  expect(count.height).toBeLessThan(30);
  expect(badge.height).toBeLessThan(34);
});

test("clearing a conflicting search is deferred until the layers are applied", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 750 });
  const search = page.getByRole("searchbox");
  await search.fill("ksl");

  for (const apply of [false, true]) {
    await button(page, "Map layers").click();
    await button(page, "Parking nearby").click();
    await expect(button(page, "Show 0 places")).toBeDisabled();
    await button(page, "Clear search filters").click();
    await button(page, apply ? "Show 13 places" : "Close").click();

    await expect(search).toHaveValue(apply ? "" : "ksl");
    await expect(page.locator(".place-row")).toHaveCount(apply ? 13 : 1);
  }
});
