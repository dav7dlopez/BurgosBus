import { beforeEach, describe, expect, it, vi } from "vitest";

describe("POST /api/bonobur/balance", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("returns 400 for invalid card format", async () => {
    const { POST } = await import("@/app/api/bonobur/balance/route");
    const request = new Request("http://localhost:3000/api/bonobur/balance", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ numeroTarjeta: "abc" }),
    });

    const response = await POST(request);
    const payload = (await response.json()) as { ok: boolean; message: string };

    expect(response.status).toBe(400);
    expect(payload.ok).toBe(false);
  });

  it("returns success payload when upstream returns valid balance", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () =>
          JSON.stringify({
            respuesta: 1,
            saldo: 1234,
            vigencia: "2027-12-31",
            recargaPendiente: 100,
            fechaRecargaPendiente: "2026-05-13",
          }),
      }),
    );

    const { POST } = await import("@/app/api/bonobur/balance/route");
    const request = new Request("http://localhost:3000/api/bonobur/balance", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "1.1.1.1" },
      body: JSON.stringify({ numeroTarjeta: "1234567890" }),
    });

    const response = await POST(request);
    const payload = (await response.json()) as {
      ok: boolean;
      balanceEuros: number | null;
      pendingTopUpEuros: number | null;
    };

    expect(response.status).toBe(200);
    expect(payload.ok).toBe(true);
    expect(payload.balanceEuros).toBe(12.34);
    expect(payload.pendingTopUpEuros).toBe(1);
  });

  it("returns 429 after excessive attempts for same card and ip", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () =>
          JSON.stringify({
            respuesta: 1,
            saldo: 100,
          }),
      }),
    );

    const { POST } = await import("@/app/api/bonobur/balance/route");
    const buildRequest = () =>
      new Request("http://localhost:3000/api/bonobur/balance", {
        method: "POST",
        headers: { "content-type": "application/json", "x-forwarded-for": "9.9.9.9" },
        body: JSON.stringify({ numeroTarjeta: "1234567890" }),
      });

    let lastResponse: Response | null = null;
    for (let i = 0; i < 9; i += 1) {
      lastResponse = await POST(buildRequest());
    }

    expect(lastResponse).not.toBeNull();
    expect(lastResponse?.status).toBe(429);
    expect(lastResponse?.headers.get("Retry-After")).toBeTruthy();
  });

  it("returns 503 with technical message when upstream is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const { POST } = await import("@/app/api/bonobur/balance/route");
    const request = new Request("http://localhost:3000/api/bonobur/balance", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": "2.2.2.2" },
      body: JSON.stringify({ numeroTarjeta: "1234567890123" }),
    });

    const response = await POST(request);
    const payload = (await response.json()) as { ok: boolean; message: string };

    expect(response.status).toBe(503);
    expect(payload.ok).toBe(false);
    expect(payload.message).toBe("Servicio BONOBUR temporalmente no disponible.");
  });
});

