import { expect, test, type Page } from "@playwright/test";
import { places } from "../../app/data/places";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });

test("clearing filters after zero results restores both the list and map", async ({ page, isMobile }) => {
  await page.goto("/");
  const search = page.getByRole("searchbox");
  const library = page.locator('.map-pin[data-place="ksl"]');
  await expect(library).toBeVisible();
  await search.fill("KSL");
  await expect(page.locator(".place-row")).toHaveCount(1);

  await button(page, "Filter places").click();
  await button(page, "Quiet only").click();
  await button(page, "Show places").click();
  await expect(page.getByRole("heading", { name: "No places match" })).toBeVisible();
  await expect(page.locator(".map-pin")).toHaveCount(0);

  await button(page, "Clear filters").click();
  await expect(search).toHaveValue("");
  await expect(page.locator(".place-row")).toHaveCount(places.length);

  if (isMobile) await button(page, "Collapse list").click();
  await expect(library).toHaveAccessibleName(/Busy 96%/);
  await library.click();
  await expect(page.locator(".detail-name")).toContainText("Kelvin Smith Library");
});

test("a missing campus drawing leaves search, floors and visit planning usable", async ({ page }) => {
  await page.route("**/campus.json", (route) => route.fulfill({ status: 503 }));

  await page.goto("/");
  await expect(page.getByText(/Campus drawing unavailable/)).toBeVisible();

  await page.getByRole("searchbox").fill("KSL");
  await button(page, "View 4 floors at Kelvin Smith Library").click();
  await page.getByRole("button", { name: /^Basement/ }).click();
  await button(page, "Plan a visit").click();
  await button(page, "Add to My day").click();
  await expect(page.locator(".plan-main")).toContainText("Kelvin Smith Library · Basement");
});

test("bookmarks work in memory when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage disabled", "SecurityError");
      },
    });
  });

  await page.goto("/");
  await expect(page.getByText("Storage unavailable. Changes last until you reload.")).toBeVisible();

  const warning = (await page.locator(".storage-note").boundingBox())!;
  const drawer = (await page.locator(".drawer").boundingBox())!;
  expect(drawer.y + drawer.height).toBeLessThanOrEqual(warning.y + 0.5);

  await page.locator('.map-pin[data-place="ksl"]').click();
  await button(page, "Save Kelvin Smith Library").click();
  await button(page, "Saved").click();
  await expect(page.locator(".place-row")).toContainText("Kelvin Smith Library");

  await page.reload();
  await expect(page.getByText(/Storage unavailable/)).toBeVisible();

  await button(page, "Saved").click();
  await expect(page.getByRole("heading", { name: "Save your go-to spots" })).toBeVisible();
});

test("Escape closes only the active layer and returns focus to the photo button", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();

  await page.getByRole("searchbox").fill("KSL");
  await button(page, "View 4 floors at Kelvin Smith Library").click();
  const photo = button(page, "View photo of Kelvin Smith Library");
  await photo.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(photo).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("searchbox")).toHaveValue("KSL");
  await expect(page.locator(".place-row")).toHaveCount(1);
});

test("every place has a decodable photo and thumbnail in the static build", async ({ page }) => {
  await page.goto("/");

  const failures = await page.evaluate(
    async (ids) => {
      const missing: string[] = [];

      for (const id of ids) {
        for (const folder of ["/spots/", "/spots/thumbs/"]) {
          const image = new Image();
          image.src = folder + id + ".webp";

          try {
            await image.decode();
          } catch {
            missing.push(image.src);
          }
        }
      }

      return missing;
    },
    places.map((place) => place.id),
  );

  expect(failures).toEqual([]);
});
