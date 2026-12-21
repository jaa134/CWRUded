import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const click = (page: Page, name: string) => button(page, name).click();

async function openLibrary(page: Page) {
  await page.getByRole("searchbox").fill("KSL");
  await click(page, "View 4 floors at Kelvin Smith Library");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();
});

test("the weekly heatmap follows floors, reports blackouts and fills a visit", async ({ page }) => {
  await openLibrary(page);
  await expect(page.locator(".usual")).toContainText("14 percentage points above typical");
  await expect(page.locator(".signal-pair")).toContainText("+8 pts");

  await page.locator(".room").last().click();
  await click(page, "Weekly heatmap");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Floor")).toHaveValue("3rd floor");
  await expect(dialog.locator(".heat-track")).toHaveCount(7);
  await expect(dialog.locator(".heat-track i")).toHaveCount(252);

  const saturday = dialog.getByRole("slider", { name: /Sat/ });
  await saturday.press("Home");
  await expect(saturday).toHaveAttribute("aria-valuetext", /6:00 AM · Closed/);
  await expect(dialog.getByRole("button", { name: "Plan a visit" })).toBeDisabled();
  await expect(dialog.locator(".weekly-access .chosen")).toContainText("9 AM – 9 PM");

  await saturday.press("End");
  await click(page, "Earlier half hour");
  await expect(dialog.locator(".heat-selection")).toContainText("11:00 PM");
  await saturday.locator("i").nth(29).click();
  await expect(dialog.locator(".heat-selection")).toContainText("8:30 PM");
  await expect(dialog.locator(".heat-selection")).toContainText("≈");
  await dialog.getByRole("button", { name: "Plan a visit" }).click();

  await expect(dialog.getByLabel("Floor")).toHaveValue("3rd floor");
  await expect(dialog.getByLabel("Start")).toHaveValue("20.5");
  await expect(dialog.getByRole("status")).toContainText("ends at closing");
  await dialog.getByLabel("Duration").selectOption({ label: "60 min" });
  await expect(button(page, "Add to My day")).toBeDisabled();
});

test("a midday closure changes the chart, warning and visit validation", async ({ page }) => {
  await click(page, "Trends");
  await click(page, "Weekly heatmap");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Place").selectOption("leutner");
  const wednesday = dialog.getByRole("slider", { name: /Wed/ });
  await wednesday.locator("i").nth(16).click();
  await click(page, "View in Trends");
  await expect(page.locator(".compare-field select").first()).toHaveValue("leutner");
  await page.locator(".summary").first().click();
  if (await button(page, "View details and activity").isVisible()) await click(page, "View details and activity");

  await expect(page.locator(".access-note")).toContainText("Closes in 30 min");
  await page.locator(".bars button").nth(17).click();
  await expect(page.locator(".access-note")).toContainText("Opens 4:30 PM");
  await expect(page.locator(".chart-heading")).toContainText("Closed");
  await click(page, "Plan a visit");
  await expect(button(page, "Add to My day")).toBeDisabled();
  await dialog.getByLabel("Start").selectOption({ label: "4:30 PM" });
  await expect(button(page, "Add to My day")).toBeEnabled();
});

test("nearby floor recommendations keep the arrival estimate with both maps", async ({ page }) => {
  await openLibrary(page);
  const first = page.locator(".nearby-row").first();
  await expect(first).toContainText("Thwing Center");
  await expect(first).toContainText("Basement");
  const estimate = await first.locator(".occupancy").innerText();

  await first.scrollIntoViewIfNeeded();
  const position = await page.locator(".detail-scroll").evaluate((el) => el.scrollTop);

  await first.locator(".nearby-walk").click();
  const path = page.locator(".walk-overlay polyline").first();
  await expect(path).toBeVisible();
  const projected = await path.getAttribute("points");
  await click(page, "2D");
  await expect(path).not.toHaveAttribute("points", projected!);
  await expect(page.locator(".walk-header")).toContainText("2 min");
  await expect(page.locator(".map-pin")).toHaveCount(0);

  if (await button(page, "Edit route").isVisible()) await click(page, "Edit route");
  await expect(page.locator(".walk-summary")).toContainText("Basement");
  await expect(page.locator(".walk-summary")).toContainText(estimate);
  await click(page, "Avoid stairs");
  await expect(page.locator(".walk-body")).toContainText("No connected path");
  await expect(path).toHaveCount(0);
  const showMap = button(page, "Show route on map");
  if (await showMap.isVisible()) await expect(showMap).toBeDisabled();

  await click(page, "Fastest");

  await click(page, "Reverse route");
  await expect(page.getByLabel("Walk from")).toHaveValue("thwing");
  await expect(page.getByLabel("Walk to")).toHaveValue("ksl");
  await expect(page.locator(".walk-summary")).not.toContainText("Basement");
  await click(page, "Close route");
  await expect(page.locator(".detail-name")).toContainText("Kelvin Smith Library");
  await expect(first).toBeInViewport();
  await expect.poll(() => page.locator(".detail-scroll").evaluate((el) => el.scrollTop)).toBeCloseTo(position, 0);
});

test("map layers change the directory, pin labels and colors together", async ({ page }) => {
  await click(page, "Map layers");
  await click(page, "Noise level");
  await click(page, "Printers");
  await click(page, "Show 13 places");
  await expect(page.locator(".place-row")).toHaveCount(13);
  await expect(page.locator(".legend")).toContainText("Medium");
  await expect(page.locator(".noise-badge").first()).toBeVisible();

  await click(page, "Map layers");
  await click(page, "Reset layers");
  await click(page, "Show 70 places");
  await expect(page.locator(".place-row")).toHaveCount(70);
  await expect(page.locator(".legend")).toContainText("Busy");

  await click(page, "Find a quiet spot");
  await page.getByRole("checkbox", { name: /Low noise/ }).check();
  await page.getByRole("dialog").getByRole("button", { name: "Fitness", exact: true }).click();
  await expect(page.locator(".match-list")).toContainText("DiSanto Field");
  await expect(page.locator(".match-list")).not.toContainText("Veale Center");
  await page.getByRole("checkbox", { name: /Low noise/ }).uncheck();
  await expect(page.locator(".match-list")).toContainText("Veale Center");
});

test("route editor, layer picker and heatmap support accessible navigation", async ({ page }) => {
  const scan = async () => {
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
    expect(violations.map((v) => [v.id, v.nodes[0]?.target])).toEqual([]);
  };

  await click(page, "Walking routes");
  if (await button(page, "Edit route").isVisible()) await click(page, "Edit route");
  await scan();

  await click(page, "Close route");
  await click(page, "Map layers");
  await scan();
  await click(page, "Close");

  await openLibrary(page);
  await click(page, "Weekly heatmap");
  await scan();
});
