import { test, expect } from "@playwright/test";

const API = "http://localhost:3000";

const MOCK_LISTING = {
  id: "listing-1",
  title: "Lisbon Studio",
  type: "PROPERTY",
  city: "Lisbon",
  country: "PT",
  nightlyRateCents: 7500,
  currency: "EUR",
  totalCents: 52500,
  primaryPhotoUrl: null,
};

const EMPTY_PAGE = {
  data: [],
  pagination: { total: 0, page: 1, pageSize: 20, hasMore: false },
};

const ONE_RESULT = {
  data: [MOCK_LISTING],
  pagination: { total: 1, page: 1, pageSize: 20, hasMore: false },
};

test.describe("Search", () => {
  test("renders city, check-in, check-out fields and search button", async ({ page }) => {
    await page.goto("/search");
    await expect(page.getByLabel(/city/i)).toBeVisible();
    await expect(page.getByLabel(/check-in/i)).toBeVisible();
    await expect(page.getByLabel(/check-out/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^search$/i })).toBeVisible();
  });

  test("searches all listings when city is empty", async ({ page }) => {
    await page.route(`${API}/search*`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(ONE_RESULT),
      }),
    );
    await page.goto("/search");
    await page.getByRole("button", { name: /^search$/i }).click();
    await expect(page.getByText("Lisbon Studio")).toBeVisible();
  });

  test("renders listing cards after a successful search", async ({ page }) => {
    await page.route(`${API}/search*`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(ONE_RESULT),
      }),
    );
    await page.goto("/search");
    await page.getByLabel(/city/i).fill("Lisbon");
    await page.getByRole("button", { name: /^search$/i }).click();
    await expect(page.getByText("Lisbon Studio")).toBeVisible();
  });

  test("shows no-results message when search returns empty", async ({ page }) => {
    await page.route(`${API}/search*`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(EMPTY_PAGE),
      }),
    );
    await page.goto("/search");
    await page.getByLabel(/city/i).fill("Nowhere");
    await page.getByRole("button", { name: /^search$/i }).click();
    await expect(page.getByText(/no listings found/i)).toBeVisible();
  });

  test("filter panel is hidden by default and appears on Filters click", async ({ page }) => {
    await page.goto("/search");
    await expect(page.getByLabel(/^type$/i)).not.toBeVisible();
    await page.getByRole("button", { name: /filters/i }).click();
    await expect(page.getByLabel(/^type$/i)).toBeVisible();
    await expect(page.getByLabel(/min price/i)).toBeVisible();
    await expect(page.getByLabel(/min guests/i)).toBeVisible();
  });

  // GUARD (NH-146, share-status-components): captured before ListingCard drops the Badge primitive.
  test("result card type tag keeps its computed look", async ({ page }) => {
    await page.route(`${API}/search*`, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(ONE_RESULT),
      }),
    );
    await page.goto("/search");
    await page.getByRole("button", { name: /^search$/i }).click();

    const tag = page
      .getByRole("link", { name: /Lisbon Studio/ })
      .getByText("Property", { exact: true });
    await expect(tag).toHaveCSS("border-top-left-radius", "4px");
    await expect(tag).toHaveCSS("border-top-right-radius", "4px");
    await expect(tag).toHaveCSS("border-bottom-right-radius", "4px");
    await expect(tag).toHaveCSS("border-bottom-left-radius", "4px");
    await expect(tag).toHaveCSS("border-top-width", "0px");
    await expect(tag).toHaveCSS("border-left-width", "0px");
    for (const side of ["bottom", "right"]) {
      await expect(tag).toHaveCSS(`border-${side}-width`, "2px");
      await expect(tag).toHaveCSS(`border-${side}-style`, "solid");
      await expect(tag).toHaveCSS(`border-${side}-color`, "rgb(30, 30, 30)");
    }
    await expect(tag).toHaveCSS("background-color", "rgb(230, 95, 53)");
    await expect(tag).toHaveCSS("color", "rgb(30, 30, 30)");
    await expect(tag).toHaveCSS("padding", "4px 12px");
    await expect(tag).toHaveCSS("font-size", "12px");
    await expect(tag).toHaveCSS("font-weight", "700");
    await expect(tag).toHaveCSS("position", "absolute");
    await expect(tag).toHaveCSS("top", "0px");
    await expect(tag).toHaveCSS("left", "0px");
  });
});
