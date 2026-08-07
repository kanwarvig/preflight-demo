import { expect, test } from "@playwright/test";

test("builds a multi-figure readiness workspace and exports a report", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /submission-ready plan/i })).toBeVisible();
  await expect(page.getByText("Source-backed rules", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Load sample" }).click();
  await expect(page.getByText("Manuscript set")).toBeVisible();
  await expect(page.getByText("Journal target match")).toBeVisible();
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
