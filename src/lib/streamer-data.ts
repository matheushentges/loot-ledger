import "server-only";
import { getLiveStatus } from "@/lib/live-status";
import { buildStreamerViews, type Streamer, type StreamerView } from "@/lib/streamers";
import { createClient } from "@/lib/supabase/server";

export async function getStreamers(): Promise<Streamer[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("streamers").select("id, name, twitch_login, kick_slug, featured, sort_order, last_frame_at, avatar_url").order("sort_order").order("name");
  return (data ?? []) as Streamer[];
}

/** Streamers com status ao vivo; `statusAvailable` false quando as APIs não responderam (sem chaves). */
export async function getStreamerViews(): Promise<{ views: StreamerView[]; statusAvailable: boolean }> {
  const streamers = await getStreamers();
  const tw = [...new Set(streamers.map((s) => s.twitch_login?.toLowerCase()).filter((x): x is string => Boolean(x)))].sort();
  const kk = [...new Set(streamers.map((s) => s.kick_slug?.toLowerCase()).filter((x): x is string => Boolean(x)))].sort();
  const live = streamers.length ? await getLiveStatus(tw, kk) : {};
  return { views: buildStreamerViews(streamers, live), statusAvailable: live !== null };
}
