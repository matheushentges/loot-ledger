import { getHunt } from "@/lib/hunts";
import { renderHuntCard, slugify } from "@/lib/hunt-card";

// Card da hunt em PNG (1200x630) para baixar e postar. Só o dono da hunt consegue gerar (RLS em getHunt).
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const hunt = await getHunt(id);
  if (!hunt) return new Response("Não encontrado", { status: 404 });

  const image = await renderHuntCard(hunt, new URL(request.url).origin);
  const day = hunt.started_at ? hunt.started_at.slice(0, 10) : "sessao";
  const headers = new Headers(image.headers);
  headers.set("Content-Disposition", `attachment; filename="hunt-${slugify(hunt.spot?.name ?? "loot-ledger")}-${day}.png"`);
  headers.set("Cache-Control", "private, no-store");
  return new Response(image.body, { status: 200, headers });
}
