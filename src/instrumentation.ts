import type { Instrumentation } from "next";

// Registra erros do servidor nos logs da Vercel em uma linha JSON fácil de filtrar ("loot-ledger:error").
export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
  const error = err instanceof Error ? err : null;
  const digest = typeof err === "object" && err !== null && "digest" in err ? String(err.digest) : undefined;
  console.error(
    JSON.stringify({
      tag: "loot-ledger:error",
      message: error?.message ?? String(err),
      digest,
      method: request.method,
      path: request.path,
      route: context.routePath,
      type: context.routeType,
      source: "renderSource" in context ? context.renderSource : undefined,
      stack: error?.stack?.split("\n").slice(0, 8).join("\n"),
    }),
  );
};
