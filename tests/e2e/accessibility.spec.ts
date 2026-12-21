import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

for (const scheme of ["light", "dark"] as const) {
  test(scheme + " appearance accessibility checks", async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });

    await page.goto("/");
    await expect(page.locator(".map-pin").first()).toBeVisible();

    const scan = async () => {
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
      expect(violations.map((v) => [v.id, v.nodes[0]?.target])).toEqual([]);
    };

    await scan();
    const click = (name: string) => page.getByRole("button", { name, exact: true }).click();
    await click("Plan a break");
    await scan();
    await click("Close");
    await click("Trends");
    await scan();
    await click("Events");
    await click("Calendar");
    await scan();
    await click("My day");
    await scan();
    await click("Plan a visit");
    await scan();
  });
}
