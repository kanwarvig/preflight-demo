import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("builds a multi-figure readiness workspace and exports a report", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /evidence-backed preflight/i })).toBeVisible();
  await expect(page.getByText("Primary-source profile", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Load blank sample" }).click();
  await expect(page.getByText("Manuscript set")).toBeVisible();
  await expect(page.getByText("Preflight comparison")).toBeVisible();
  await expect(page.getByText("Input required").first()).toBeVisible();
  await page.getByLabel("Artwork class").selectOption("photo");
  await page.getByLabel("Intended width in millimetres").fill("89");
  await page.getByLabel("Uploaded file role").selectOption("candidate");
  await expect(page.getByRole("row", { name: /Resolution/ }).getByLabel("Meets encoded check")).toBeVisible();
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
  const productionConfirmation = page.getByRole("checkbox", { name: /Production-file structure/ });
  await productionConfirmation.click();
  await expect(productionConfirmation).toHaveAttribute("aria-checked", "true");
  await page.getByRole("combobox").first().click();
  await page.getByRole("option", { name: /Cell · final production/ }).click();
  await expect(productionConfirmation).toHaveAttribute("aria-checked", "false");
  await expect(page.getByLabel("Intended width in millimetres")).toHaveValue("89");

  await page.getByRole("button", { name: "Load blank sample" }).click();
  await expect(page.getByText("2 figures tracked")).toBeVisible();

  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export report" }).click();
  const report = await download;
  expect(report.suggestedFilename()).toBe("preflight-comparison-report.html");
  const reportPath = await report.path();
  expect(reportPath).not.toBeNull();
  const reportHtml = await readFile(reportPath!, "utf8");
  expect(reportHtml).toContain("Compared rule");
  expect(reportHtml).toContain("observed evidence");
  expect(reportHtml).toContain("This is not certification");
  expect(reportHtml).toContain("rules checked");
});

test("stacks the loaded workspace cleanly on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Load blank sample" }).click();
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
  await expect(page.getByText("Primary-source profile", { exact: true })).toBeVisible();
  await page.getByRole("combobox").click();
  await page.getByRole("option", { name: /Generic \/ Other/ }).click();
  await expect(page.getByText("No publisher rules", { exact: true })).toBeVisible();
});

test("labels Cell, flagship Science, and eLife as source-backed stage-specific profiles", async ({ page }) => {
  await page.goto("/");
  for (const profile of [/Cell · final production/, /Science \(flagship\)/, /eLife/]) {
    await page.getByRole("combobox").click();
    await page.getByRole("option", { name: profile }).click();
    await expect(page.getByText("Primary-source profile", { exact: true })).toBeVisible();
    await expect(page.getByText(/linked guidance checked/)).toBeVisible();
  }
});

test("accepts the downloadable Nature editable-vector sample", async ({ page }) => {
  await page.goto("/");
  const chooser = page.getByLabel("Choose scientific figure images");
  await expect(chooser).toHaveAttribute("accept", /image\/svg\+xml/);
  await expect(chooser).toHaveAttribute("accept", /\.svg/);
  await chooser.setInputFiles("public/sample-assets/nature-editable-vector-sample.svg");
  await expect(page.getByTestId("figure-preview").getByText("Nature editable vector sample", { exact: true })).toBeVisible();
  await page.getByLabel("Artwork class").selectOption("vector");
  await page.getByLabel("Uploaded file role").selectOption("candidate");
  await page.getByLabel("Intended width in millimetres").fill("89");
  await expect(page.getByRole("row", { name: /Filename extension/ }).getByLabel("Meets encoded check")).toBeVisible();
  await expect(page.getByRole("row", { name: /SVG vector structure/ }).getByLabel("Meets encoded check")).toBeVisible();
  await expect(page.getByRole("row", { name: /Placement width/ }).getByLabel("Meets encoded check")).toBeVisible();
  await expect(page.getByRole("row", { name: /Resolution/ }).getByLabel("Not applicable")).toBeVisible();
  await expect(page.getByRole("row", { name: /Color mode/ }).getByLabel("Manual review")).toBeVisible();
  await expect(page.getByRole("row", { name: /Text and editability/ }).getByLabel("Manual review")).toBeVisible();
});

test("shows an honest Nature match and gap showcase", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load Nature match" }).click();
  await expect(page.getByTestId("comparison-outcome")).toContainText("file-based checks align");
  await expect(page.getByRole("status")).toContainText("confirmations are simulated");
  for (const name of [/Color mode/, /Text and editability/]) {
    await expect(page.getByRole("row", { name }).getByLabel("Meets encoded check")).toBeVisible();
    await expect(page.getByRole("row", { name })).toContainText("Demo confirmation (simulated)");
  }
  await expect(page.getByRole("row", { name: /Filename extension/ }).getByLabel("Meets encoded check")).toBeVisible();
  await expect(page.getByRole("row", { name: /SVG vector structure/ })).toContainText("editable text found");
  await expect(page.getByRole("row", { name: /Resolution/ }).getByLabel("Not applicable")).toBeVisible();
  await expect(page.getByText("Source-aware handoff")).not.toBeVisible();
  await page.screenshot({ path: "test-results/nature-match-showcase.png", fullPage: true });

  await page.reload();
  await page.getByRole("button", { name: "Load Nature gap" }).click();
  await expect(page.getByTestId("comparison-outcome")).toContainText("does not match");
  await expect(page.getByRole("row", { name: /Filename extension/ }).getByLabel("Outside encoded rule")).toBeVisible();
  await expect(page.getByRole("row", { name: /Filename extension/ })).toContainText("candidate file extension is not listed");
  await page.screenshot({ path: "test-results/nature-gap-showcase.png", fullPage: true });
});

test("shows the mock pre-export catch and source handoff without overstating evidence", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto("/");
  await expect(page.getByTestId("guided-preexport")).toContainText("Not a live BioRender connection");
  await page.getByRole("button", { name: "See the 10-second catch" }).click();

  await expect(page.getByRole("row", { name: /Resolution/ })).toContainText("137 dpi");
  await expect(page.getByRole("row", { name: /Resolution/ }).getByLabel("Outside encoded rule")).toBeVisible();
  await expect(page.getByTestId("mock-source-handoff")).toContainText("Imported from BioRender (concept)");
  await expect(page.getByTestId("mock-source-handoff")).toContainText("BR-MOCK-042");
  await expect(page.getByTestId("mock-source-handoff")).toContainText("Source-confirmed (mock); not inspected");
  await expect(page.getByText(/does not access BioRender, alter artwork, convert formats, certify a submission, or imply journal approval/i)).toBeVisible();
  await page.screenshot({ path: "test-results/guided-preexport-catch.png", fullPage: true });
});
