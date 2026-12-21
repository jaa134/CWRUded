import { expect, test, type Page } from "@playwright/test";

// A control can be in the viewport while its outline is clipped by a scroll pane.
async function checkRings(page: Page, selector: string) {
  const result = await page.locator(selector).evaluateAll((elements) => {
    const failures: string[] = [];
    let checked = 0;

    for (const el of elements) {
      if (!(el instanceof HTMLElement) || !el.getClientRects().length) continue;
      el.focus();
      checked++;

      const name = el.getAttribute("aria-label") || el.textContent?.trim().slice(0, 32);
      const target = el.closest(".search, .sort") ?? el;
      const style = getComputedStyle(target);
      const ring = getComputedStyle(target, "::before");

      const rect = target.getBoundingClientRect();
      const offset = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);

      let top = rect.top - offset;
      let bottom = rect.bottom + offset;
      let left = rect.left - offset;
      let right = rect.right + offset;

      if (style.outlineStyle === "none") {
        // Full-width rows and navigation tabs draw an inset border.
        if (ring.content === "none" || parseFloat(ring.borderTopWidth) < 2) {
          failures.push(name + " has no ring");
          continue;
        }

        top = rect.top + parseFloat(ring.top);
        bottom = rect.bottom - parseFloat(ring.bottom);
        left = rect.left + parseFloat(ring.left);
        right = rect.right - parseFloat(ring.right);
      }

      let clipped = Math.max(-left, -top, right - innerWidth, bottom - innerHeight);
      const header = target.closest("dialog")?.querySelector(".modal-head");
      if (header && !header.contains(target)) clipped = Math.max(clipped, header.getBoundingClientRect().bottom - top);

      for (let p = target.parentElement; p; p = p.parentElement) {
        const css = getComputedStyle(p);
        if (css.overflow === "visible") continue;

        const bounds = p.getBoundingClientRect();
        const x = bounds.left + p.clientLeft;
        const y = bounds.top + p.clientTop;

        clipped = Math.max(clipped, x - left, y - top, right - x - p.clientWidth, bottom - y - p.clientHeight);
      }

      if (!Number.isFinite(clipped) || clipped > 1) failures.push(name + " clipped by " + clipped + "px");
    }

    return { checked, failures };
  });

  expect(result.checked, selector).toBeGreaterThan(0);
  expect(result.failures, selector).toEqual([]);
}

test("keyboard focus stays visible in navigation, scrolling lists and dialogs", async ({ page }) => {
  for (const [width, height] of [
    [1366, 810],
    [390, 844],
    [320, 480],
    [568, 320],
  ] as const) {
    await test.step(`${width} × ${height}`, async () => {
      await page.setViewportSize({ width, height });

      await page.goto("/");
      await expect(page.locator(".map-pin").first()).toBeVisible();

      await page.keyboard.press("Tab");
      // WebKit can tab directly into search, which expands the list over the map.
      if (await page.getByRole("button", { name: "Collapse list" }).isVisible()) await page.keyboard.press("Escape");
      await expect(page.locator(".source")).toBeVisible();
      await checkRings(page, ".masthead button, .source");
      const grab = page.locator(".grab");

      if (await grab.isVisible()) {
        await checkRings(page, ".grab");
        await grab.press("Enter");
      }

      await checkRings(page, ".search input, .filter-btn, .sort select");
      await checkRings(page, ".place-row:nth-child(-n+8) button, .place-row:last-child button");
      await checkRings(page, ".place-row:first-child .place-main");
      await page.locator(".spaces-link").first().press("Enter");
      await checkRings(page, ".show-details, .detail-head button, .room");
      await page.getByRole("button", { name: "Back to places" }).press("Enter");
      await page.getByRole("button", { name: "Find a quiet spot" }).press("Enter");
      await checkRings(page, "dialog button, dialog select");
      await checkRings(page, "dialog .field:first-child select");
    });
  }
});
