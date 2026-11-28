import { test, expect } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";
import { mockSession } from "./helpers/auth";

// Layout defects (NH-146, fix-layout-defects): host bookings wrapping, the admin listings md switch
// and the booking calendar colours and centring. Computed styles and geometry only. Every API call
// is mocked and pages use relative URLs, so the spec runs on any port.
//
// Selector assumptions (the pages have no test ids):
//  - table container = the parent of "main table"; card = each "main ul > li";
//  - booking panel body = the element following the ember price band (the price text's parent);
//  - calendar = ".rdp-months" (the content-sized calendar; ".rdp-root" may stretch to the panel);
//  - calendar parts = react-day-picker's own "rdp-*" classes.

const API = "http://localhost:3000";
const EMBER_RGB = "rgb(230, 95, 53)";
const STONE_RGB = "rgb(229, 226, 221)";
const INK_RGB = "rgb(30, 30, 30)";

const LONG_TITLE = "Verylongunbrokentitle".repeat(5);
const LONG_EMAIL = `${"verylongunbrokenlocalpart".repeat(4)}@longdomain.example.com`;

const LISTING_ID = "listing-1";
const PRICE = "$90.00";

// Fixed "now" so the displayed month, today and the selected range never depend on the run date.
const NOW = new Date(2027, 2, 10, 12, 0, 0);
const RANGE = "checkIn=2027-03-15&checkOut=2027-03-19";

const LISTING = {
  id: LISTING_ID,
  title: "Sunny Lisbon Apartment",
  type: "PROPERTY",
  city: "Lisbon",
  country: "PT",
  addressLine: "Rua Augusta 1, 1100-053 Lisboa",
  description: "A bright apartment in the heart of Lisbon.",
  capacity: 4,
  nightlyRateCents: 9000,
  currency: "USD",
  amenities: [{ amenityCode: "WIFI" }],
  photos: [],
  _count: { reviews: 0 },
  avgRating: null,
};

async function mockRoutes(page: Page, replies: Record<string, unknown>) {
  await page.route(`${API}/**`, (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/auth/refresh") return route.fallback();
    const found = path in replies;
    return route.fulfill({
      status: found ? 200 : 404,
      contentType: "application/json",
      body: JSON.stringify(found ? replies[path] : { error: "NOT_FOUND" }),
    });
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  const m = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
}

async function box(locator: Locator) {
  await expect(locator).toBeVisible();
  const b = await locator.boundingBox();
  if (!b) throw new Error("element has no bounding box");
  return b;
}

/** Number of lines the element's text is painted on. */
async function lineCount(locator: Locator): Promise<number> {
  return locator.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    return new Set(Array.from(range.getClientRects(), (r) => Math.round(r.top))).size;
  });
}

test.describe("Host bookings table at 1440: long unbroken strings", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("every column stays inside the table and the title and email wrap", async ({ page }) => {
    await mockSession(page, { email: "host@test.com", roles: ["guest", "host"] });
    await mockRoutes(page, {
      "/bookings/host-all": [
        {
          id: "b-long",
          checkIn: "2027-04-10",
          checkOut: "2027-04-15",
          status: "PENDING_PAYMENT",
          totalCents: 123456700,
          currency: "USD",
          listing: { title: LONG_TITLE },
          guest: { email: LONG_EMAIL },
        },
      ],
    });
    await page.goto("/host/upcoming");

    const table = page.locator("main table");
    await expect(table).toBeVisible();
    const container = table.locator("xpath=..");
    const m = await container.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(m.scrollWidth, "table container scroll width").toBeLessThanOrEqual(m.clientWidth);

    const outer = await box(container);
    const cells = table.locator("th, td");
    await expect(cells).toHaveCount(12);
    for (let i = 0; i < 12; i += 1) {
      const b = await box(cells.nth(i));
      expect(b.x).toBeGreaterThanOrEqual(outer.x - 0.5);
      expect(b.x + b.width).toBeLessThanOrEqual(outer.x + outer.width + 0.5);
    }

    for (const text of [LONG_TITLE, LONG_EMAIL]) {
      const el = table.getByText(text, { exact: true });
      await expect(el).toBeVisible();
      expect(await lineCount(el)).toBeGreaterThan(1);
    }
  });
});

const LISTINGS = [
  {
    id: "l-long",
    title: LONG_TITLE,
    type: "PROPERTY",
    city: "Lisbon",
    status: "PUBLISHED",
    createdAt: "2026-01-01T00:00:00.000Z",
    host: { email: LONG_EMAIL },
  },
  {
    id: "l-off",
    title: "Disabled Desk",
    type: "WORKSPACE",
    city: "Porto",
    status: "DISABLED",
    createdAt: "2026-01-01T00:00:00.000Z",
    host: { email: "off@host.test" },
  },
];

const paged = (data: unknown[]) => ({ data, total: data.length, page: 1, limit: 50 });

async function openAdmin(page: Page, path: "/admin/listings" | "/admin/users") {
  await mockSession(page, { email: "admin@test.com", roles: ["admin"] });
  await mockRoutes(page, {
    "/admin/listings": paged(LISTINGS),
    "/admin/users": paged([
      {
        id: "u1",
        email: "active@test.com",
        roles: ["guest"],
        disabledAt: null,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ]),
  });
  await page.goto(path);
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("main tbody tr").first()).toBeAttached();
}

for (const width of [640, 767]) {
  test.describe(`Admin listings at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("cards show, the table is hidden and nothing scrolls horizontally", async ({ page }) => {
      await openAdmin(page, "/admin/listings");

      const cards = page.locator("main ul > li");
      await expect(cards).toHaveCount(2);
      for (let i = 0; i < 2; i += 1) {
        await expect(cards.nth(i)).toBeVisible();
        await expect(cards.nth(i).getByRole("button")).toBeVisible();
      }
      await expect(page.locator("main table")).toBeHidden();
      await expectNoHorizontalOverflow(page);
      const overflowing = await page
        .locator("main ul")
        .evaluate((list) =>
          [list, ...Array.from(list.querySelectorAll("*"))]
            .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth)
            .map((el) => `${el.tagName.toLowerCase()}.${el.getAttribute("class") ?? ""}`),
        );
      expect(overflowing).toEqual([]);
    });
  });
}

test.describe("Admin listings at 768", () => {
  test.use({ viewport: { width: 768, height: 900 } });

  test("GUARD: the table shows, the cards are hidden and the document does not scroll", async ({
    page,
  }) => {
    await openAdmin(page, "/admin/listings");
    await expect(page.locator("main table")).toBeVisible();
    await expect(page.locator("main ul > li").first()).toBeHidden();
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Admin users at 640", () => {
  test.use({ viewport: { width: 640, height: 900 } });

  test("GUARD: the users page still shows its table", async ({ page }) => {
    await openAdmin(page, "/admin/users");
    await expect(page.locator("main table")).toBeVisible();
    await expect(page.locator("main ul > li").first()).toBeHidden();
  });
});

async function openCalendar(page: Page, query = "") {
  await page.clock.setFixedTime(NOW);
  await mockSession(page, { email: "guest@test.com", roles: ["guest"] });
  await mockRoutes(page, {
    [`/listings/${LISTING_ID}`]: LISTING,
    [`/listings/${LISTING_ID}/blocked-dates`]: [],
  });
  await page.goto(`/listings/${LISTING_ID}${query ? `?${query}` : ""}`);
  await expect(page.locator(".rdp-root")).toBeVisible();
}

test.describe("Booking calendar colours", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const edge of ["start", "end"] as const) {
    test(`range ${edge} has an ember background and border and ink text`, async ({ page }) => {
      await openCalendar(page, RANGE);
      const button = page.locator(`.rdp-range_${edge} .rdp-day_button`);
      await expect(button).toHaveCount(1);
      await expect(button).toHaveCSS("background-color", EMBER_RGB);
      for (const side of ["top", "right", "bottom", "left"]) {
        await expect(button).toHaveCSS(`border-${side}-color`, EMBER_RGB);
      }
      await expect(button).toHaveCSS("color", INK_RGB);
    });
  }

  test("days in the middle of the range have a stone background", async ({ page }) => {
    await openCalendar(page, RANGE);
    const middle = page.locator("td.rdp-range_middle");
    await expect(middle).toHaveCount(3);
    for (let i = 0; i < 3; i += 1) {
      await expect(middle.nth(i)).toHaveCSS("background-color", STONE_RGB);
    }
  });

  test("the month arrows are filled ember", async ({ page }) => {
    await openCalendar(page, RANGE);
    const arrows = page.locator(".rdp-nav .rdp-chevron");
    await expect(arrows).toHaveCount(2);
    for (let i = 0; i < 2; i += 1) {
      await expect(arrows.nth(i)).toHaveCSS("fill", EMBER_RGB);
    }
  });

  test("today's text is ink when nothing is selected", async ({ page }) => {
    await openCalendar(page);
    await expect(page.locator(".rdp-selected")).toHaveCount(0);
    const today = page.locator("td.rdp-today .rdp-day_button");
    await expect(today).toHaveText("10");
    await expect(today).toHaveCSS("color", INK_RGB);
  });
});

for (const width of [360, 767, 1440]) {
  test.describe(`Booking calendar layout at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("the calendar is centred in the panel body and nothing overflows", async ({ page }) => {
      await openCalendar(page);
      const body = page
        .getByText(PRICE)
        .first()
        .locator("..")
        .locator("xpath=following-sibling::div[1]");
      const outer = await box(body);
      const calendar = await box(page.locator(".rdp-months"));
      const left = calendar.x - outer.x;
      const right = outer.x + outer.width - (calendar.x + calendar.width);

      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeGreaterThanOrEqual(0);
      await expectNoHorizontalOverflow(page);
      expect(Math.abs(left - right), `left gap ${left}, right gap ${right}`).toBeLessThanOrEqual(1);
    });
  });
}

for (const { width, cell, button } of [
  { width: 360, cell: 40, button: 38 },
  { width: 1440, cell: 44, button: 42 },
]) {
  test.describe(`Booking calendar day sizes at ${width}`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`GUARD: day cells are ${cell}px and day buttons ${button}px wide`, async ({ page }) => {
      await openCalendar(page);
      const day = page.locator("td.rdp-day:has(.rdp-day_button)").first();
      expect((await box(day)).width).toBeCloseTo(cell, 0);
      expect((await box(day.locator(".rdp-day_button"))).width).toBeCloseTo(button, 0);
    });
  });
}
