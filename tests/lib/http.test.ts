import { describe, expect, it, vi } from "vitest";

import { handleApiError } from "@/lib/http";

describe("handleApiError", () => {
  it("returns sanitized error response with requestId", async () => {
    const response = handleApiError(new Error("upstream exploded"), {
      publicMessage: "No se pudo cargar el recurso.",
      status: 502,
      context: "lines-detail",
    });
    const payload = (await response.json()) as { error: string; requestId: string };

    expect(response.status).toBe(502);
    expect(payload.error).toBe("No se pudo cargar el recurso.");
    expect(payload.requestId).toMatch(/^lines-detail-/);
    expect(payload.error).not.toContain("upstream exploded");
  });

  it("uses safe defaults when options are omitted", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = handleApiError("boom");
    const payload = (await response.json()) as { error: string; requestId: string };

    expect(response.status).toBe(500);
    expect(payload.error).toBe("Error interno del servicio.");
    expect(payload.requestId).toMatch(/^api-/);
  });
});

