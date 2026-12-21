import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const field = (page: Page, name: string) => page.getByRole("dialog").getByRole("combobox", { name, exact: true });

async function reloadCampus(page: Page) {
  await page.reload();
  await expect(page.locator(".map-pin").first()).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-pin").first()).toBeVisible();
});

test("a visit can end at closing time and reopens on its scheduled day", async ({ page }) => {
  await button(page, "My day").click();
  await button(page, "Plan a visit").click();
  await field(page, "Place").selectOption("ksl");
  await field(page, "Day").selectOption({ label: "Fri 18" });
  await field(page, "Start").selectOption({ label: "11:30 PM" });
  await field(page, "Duration").selectOption({ label: "45 min" });
  const add = button(page, "Add to My day");
  await expect(add).toBeDisabled();
  await expect(page.getByText(/Outside opening hours/)).toBeVisible();

  await field(page, "Duration").selectOption({ label: "30 min" });
  await expect(page.getByText(/Outside opening hours/)).toHaveCount(0);
  await add.click();
  const visit = page.locator(".plan-main");
  await expect(visit).toContainText("12:00 AM");

  await reloadCampus(page);
  await button(page, "My day").click();
  await expect(visit).toHaveCount(0);

  await page.getByRole("group", { name: "September 2026" }).getByRole("button", { name: "Fri, Sep 18" }).click();
  await visit.click();
  await expect(page.locator(".detail-name")).toContainText("Kelvin Smith Library");
  await expect(page.locator(".detail-name")).toContainText("11:30 PM · Forecast");
  await expect(page.locator(".date-button")).toHaveText("Fri, Sep 18");
});

test("break suggestions allow both walks before offering an event", async ({ page }) => {
  await button(page, "Plan a break").click();
  await field(page, "Start").selectOption({ label: "3:00 PM" });
  await field(page, "Duration").selectOption({ label: "60 min" });
  const workshop = page.getByRole("dialog").getByRole("button", { name: /Study skills workshop/ });
  // The workshop takes the entire hour. There is no time to walk to Nord.
  await expect(field(page, "Next stop")).toHaveValue("nord");
  await expect(workshop).toHaveCount(0);

  await field(page, "Next stop").selectOption("ksl");
  await workshop.click();
  await expect(page.getByRole("dialog")).toContainText("Kelvin Smith Library · 2nd floor");

  await button(page, "Add to My day").click();
  await expect(page.locator(".plan-main")).toContainText("Study skills workshop");

  await reloadCampus(page);
  await page.getByRole("navigation").getByRole("button", { name: "Events" }).click();
  const event = page.locator(".event-row").filter({ hasText: "Study skills workshop" });
  await expect(event.locator('[aria-label="In My day"]')).toBeVisible();
  await event.click();
  await button(page, "Remove from My day").click();
  await expect(page.getByRole("heading", { name: "Your day is open" })).toBeVisible();
});

test("saved comparisons keep bookmark order, enforce the limit and prevent duplicates", async ({ page, isMobile }) => {
  if (isMobile) await button(page, "Expand list").click();

  for (const name of ["Thwing Center", "Kelvin Smith Library", "Veale Center", "Nord Hall"]) {
    await button(page, "Save " + name).click();
  }

  await reloadCampus(page);
  await button(page, "Saved").click();
  await expect(page.locator(".place-row")).toHaveCount(4);

  await button(page, "Compare first three").click();
  const choices = page.getByRole("combobox");
  await expect(choices).toHaveCount(3);
  await expect(choices.nth(0)).toHaveValue("thwing");
  await expect(choices.nth(1)).toHaveValue("ksl");
  await expect(choices.nth(2)).toHaveValue("veale");
  await expect(button(page, "Add place")).toHaveCount(0);
  await expect(choices.first().locator('option[value="ksl"]')).toBeDisabled();

  await button(page, "Remove Kelvin Smith Library").click();
  await expect(choices.first().locator('option[value="ksl"]')).toBeEnabled();
  await choices.first().selectOption("nord");
  await expect(page.locator(".summary").first()).toContainText("Nord Hall");

  await button(page, "Use saved places").click();
  await expect(choices.first()).toHaveValue("thwing");
  await expect(page.locator(".series")).toHaveCount(3);
});

test("a future event filter follows the chosen time and resets on the demo day", async ({ page }) => {
  const timeline = page.getByRole("slider", { name: "Campus time" });
  for (let step = 0; step < 5; step++) await timeline.press("ArrowRight");
  await expect(timeline).toHaveAttribute("aria-valuetext", "3:00 PM forecast");

  await button(page, "Events").click();
  await button(page, "At 3:00 PM").click();
  const titles = page.locator(".event-row .event-name strong");
  await expect(titles).toHaveText(["3D printing workshop", "Study skills workshop"]);

  await button(page, "Thu, Sep 17").click();
  await expect(titles).toHaveText(["Watercolor afternoon"]);

  await button(page, "About demo data").click();
  await button(page, "Reset demo day and time").click();
  await expect(button(page, "Happening now · 12:30 PM")).toHaveAttribute("aria-pressed", "true");
  await expect(titles).toHaveText(["Research & writing clinic", "Student club showcase"]);
});
