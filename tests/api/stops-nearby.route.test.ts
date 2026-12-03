import { beforeEach, describe, expect, it, vi } from "vitest";

const getNearbyStopsMock = vi.fn();

vi.mock("@/lib/burgos-provider", () => ({
  getNearbyStops: getNearbyStopsMock,
}));

describe("GET /api/stops/nearby", () => {
  beforeEach(() => {
    getNearbyStopsMock.mockReset();
  });

  it("returns 400 when lat/lng are missing", async () => {
    const { GET } = await import("@/app/api/stops/nearby/route");
    const req = new Request("http://localhost:3000/api/stops/nearby?lat=a&lng=1");

    const response = await GET(req);
    const payload = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(payload.error).toContain("lat y lng");
  });

  it("returns 400 when radius exceeds maximum", async () => {
    const { GET } = await import("@/app/api/stops/nearby/route");
    const req = new Request(
      "http://localhost:3000/api/stops/nearby?lat=42.3&lng=-3.7&radius=5001",
    );

    const response = await GET(req);
    const payload = (await response.json()) as { error: string };

    expect(response.status).toBe(400);
    expect(payload.error).toContain("5000");
    expect(getNearbyStopsMock).not.toHaveBeenCalled();
  });

  it("uses default radius and returns nearby data", async () => {
    const nearbyResponse = {
      requestedAt: new Date().toISOString(),
      user: { lat: 42.343, lng: -3.697, radiusMeters: 1000 },
      stops: [],
    };
    getNearbyStopsMock.mockResolvedValueOnce(nearbyResponse);

    const { GET } = await import("@/app/api/stops/nearby/route");
    const req = new Request("http://localhost:3000/api/stops/nearby?lat=42.343&lng=-3.697");

    const response = await GET(req);
    const payload = (await response.json()) as typeof nearbyResponse;

    expect(response.status).toBe(200);
    expect(payload).toEqual(nearbyResponse);
    expect(getNearbyStopsMock).toHaveBeenCalledWith(42.343, -3.697, 1000);
  });

  it("sanitizes unexpected provider errors", async () => {
    getNearbyStopsMock.mockRejectedValueOnce(new Error("upstream parse stack"));
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const { GET } = await import("@/app/api/stops/nearby/route");
    const req = new Request("http://localhost:3000/api/stops/nearby?lat=42.343&lng=-3.697");

    const response = await GET(req);
    const payload = (await response.json()) as { error: string; requestId: string };

    expect(response.status).toBe(500);
    expect(payload.error).toBe("No se pudieron cargar las paradas cercanas.");
    expect(payload.requestId).toMatch(/^stops-nearby-/);
    expect(payload.error).not.toContain("upstream parse stack");
    expect(errorSpy).toHaveBeenCalled();
  });
});

