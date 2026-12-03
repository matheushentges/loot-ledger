import "server-only";
import { cacheLife } from "next/cache";
import { parseKickChannels, parseTwitchStreams, parseTwitchUsers, type LiveInfo, type LiveMap } from "@/lib/streamers";

// Status ao vivo pelas APIs oficiais (Twitch Helix e Kick public v1), com token de app (client_credentials).
// Chaves só em variáveis de ambiente: TWITCH_CLIENT_ID/SECRET e KICK_CLIENT_ID/SECRET.

type Token = { value: string; expiresAt: number };
const tokens: Partial<Record<"twitch" | "kick", Token>> = {};

async function appToken(platform: "twitch" | "kick", id: string, secret: string): Promise<string | null> {
  const cached = tokens[platform];
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.value;
  const url = platform === "twitch" ? "https://id.twitch.tv/oauth2/token" : "https://id.kick.com/oauth/token";
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, grant_type: "client_credentials" }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!json.access_token) return null;
  tokens[platform] = { value: json.access_token, expiresAt: Date.now() + (json.expires_in ?? 3600) * 1000 };
  return json.access_token;
}

const chunks = <T,>(list: T[], size: number) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

async function twitchStatus(logins: string[]): Promise<Record<string, LiveInfo> | null> {
  const id = process.env.TWITCH_CLIENT_ID, secret = process.env.TWITCH_CLIENT_SECRET;
  if (!id || !secret) return null;
  const token = await appToken("twitch", id, secret);
  if (!token) return null;
  const out: Record<string, LiveInfo> = {};
  for (const part of chunks(logins, 100)) {
    const qs = part.map((l) => `user_login=${encodeURIComponent(l)}`).join("&");
    const res = await fetch(`https://api.twitch.tv/helix/streams?first=100&${qs}`, { headers: { "Client-Id": id, Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (!res.ok) return null;
    Object.assign(out, parseTwitchStreams(await res.json(), part));
    // Foto do canal (para os cards de quem está offline). Falhar aqui não derruba o status.
    const users = await fetch(`https://api.twitch.tv/helix/users?${part.map((l) => `login=${encodeURIComponent(l)}`).join("&")}`, {
      headers: { "Client-Id": id, Authorization: `Bearer ${token}` },
      cache: "no-store",
    }).catch(() => null);
    if (users?.ok) {
      for (const [key, avatar] of Object.entries(parseTwitchUsers(await users.json()))) if (out[key]) out[key] = { ...out[key], avatar };
    }
  }
  return out;
}

async function kickStatus(slugs: string[]): Promise<Record<string, LiveInfo> | null> {
  const id = process.env.KICK_CLIENT_ID, secret = process.env.KICK_CLIENT_SECRET;
  if (!id || !secret) return null;
  const token = await appToken("kick", id, secret);
  if (!token) return null;
  const out: Record<string, LiveInfo> = {};
  for (const part of chunks(slugs, 50)) {
    const qs = part.map((s) => `slug=${encodeURIComponent(s)}`).join("&");
    const res = await fetch(`https://api.kick.com/public/v1/channels?${qs}`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
    if (!res.ok) return null;
    Object.assign(out, parseKickChannels(await res.json(), part));
  }
  return out;
}

/**
 * Status de todos os canais, em cache por ~2 min (no máximo uma rodada de consultas a cada 2 min, seja qual for o
 * número de visitas). Retorna null se nenhuma plataforma respondeu (sem chaves ou API fora).
 */
export async function getLiveStatus(twitchLogins: string[], kickSlugs: string[]): Promise<LiveMap> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 120, expire: 600 });
  const [tw, kk] = await Promise.all([
    twitchLogins.length ? twitchStatus(twitchLogins).catch(() => null) : Promise.resolve({}),
    kickSlugs.length ? kickStatus(kickSlugs).catch(() => null) : Promise.resolve({}),
  ]);
  if (tw === null && kk === null) return null;
  return { ...(tw ?? {}), ...(kk ?? {}) };
}
