import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { framesToCapture, isAllowedFrameUrl, type StreamerView } from "@/lib/streamers";

const MAX_BYTES = 1_048_576;

async function download(url: string): Promise<{ body: ArrayBuffer; type: string } | null> {
  if (!isAllowedFrameUrl(url)) return null;
  const res = await fetch(url, { signal: AbortSignal.timeout(5000), cache: "no-store", redirect: "error" }).catch(() => null);
  if (!res?.ok) return null;
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!["image/jpeg", "image/webp", "image/png"].includes(type)) return null;
  if (Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
  const body = await res.arrayBuffer();
  return body.byteLength > 0 && body.byteLength <= MAX_BYTES ? { body, type } : null;
}

/**
 * Guarda o frame atual de quem está ao vivo (no máximo a cada 10 min por streamer), para os cards de offline
 * mostrarem a última live. Chamado com after() quando alguém abre /streamers; erros são ignorados.
 */
export async function captureFrames(views: StreamerView[]): Promise<void> {
  const supabase = createAdminClient();
  if (!supabase) return;
  const now = Date.now();
  for (const item of framesToCapture(views, now)) {
    const img = await download(item.thumbnail);
    if (!img) continue;
    const { error } = await supabase.storage
      .from("streamer-frames")
      .upload(`${item.id}.jpg`, img.body, { contentType: img.type, upsert: true, cacheControl: "31536000" });
    if (error) continue;
    await supabase
      .from("streamers")
      .update({ last_frame_at: new Date(now).toISOString(), ...(item.avatar ? { avatar_url: item.avatar } : {}) })
      .eq("id", item.id);
  }
}
