import { NextResponse } from "next/server";

type HandleApiErrorOptions = {
  publicMessage?: string;
  status?: number;
  context?: string;
};

export function handleApiError(error: unknown, options: HandleApiErrorOptions = {}) {
  const publicMessage = options.publicMessage ?? "Error interno del servicio.";
  const status = options.status ?? 500;
  const context = options.context ?? "api";
  const requestId = `${context}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  console.error("[API] route error", {
    requestId,
    context,
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorMessage: error instanceof Error ? error.message : String(error),
  });

  return NextResponse.json(
    {
      error: publicMessage,
      requestId,
    },
    {
      status,
    },
  );
}
