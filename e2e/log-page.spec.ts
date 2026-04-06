import { test, expect } from "@playwright/test";

test.describe("Log page", () => {
  test("should navigate to /logs and display log page", async ({ page }) => {
    // Listen for console errors
    page.on("console", msg => console.log("Console:", msg.type(), msg.text()));
    page.on("pageerror", err => console.log("Page error:", err.message));

    // Navigate to logs URL directly
    await page.goto("/logs");

    // Debug: print the page content
    await page.waitForTimeout(3000);
    const bodyText = await page.locator("body").innerText();
    console.log("Body text:", bodyText);

    // Should display the log page header
    await expect(page.locator(".log-page__title")).toHaveText("Logs");

    // Should have a back button
    await expect(page.locator(".log-page__back")).toBeVisible();

    // Should have threads sidebar
    await expect(page.locator(".log-page__sidebar")).toBeVisible();
    await expect(page.locator(".log-page__sidebar-title")).toHaveText("Threads");
  });

  test("should navigate back to home from log page", async ({ page }) => {
    await page.goto("/logs");

    // Click back button - should reload or redirect to home
    await page.locator(".log-page__back").click();

    // Verify we're no longer on the log page (page reloads)
    await expect(page.locator(".log-page")).not.toBeVisible();
  });

  test("should display threads list", async ({ page }) => {
    await page.goto("/logs");

    // Should show loading or empty state initially
    const sidebar = page.locator(".log-page__sidebar");
    await expect(sidebar).toBeVisible();
  });

  test("should show placeholder when no thread selected", async ({ page }) => {
    await page.goto("/logs");

    // Should show placeholder text
    await expect(page.locator(".log-page__placeholder")).toHaveText(
      "Select a thread to view logs"
    );
  });
});

test.describe("Home page", () => {
  test("should display home page at root URL", async ({ page }) => {
    await page.goto("/");

    // Should display the app shell
    await expect(page.locator(".app-shell")).toBeVisible();

    // Should have sidebar
    await expect(page.locator(".thread-sidebar")).toBeVisible();
  });
});
