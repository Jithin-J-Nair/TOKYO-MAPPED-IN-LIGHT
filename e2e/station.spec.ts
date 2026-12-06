import { expect, test } from "@playwright/test";

test("loads the Tokyo Station wayfinding experience", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByRole("heading", { name: "Find your way through Tokyo Station." })).toBeVisible();
  await expect(page.getByText("STATION GEOMETRY LOADED")).toBeVisible();
  await expect(page.getByText("DATA NOT IN SOURCE")).toBeVisible();
});

test("switches between supplied station floor levels", async ({ page }) => {
  await page.goto("/en");
  const b1 = page.getByRole("button", { name: /B1F UNDERGROUND/i });
  await b1.click();
  await expect(b1).toHaveAttribute("aria-pressed", "true");
});

test("advances the sample route and exposes its current step", async ({ page }) => {
  await page.goto("/en");
  await page.getByRole("button", { name: /Continue route/i }).click();
  await expect(page.getByRole("button", { name: /Move through the concourse/i })).toHaveClass(/is-current/);
});
