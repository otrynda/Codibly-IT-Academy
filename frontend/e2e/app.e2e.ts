import { expect, test, type Page } from "@playwright/test";
import { cleanestWindow, mockApi } from "./mockApi";

const HOUR_MS = 3_600_000;

function ukInputValue(ms: number): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/London",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(ms);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

const calendar = (page: Page) => page.locator(".week");
const freeCells = (page: Page) => calendar(page).getByRole("button", { name: /· Free$/ });

let pageErrors: Error[] = [];
test.beforeEach(async ({ page }) => {
  pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error));
});
test.afterEach(() => {
  expect(pageErrors).toEqual([]);
});

test("shows the energy mix, the cleanest day and the chargers", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "UK energy mix" })).toBeVisible();
  await expect(page.locator(".hero-stat .big")).toHaveText("62.5%");
  await expect(page.locator(".best-day")).toContainText("Cleanest day");
  await expect(page.locator(".best-day")).toContainText("Tomorrow");
  await expect(page.locator(".charger-pick")).toContainText("LDN-01");
  await expect(page.locator(".charger-pick li")).toHaveCount(3);
});

test("shows skeletons until the data arrives", async ({ page }, testInfo) => {
  let release!: () => void;
  await mockApi(page, { holdGetsUntil: new Promise<void>((resolve) => (release = resolve)) });
  await page.goto("/");

  await expect(page.locator(".hero-stat .big .skeleton")).toBeVisible();
  await expect(page.getByText("the server may need ~50 s to wake up")).toBeVisible();
  await expect(page.locator(".pie-skeleton")).toHaveCount(3);
  await expect(page.locator(".week-skeleton")).toBeVisible();
  await expect(page.locator(".pick-skeleton")).toHaveCount(6);
  await expect(page.getByText("No reservations yet.")).toHaveCount(0);
  if (process.env.E2E_SCREENSHOTS) {
    await page.screenshot({ path: testInfo.outputPath("loading.png"), fullPage: true });
  }

  release();
  await expect(page.locator(".hero-stat .big")).toHaveText("62.5%");
  await expect(freeCells(page).first()).toBeVisible();
  await expect(page.getByText("No reservations yet.")).toBeVisible();
  await expect(page.locator(".skeleton")).toHaveCount(0);
});

test("books a free hour from the calendar and cancels it", async ({ page }) => {
  const api = await mockApi(page);
  await page.goto("/");

  await freeCells(page).first().click();
  await expect(page.getByLabel("Start")).not.toHaveValue("");
  await page.getByRole("button", { name: "Reserve", exact: true }).click();

  await expect(page.getByRole("status")).toHaveText("Reservation created!");
  expect(api.created).toHaveLength(1);
  expect(api.created[0]).toMatchObject({ chargerId: 1, durationHours: 2 });
  expect(Date.parse(api.created[0].startsAt) % HOUR_MS).toBe(0);
  await expect(page.locator("ul.mine li")).toContainText("LDN-01");
  await expect(calendar(page).getByRole("button", { name: /· Yours/ })).toHaveCount(2);

  await page.locator("ul.mine").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("status")).toHaveText("Reservation cancelled.");
  await expect(page.getByText("No reservations yet.")).toBeVisible();
});

test("fills the booking form with the cleanest window", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Find cleanest window" }).click();
  await expect(page.getByText("81.3%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Select a charger for this window" }).click();

  const window = cleanestWindow();
  await expect(page.getByLabel("Start")).toHaveValue(ukInputValue(Date.parse(window.start)));
  await expect(page.getByLabel("Duration")).toHaveValue("3");
  await expect(
    calendar(page)
      .getByRole("button", { name: /Cleanest window/ })
      .first(),
  ).toBeVisible();
});

test("shows a translated conflict message in Polish", async ({ page }) => {
  await mockApi(page, {
    createError: { status: 409, body: { error: "This slot is already taken", code: "SLOT_TAKEN" } },
  });
  await page.goto("/");

  await page.getByRole("button", { name: "PL", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await expect(calendar(page)).toHaveAttribute("aria-label", /Dostępność w tygodniu/);
  await calendar(page)
    .getByRole("button", { name: /· Wolne$/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Zarezerwuj", exact: true }).click();

  await expect(page.getByRole("alert")).toHaveText("Ta ładowarka jest wtedy zajęta. Wybierz inny czas albo ładowarkę.");
});

test("moves around the calendar with the arrow keys", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  const first = freeCells(page).first();
  await first.focus();
  const label = await first.getAttribute("aria-label");
  await page.keyboard.press("ArrowRight");

  const focused = page.locator(".wk-cell:focus");
  await expect(focused).toHaveCount(1);
  expect(await focused.getAttribute("aria-label")).not.toBe(label);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Start")).not.toHaveValue("");
});

test("finds the nearest charger to an address", async ({ page }) => {
  await mockApi(page);
  await page.goto("/");

  await page.getByLabel("Your address").fill("Leeds");
  await page.getByRole("button", { name: "Check distance" }).click();

  const first = page.locator(".charger-pick li").first();
  await expect(first).toContainText("LDS-01");
  await expect(first).toContainText("Nearest");
  await expect(page.locator(".route-info")).toContainText("km");
  await expect(page.getByRole("link", { name: /Google Maps/ })).toHaveAttribute("href", /destination=53\.795,-1\.5476/);
});
