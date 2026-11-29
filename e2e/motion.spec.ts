import { expect, test } from "@playwright/test";

test("adds selective depth and respects a changed reduced-motion preference", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1050 });
  await page.goto("/");
  const illustration = page.getByLabel("Illustrative editable figure");
  await expect(illustration).toBeVisible();
  await illustration.hover({ position: { x: 40, y: 80 } });
  await expect(illustration).toHaveAttribute("data-tilting", "true");
  await expect.poll(() => illustration.evaluate((node) => node.style.getPropertyValue("--tilt-y"))).not.toBe("");
  await page.screenshot({ path: "test-results/workbench-desktop.png", fullPage: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(illustration).not.toHaveAttribute("data-tilting");
  await expect(illustration).toHaveCSS("transform", "none");
  await expect(page.locator(".hero-copy")).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Load Nature match" }).click();
  await expect(page.getByTestId("comparison-outcome")).toContainText("file-based checks align");
  const upload = await page.locator(".upload-surface").boundingBox();
  const comparison = await page.getByTestId("journal-target-match").boundingBox();
  expect(upload!.y + upload!.height).toBeLessThanOrEqual(comparison!.y);
  await page.screenshot({ path: "test-results/workbench-loaded.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("keeps the workbench within a mobile viewport and exposes keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Choose files" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "See the 10-second catch" })).toBeFocused();
  await page.screenshot({ path: "test-results/workbench-mobile.png", fullPage: true });
});
