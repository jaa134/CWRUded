import { expect, test, type Page } from "@playwright/test";

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

test("both maps and the selected floor use the same simulated clock", async ({ page, isMobile }) => {
  await page.goto("/");

  const library = page.locator('.map-pin[data-place="ksl"]');
  const time = page.getByRole("slider", { name: "Campus time" });
  await expect(library.locator(".pin-badge")).toHaveText("96%");

  await time.press("ArrowRight");
  await expect(page.locator(".time-value")).toContainText("Forecast");
  await expect(library).toHaveAccessibleName(/Forecast/);
  await expect(library.locator(".pin-badge")).toHaveText(/^≈\s\d+%$/);

  await click(page, "2D");
  await expect(library.locator(".pin-badge")).toHaveText(/^≈\s\d+%$/);

  await click(page, "Now");
  await expect(time).toHaveValue("12.5");
  await expect(library.locator(".pin-badge")).toHaveText("96%");

  await library.click();
  if (isMobile) await click(page, "View details and activity");
  await page.locator(".room").last().click();

  const bars = page.locator(".bars button");
  await expect(page.locator(".bars .now-marker")).toHaveText("Now");
  await expect(bars.nth(13)).toHaveAccessibleName(/12:30 PM · Now/);
  await expect(bars.nth(14)).toHaveAccessibleName(/1:00 PM · Forecast/);
  await expect(bars.nth(14).locator("span")).toHaveCSS("border-top-style", "dashed");

  await bars.nth(14).click();
  await expect(page.locator(".chart-heading")).toContainText("≈");
  await expect(page.locator(".room").last()).toContainText("≈");

  await bars.nth(12).click();
  await expect(page.locator(".chart-heading")).not.toContainText("≈");
  await expect(page.locator(".room").last()).not.toContainText("≈");
});

test("trends join at Now, with solid past days and dashed future days", async ({ page }) => {
  await page.goto("/");
  await click(page, "Trends");

  const plot = page.locator(".plot");
  const chart = plot.getByRole("img");
  const solid = plot.locator("path:not(.forecast)");
  const dashed = plot.locator("path.forecast");
  const marker = plot.locator(".now-marker");

  await expect(chart).toHaveAccessibleName(/Dashed forecasts after 12:30 PM/);
  await expect(marker).toHaveText("Now");
  await expect(solid).toHaveCount(3);
  await expect(dashed).toHaveCount(3);

  const ends = await solid.first().getAttribute("d");
  const starts = await dashed.first().getAttribute("d");
  expect(starts?.split(" ")[0]?.slice(1)).toEqual(ends?.split(" ").at(-1)?.slice(1));
  await expect(dashed.first()).toHaveAttribute("stroke-dasharray", "6 6");

  await page.getByRole("slider", { name: "Compare at time" }).press("ArrowRight");
  await expect(page.locator(".chart-title")).toContainText("Forecast");
  await expect(page.locator(".compare-field strong").first()).toHaveText(/^≈\s\d+%$/);

  await click(page, "Tue, Sep 15");
  await expect(chart).toHaveAccessibleName(/Earlier readings/);
  await expect(marker).toHaveCount(0);
  await expect(solid).toHaveCount(3);
  await expect(dashed).toHaveCount(0);

  await click(page, "Thu, Sep 17");
  await expect(chart).toHaveAccessibleName(/Forecast for the entire day/);
  await expect(marker).toHaveCount(0);
  await expect(solid).toHaveCount(0);
  await expect(dashed).toHaveCount(3);

  await click(page, "Explore");
  await expect(page.locator(".time-value")).toContainText("Forecast");
  await expect(page.locator(".now-tick")).toHaveCount(0);

  await click(page, "11:30 PM");
  await expect(page.locator(".map-pin.Closed").first()).not.toHaveAccessibleName(/Forecast|≈/);

  await click(page, "Reset");
  await expect(page.locator(".now-tick")).toBeVisible();
});
