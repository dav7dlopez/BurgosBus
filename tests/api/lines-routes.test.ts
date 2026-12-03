import { beforeEach, describe, expect, it, vi } from "vitest";

const providerMocks = vi.hoisted(() => ({
  getLines: vi.fn(),
  getLinesWithActivity: vi.fn(),
  getLineDetail: vi.fn(),
  getLineShape: vi.fn(),
  getLineStops: vi.fn(),
  getVehiclesByLine: vi.fn(),
  getStopArrivals: vi.fn(),
}));

vi.mock("@/lib/burgos-provider", () => providerMocks);

describe("Lines/Stops API routes", () => {
  beforeEach(() => {
    Object.values(providerMocks).forEach((mockFn) => mockFn.mockReset());
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("GET /api/lines returns provider data", async () => {
    const lines = [{ id: "1", publicCode: "01", displayName: "Linea 01", isActive: true }];
    providerMocks.getLines.mockResolvedValueOnce(lines);
    const { GET } = await import("@/app/api/lines/route");

    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual(lines);
    expect(providerMocks.getLinesWithActivity).not.toHaveBeenCalled();
  });

  it("GET /api/lines sanitizes provider failure", async () => {
    providerMocks.getLines.mockRejectedValueOnce(new Error("upstream detail"));
    const { GET } = await import("@/app/api/lines/route");

    const response = await GET();
    const payload = (await response.json()) as { error: string; requestId: string };
    expect(response.status).toBe(500);
    expect(payload.error).toBe("No se pudieron cargar las líneas.");
    expect(payload.requestId).toMatch(/^lines-list-/);
  });

  it("GET /api/lines/[id] passes id to provider", async () => {
    providerMocks.getLineDetail.mockResolvedValueOnce({ id: "linea-1" });
    const { GET } = await import("@/app/api/lines/[id]/route");

    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ id: "linea-1" }),
    });
    expect(response.status).toBe(200);
    expect(providerMocks.getLineDetail).toHaveBeenCalledWith("linea-1");
  });

  it("GET /api/lines/[id]/shape passes id", async () => {
    providerMocks.getLineShape.mockResolvedValueOnce({ lineId: "linea-1", routes: [] });
    const { GET } = await import("@/app/api/lines/[id]/shape/route");
    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ id: "linea-1" }),
    });
    expect(response.status).toBe(200);
    expect(providerMocks.getLineShape).toHaveBeenCalledWith("linea-1");
  });

  it("GET /api/lines/[id]/stops passes id", async () => {
    providerMocks.getLineStops.mockResolvedValueOnce([]);
    const { GET } = await import("@/app/api/lines/[id]/stops/route");
    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ id: "linea-1" }),
    });
    expect(response.status).toBe(200);
    expect(providerMocks.getLineStops).toHaveBeenCalledWith("linea-1");
  });

  it("GET /api/lines/[id]/vehicles passes id", async () => {
    providerMocks.getVehiclesByLine.mockResolvedValueOnce([]);
    const { GET } = await import("@/app/api/lines/[id]/vehicles/route");
    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ id: "linea-1" }),
    });
    expect(response.status).toBe(200);
    expect(providerMocks.getVehiclesByLine).toHaveBeenCalledWith("linea-1");
  });

  it("GET /api/stops/[id]/arrivals passes id", async () => {
    providerMocks.getStopArrivals.mockResolvedValueOnce({ stopId: "10", arrivals: [] });
    const { GET } = await import("@/app/api/stops/[id]/arrivals/route");
    const response = await GET(new Request("http://localhost"), {
      params: Promise.resolve({ id: "10" }),
    });
    expect(response.status).toBe(200);
    expect(providerMocks.getStopArrivals).toHaveBeenCalledWith("10");
  });
});

