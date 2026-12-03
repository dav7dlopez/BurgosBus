import { expect, test } from "@playwright/test";

const line = {
  id: "line-01",
  publicCode: "01",
  displayName: "Avda. Arlanzón - Gamonal",
  source: "isaenext" as const,
};

const stop = {
  id: "209",
  code: "209",
  name: "Avda. Arlanzón 38",
  lat: 42.343,
  lng: -3.697,
  type: 1,
  source: "isaenext" as const,
};

const routeShape = {
  routeId: "r-01",
  lineId: "line-01",
  directionLabel: "Gamonal",
  isOutbound: true,
  colorHint: "#0f766e",
  path: [
    { lat: 42.343, lng: -3.697 },
    { lat: 42.346, lng: -3.691 },
  ],
  stops: [
    {
      ...stop,
      sequence: 1,
      routeId: "r-01",
      directionLabel: "Gamonal",
      isTerminal: false,
    },
  ],
};

const observedAt = "2026-05-13T10:00:00.000Z";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/lines", async (route) => {
    await route.fulfill({ json: [line] });
  });

  await page.route("**/api/lines/line-01", async (route) => {
    await route.fulfill({
      json: {
        ...line,
        routes: [routeShape],
      },
    });
  });

  await page.route("**/api/lines/line-01/shape", async (route) => {
    await route.fulfill({ json: [routeShape] });
  });

  await page.route("**/api/lines/line-01/stops", async (route) => {
    await route.fulfill({ json: [stop] });
  });

  await page.route("**/api/lines/line-01/vehicles", async (route) => {
    await route.fulfill({
      json: {
        vehicles: [
          {
            vehicleId: "190",
            lineId: "line-01",
            routeId: "r-01",
            lat: 42.344,
            lng: -3.695,
            headingDegrees: 90,
            offsetSeconds: 0,
            offsetMeters: 0,
            observedAt,
            source: "isaenext",
          },
        ],
      },
    });
  });

  await page.route("**/api/stops/nearby**", async (route) => {
    await route.fulfill({
      json: {
        origin: { lat: 42.343, lng: -3.697, radiusMeters: 1000 },
        stops: [],
        observedAt,
      },
    });
  });

  await page.route("**/api/stops/209/arrivals", async (route) => {
    await route.fulfill({
      json: {
        stop,
        lines: [line],
        arrivals: [
          {
            stopId: "209",
            lineId: "01",
            destination: "Gamonal",
            vehicleId: "190",
            etaSeconds: 120,
            distanceMeters: 350,
            isLastBus: false,
            isPartialTrip: false,
            observedAt,
            source: "isaenext",
          },
        ],
        observedAt,
      },
    });
  });
});

test("renders dashboard core controls and line picker", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Autobuses Burgos" })).toBeVisible();
  await expect(page.locator(".quick-action--gps")).toBeVisible();
  await expect(page.locator(".quick-action--nearby")).toBeVisible();
  await expect(page.locator(".quick-action--favorites")).toBeVisible();
  await expect(page.locator("#line-picker-select")).toBeVisible();
});

test("opens favorites panel", async ({ page }) => {
  await page.goto("/");

  await page.locator(".quick-action--favorites").click();
  await expect(page.locator("#favorites-panel")).toBeVisible();
});
