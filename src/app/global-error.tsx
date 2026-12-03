"use client";

// Último recurso: substitui o layout raiz, então não tem os estilos globais (tudo inline).
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = typeof error === "object" && error !== null && "digest" in error ? String(error.digest) : null;
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: "#070b17", color: "#eef3ff", fontFamily: "system-ui, sans-serif" }}>
        <title>Erro · Loot Ledger</title>
        <main style={{ maxWidth: 420, padding: 16, textAlign: "center" }}>
          <h1 style={{ color: "#facc15", fontSize: 24 }}>Algo deu errado</h1>
          <p style={{ color: "#9aa8c7" }}>O Loot Ledger encontrou um erro inesperado. Tente de novo em instantes.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ background: "#facc15", color: "#070b17", border: 0, borderRadius: 8, padding: "8px 14px", fontWeight: 600, cursor: "pointer" }}
          >
            Tentar de novo
          </button>
          {digest && <p style={{ color: "#5f6d8f", fontSize: 11, fontFamily: "monospace" }}>código: {digest}</p>}
        </main>
      </body>
    </html>
  );
}
