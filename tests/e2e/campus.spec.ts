import { test, expect, type Page } from "@playwright/test";

const button = (p: Page, name: string) => p.getByRole("button", { name, exact: true });

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => {
    throw e;
  });

  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();
  await expect(page.locator(".map-error")).toHaveCount(0);
});

test("campus map, timeline and details", async ({ page, isMobile }) => {
  await button(page, "2D").click();
  await expect(button(page, "2D")).toHaveAttribute("aria-pressed", "true");

  await button(page, "3D").click();
  await button(page, "Rotate right").click();
  await button(page, "Zoom in").click();
  await button(page, "Reset map view").click();

  await button(page, "Play timeline").click();
  await expect(button(page, "Reset")).toBeVisible();

  await button(page, "Pause timeline").click();
  await button(page, "Reset").click();

  await page.locator(".map-pin").filter({ hasText: "Kelvin Smith Library" }).click();
  if (isMobile) await button(page, "View details and activity").click();
  await expect(page.locator(".room")).toHaveCount(5);
  await expect(page.getByText(/adds 14/)).toBeVisible();

  await button(page, "Save Kelvin Smith Library").click();

  await page.reload();
  await button(page, "Saved").click();
  await expect(page.locator(".place-row")).toHaveCount(1);

  await button(page, "Compare places").click();
  await expect(page.locator(".plot .series")).toHaveCount(1);

  await button(page, "Add place").click();
  await expect(page.locator(".plot .series")).toHaveCount(2);

  await page.getByLabel("Compare at time").press("ArrowRight");
  await expect(page.locator(".chart-title")).toContainText("1:00 PM");
});

test("quiet spot, break, schedule persistence and conflicts", async ({ page }) => {
  await button(page, "Find a quiet spot").click();
  await button(page, "Outlets").click();
  await expect(page.locator(".match-list")).not.toContainText("Wade Lagoon");

  await button(page, "Plan visit to Thwing Center").click();
  await expect(page.locator(".plan-row")).toHaveCount(1);

  await button(page, "Explore").click();
  await button(page, "Plan a break").click();
  await expect(page.locator(".match").first()).toContainText("Est. walk");

  await page.locator(".match .secondary").first().click();
  await expect(page.locator(".overlap")).toHaveCount(2);

  await page.reload();
  await button(page, "My day").click();
  await expect(page.locator(".plan-row")).toHaveCount(2);

  await page.locator(".plan-row .icon-btn").first().click();
  await expect(page.locator(".overlap")).toHaveCount(0);
});

test("browse events by time, venue and calendar, add event and jump to venue", async ({ page }) => {
  await button(page, "Events").click();
  await button(page, "Happening now · 12:30 PM").click();
  await expect(page.locator(".event-row")).toHaveCount(2);

  await button(page, "Location").click();
  await page.locator(".field select").selectOption("thwing");
  await expect(page.locator(".event-row").first()).toContainText("Board game night");

  await button(page, "Calendar").click();
  await page.locator(".calendar-day").first().click();
  await page.locator(".event-row").first().click();
  await button(page, "Add to My day").click();
  await page.locator(".plan-main").first().click();
  await button(page, "See on map at 9:00 AM").click();
  await expect(page.locator(".detail-name")).toContainText("Crawford Hall");
  await expect(page.locator(".time-value")).toContainText("9:00 AM");
});

test("discovery, filters and visit editor", async ({ page, isMobile }) => {
  await page.getByRole("searchbox").fill("ksl");
  await expect(page.locator(".place-row")).toHaveCount(1);

  await button(page, "Clear search").click();
  await button(page, "Filter places").click();
  await button(page, "Quiet only").click();
  await button(page, "Show places").click();
  await expect(page.locator(".place-row.Busy")).toHaveCount(0);

  await page.locator(".place-main").first().click();
  if (isMobile) await button(page, "View details and activity").click();
  await button(page, "Plan a visit").click();
  await page.locator("dialog input").fill("Meet a classmate");
  await button(page, "Add to My day").click();
  await expect(page.locator(".plan-main")).toContainText("Meet a classmate");
});

test("change the demo date and return to Wednesday", async ({ page }) => {
  await button(page, "Wed, Sep 16").click();
  await button(page, "Saturday, September 19").click();
  await expect(button(page, "Sat, Sep 19")).toBeVisible();

  await button(page, "Reset").click();
  await expect(button(page, "Wed, Sep 16")).toBeVisible();
});

test("a suggested floor and a manual visit share one schedule entry", async ({ page, isMobile }) => {
  await button(page, "Find a quiet spot").click();
  await page.getByRole("combobox", { name: "Start" }).selectOption({ label: "10:00 AM" });
  await button(page, "Plan visit to Kelvin Smith Library").click();
  await expect(page.locator(".plan-main")).toContainText("3rd floor");

  await page.locator(".plan-main").click();
  if (isMobile) await button(page, "View details and activity").click();
  await button(page, "Plan a visit").click();
  await expect(button(page, "Remove from My day")).toBeVisible();
  await expect(page.locator(".notice")).toHaveCount(0);

  await page.getByRole("combobox", { name: "Floor" }).selectOption({ label: "Overall" });
  await expect(button(page, "Add to My day")).toBeVisible();
  await expect(page.locator(".notice")).toContainText("Overlaps");
});

test("choosing a chart time stops playback", async ({ page, isMobile }) => {
  await page.locator('.map-pin[data-place="ksl"]').click();

  await button(page, "Play timeline").click();
  if (isMobile) await button(page, "View details and activity").click();
  await page.locator(".bars button").first().click();
  await expect(page.locator(".chart-heading")).toContainText("6:00 AM");

  if (isMobile) await button(page, "Show map").click();
  await expect(button(page, "Play timeline")).toBeVisible();
  await expect(page.locator(".time-value")).toContainText("6:00 AM");
});

test("a fresh bookmark survives a malformed browser record", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("cwruded-v1", "{broken"));

  await page.reload();
  await page.locator('.map-pin[data-place="ksl"]').click();
  await button(page, "Save Kelvin Smith Library").click();
  await expect(button(page, "Unsave Kelvin Smith Library")).toBeVisible();
  await expect(page.locator(".storage-note")).toHaveCount(0);

  await page.reload();
  await button(page, "Saved").click();
  await expect(page.locator(".place-row")).toContainText("Kelvin Smith Library");
});

test("small screens keep planning and map controls reachable", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 620 });
  for (const label of ["Find a quiet spot", "Plan a break", "2D", "3D"])
    await expect(button(page, label)).toBeInViewport();

  await button(page, "Find a quiet spot").click();
  await expect(page.getByRole("dialog")).toBeVisible();

  await button(page, "Close").click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
