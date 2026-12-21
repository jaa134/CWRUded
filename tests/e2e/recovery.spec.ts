import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("an incomplete campus file can be retried and a good drawing is reused on return", async ({ page }) => {
  let requests = 0;

  await page.route("**/campus.json", (route) => {
    requests++;
    if (requests === 1) return route.fulfill({ json: { layers: {}, buildings: [], roads: null } });
    return route.continue();
  });

  await page.goto("/");
  await expect(page.getByText(/Campus drawing unavailable/)).toBeVisible();

  const initialSize = page.viewportSize()!;

  for (const size of [
    initialSize,
    { width: 320, height: 480 },
    { width: 480, height: 320 },
    { width: 360, height: 320 },
  ]) {
    await page.setViewportSize(size);
    const retry = button(page, "Retry map");
    await expect(retry).toBeInViewport({ ratio: 0.99 });
    const retryBox = (await retry.boundingBox())!;
    const timeline = (await page.locator(".time-bar").boundingBox())!;

    expect(retryBox.y + retryBox.height).toBeLessThan(timeline.y);
  }

  await button(page, "Retry map").click();
  await page.setViewportSize(initialSize);
  const library = page.locator('.map-pin[data-place="ksl"]');
  await expect(library).toBeVisible();
  await expect(button(page, "Retry map")).toHaveCount(0);

  await button(page, "Trends").click();
  await expect(page.getByRole("heading", { name: "Crowd trends" })).toBeVisible();

  await button(page, "Explore").click();
  await expect(library).toBeVisible();
  expect(requests).toBe(2);
});

test("a failed photo still shows the address and walking directions", async ({ page }) => {
  await page.route("**/spots/ksl.webp", (route) => route.fulfill({ status: 404 }));

  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  await page.getByRole("searchbox").fill("KSL");
  await button(page, "View 4 floors at Kelvin Smith Library").click();
  await button(page, "View photo of Kelvin Smith Library").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Photo unavailable");
  await expect(dialog).toContainText("11055 Euclid");
  await expect(dialog.getByRole("link", { name: "Walking directions" })).toHaveAttribute("href", /destination=/);

  await button(page, "Close").click();
  await expect(page.locator(".detail-name")).toContainText("Kelvin Smith Library");
});

test("a temporary write failure preserves changes in memory and retries on the next bookmark", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  await page.evaluate(() => {
    const original = Storage.prototype.setItem;

    Storage.prototype.setItem = function (key, value) {
      if (key !== "cwruded-v1") return original.call(this, key, value);
      Storage.prototype.setItem = original;
      throw new DOMException("Out of space", "QuotaExceededError");
    };
  });

  if (isMobile) await button(page, "Expand list").click();
  await button(page, "Save Kelvin Smith Library").click();
  await expect(page.getByText(/Storage unavailable/)).toBeVisible();

  await button(page, "Save Thwing Center").click();
  await expect(page.getByText(/Storage unavailable/)).toHaveCount(0);

  await page.reload();
  await expect(page.locator(".map-pin").first()).toBeVisible();

  await button(page, "Saved").click();
  await expect(page.locator(".place-row")).toHaveCount(2);
});

test("a tab that fails to download leaves navigation and saved places available", async ({ page }) => {
  await page.goto("/");
  const library = page.locator('.map-pin[data-place="ksl"]');
  await library.click();
  await button(page, "Save Kelvin Smith Library").click();
  await page.route("**/_nuxt/*.js", (route) => route.abort());
  await button(page, "Trends").click();
  await expect(page.getByRole("alert")).toContainText("This view couldn’t load");

  await button(page, "Back to Explore").click();
  await library.click();
  await expect(button(page, "Unsave Kelvin Smith Library")).toBeVisible();
});
