import { expect, test } from "@playwright/test";

test("builds a multi-figure readiness workspace and exports a report", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /submission-ready plan/i })).toBeVisible();
  await expect(page.getByText("Source-backed rules", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByText("Manuscript set")).toBeVisible();
  await expect(page.getByText("Journal target match")).toBeVisible();
  const desktopLayout = await page.evaluate(() => {
    const box = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!.getBoundingClientRect();
    const controls = box("manuscript-controls");
    const preview = box("figure-preview");
    const metadata = box("figure-metadata");
    const comparison = box("journal-target-match");
    return {
      topDifference: Math.abs(controls.top - preview.top),
      metadataBelowPreview: metadata.top >= preview.bottom,
      metadataGap: metadata.top - preview.bottom,
      metadataBottomMatchesControls: Math.abs(metadata.bottom - controls.bottom),
      comparisonStartsWithControls: Math.abs(comparison.left - controls.left),
      comparisonEndsWithPreview: Math.abs(comparison.right - preview.right),
      comparisonBelowWorkspace: comparison.top >= Math.max(controls.bottom, metadata.bottom),
    };
  });
  expect(desktopLayout.topDifference).toBeLessThan(2);
  expect(desktopLayout.metadataBelowPreview).toBe(true);
  expect(desktopLayout.metadataGap).toBeLessThan(20);
  expect(desktopLayout.metadataBottomMatchesControls).toBeLessThan(2);
  expect(desktopLayout.comparisonStartsWithControls).toBeLessThan(2);
  expect(desktopLayout.comparisonEndsWithPreview).toBeLessThan(2);
  expect(desktopLayout.comparisonBelowWorkspace).toBe(true);
  await page.screenshot({ path: "test-results/preflight-loaded-layout.png", fullPage: true });
  await expect(page.getByText("Source-aware handoff")).not.toBeVisible();
  await page.getByRole("button", { name: "Review findings" }).click();
  await expect(page.getByText("Source-aware handoff")).toBeVisible();
  await expect(page.getByText("Source-aware handoff")).toBeVisible();

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByText("2 figures tracked")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export report" }).click();
  expect((await download).suggestedFilename()).toBe("preflight-manuscript-report.html");
});

test("stacks the loaded workspace cleanly on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByTestId("loaded-workspace")).toBeVisible();

  const mobileLayout = await page.evaluate(() => {
    const box = (testId: string) => document.querySelector<HTMLElement>(`[data-testid="${testId}"]`)!.getBoundingClientRect();
    const controls = box("manuscript-controls");
    const preview = box("figure-preview");
    const comparison = box("journal-target-match");
    return {
      order: controls.top < preview.top && preview.top < comparison.top,
      viewportFit: Math.max(controls.right, preview.right, comparison.right) <= window.innerWidth,
    };
  });

  expect(mobileLayout.order).toBe(true);
  expect(mobileLayout.viewportFit).toBe(true);
});

test("separates sourced journal targets from the exploratory baseline", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: /PLOS/ }).click();
  await expect(page.getByText("Source-backed rules", { exact: true })).toBeVisible();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: /Generic \/ Other/ }).click();
  await expect(page.getByText("Planning baseline", { exact: true })).toBeVisible();
});

test("labels Cell, flagship Science, and eLife as source-backed stage-specific profiles", async ({ page }) => {
  await page.goto("/");
  for (const profile of [/Cell Press \/ Cell/, /Science \(flagship\)/, /eLife/]) {
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: profile }).click();
    await expect(page.getByText("Source-backed rules", { exact: true })).toBeVisible();
    await expect(page.getByText(/Mapped to linked publisher guidance/)).toBeVisible();
  }
});
