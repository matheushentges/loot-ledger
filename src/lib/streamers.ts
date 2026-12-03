// Streamers parceiros: tipos, parsers das APIs (Twitch Helix / Kick public v1), ordenação e URLs do player.
// Sem dependências de servidor (usado no navegador e nos testes).

export type Platform = "twitch" | "kick";

export type Streamer = {
  id: number;
  name: string;
  twitch_login: string | null;
  kick_slug: string | null;
  featured: boolean;
  sort_order: number;
  last_frame_at: string | null;
  avatar_url: string | null;
};

export type LiveInfo = { live: boolean; title: string | null; viewers: number | null; thumbnail: string | null; category: string | null; avatar?: string | null };

/** Status por canal: chave "twitch:login" ou "kick:slug" (minúsculas). `null` = status indisponível (sem chave ou API fora). */
export type LiveMap = Record<string, LiveInfo> | null;

export const PLATFORM_LABEL: Record<Platform, string> = { twitch: "Twitch", kick: "Kick" };

export const channelKey = (platform: Platform, channel: string) => `${platform}:${channel.toLowerCase()}`;

export const TWITCH_LOGIN = /^[A-Za-z0-9_]{3,25}$/;
export const KICK_SLUG = /^[A-Za-z0-9_-]{3,25}$/;

/** Aceita o login puro ou a URL do canal (twitch.tv/x, kick.com/x). */
export function normalizeChannel(platform: Platform, input: string): string | null {
  let v = input.trim();
  if (!v) return null;
  const m = v.match(platform === "twitch" ? /twitch\.tv\/([^/?#]+)/i : /kick\.com\/([^/?#]+)/i);
  if (m) v = m[1];
  v = v.replace(/^@/, "");
  return (platform === "twitch" ? TWITCH_LOGIN : KICK_SLUG).test(v) ? v.toLowerCase() : null;
}

const httpsOrNull = (u: string | null | undefined) => (u && u.startsWith("https://") ? u : null);

type TwitchUser = { login?: string; profile_image_url?: string };
/** GET https://api.twitch.tv/helix/users?login=… → foto do canal, por login. */
export function parseTwitchUsers(json: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  for (const u of (json as { data?: TwitchUser[] })?.data ?? []) {
    const img = httpsOrNull(u.profile_image_url);
    if (u.login && img) out[channelKey("twitch", u.login)] = img;
  }
  return out;
}

type TwitchStream = { user_login?: string; title?: string; viewer_count?: number; thumbnail_url?: string; game_name?: string; type?: string };
/** GET https://api.twitch.tv/helix/streams → só canais ao vivo aparecem em `data`. */
export function parseTwitchStreams(json: unknown, logins: string[]): Record<string, LiveInfo> {
  const out: Record<string, LiveInfo> = {};
  for (const l of logins) out[channelKey("twitch", l)] = { live: false, title: null, viewers: null, thumbnail: null, category: null };
  const data = (json as { data?: TwitchStream[] })?.data ?? [];
  for (const s of data) {
    if (!s.user_login || (s.type && s.type !== "live")) continue;
    out[channelKey("twitch", s.user_login)] = {
      live: true,
      title: s.title ?? null,
      viewers: typeof s.viewer_count === "number" ? s.viewer_count : null,
      thumbnail: s.thumbnail_url ? s.thumbnail_url.replace("{width}", "640").replace("{height}", "360") : null,
      category: s.game_name || null,
    };
  }
  return out;
}

type KickChannel = { slug?: string; banner_picture?: string; stream_title?: string; category?: { name?: string } | null; stream?: { is_live?: boolean; viewer_count?: number; thumbnail?: string } | null };
/** GET https://api.kick.com/public/v1/channels?slug=… → um item por canal, com `stream.is_live`. */
export function parseKickChannels(json: unknown, slugs: string[]): Record<string, LiveInfo> {
  const out: Record<string, LiveInfo> = {};
  for (const s of slugs) out[channelKey("kick", s)] = { live: false, title: null, viewers: null, thumbnail: null, category: null };
  const data = (json as { data?: KickChannel[] })?.data ?? [];
  for (const c of data) {
    if (!c.slug) continue;
    const live = Boolean(c.stream?.is_live);
    out[channelKey("kick", c.slug)] = {
      live,
      title: live ? (c.stream_title ?? null) : null,
      viewers: live && typeof c.stream?.viewer_count === "number" ? c.stream.viewer_count : null,
      thumbnail: live ? (c.stream?.thumbnail || null) : null,
      category: live ? (c.category?.name ?? null) : null,
      avatar: httpsOrNull(c.banner_picture),
    };
  }
  return out;
}

export type StreamerView = Streamer & {
  channels: { platform: Platform; channel: string; info: LiveInfo | null }[];
  live: boolean;
  viewers: number;
};

/** Junta o status e ordena: ao vivo primeiro (mais espectadores antes), depois a ordem definida e o nome. */
export function buildStreamerViews(streamers: Streamer[], live: LiveMap): StreamerView[] {
  return streamers
    .map((s) => {
      const channels = (
        [
          ["twitch", s.twitch_login],
          ["kick", s.kick_slug],
        ] as const
      )
        .filter((c): c is readonly [Platform, string] => Boolean(c[1]))
        .map(([platform, channel]) => ({ platform, channel, info: live ? (live[channelKey(platform, channel)] ?? null) : null }))
        // canal ao vivo primeiro (abre nele por padrão)
        .sort((a, b) => Number(Boolean(b.info?.live)) - Number(Boolean(a.info?.live)));
      const liveCh = channels.filter((c) => c.info?.live);
      return { ...s, channels, live: liveCh.length > 0, viewers: liveCh.reduce((t, c) => t + (c.info?.viewers ?? 0), 0) };
    })
    .sort((a, b) => Number(b.live) - Number(a.live) || b.viewers - a.viewers || a.sort_order - b.sort_order || a.name.localeCompare(b.name));
}

/** URL do player embutido (começa mudo, para o autoplay funcionar). A Twitch exige `parent` = domínio da página. */
export function playerUrl(platform: Platform, channel: string, host: string): string {
  return platform === "twitch"
    ? `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(host)}&autoplay=true&muted=true`
    : `https://player.kick.com/${encodeURIComponent(channel)}?autoplay=true&muted=true`;
}

/** Último frame salvo da live (bucket público streamer-frames); `?v=` troca a cada captura para não pegar cache velho. */
export function frameUrl(supabaseUrl: string, s: Pick<Streamer, "id" | "last_frame_at">): string | null {
  if (!s.last_frame_at) return null;
  return `${supabaseUrl}/storage/v1/object/public/streamer-frames/${s.id}.jpg?v=${encodeURIComponent(new Date(s.last_frame_at).getTime())}`;
}

export const FRAME_INTERVAL_MS = 10 * 60_000;
export const FRAME_HOSTS = ["static-cdn.jtvnw.net", "images.kick.com", "files.kick.com", "stream.kick.com"];

/** Thumbnail que pode ser baixada para virar o "último frame": https e de um host da Twitch/Kick. */
export function isAllowedFrameUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && FRAME_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`));
  } catch {
    return false;
  }
}

/** Streamers ao vivo cujo frame salvo é mais velho que FRAME_INTERVAL_MS (no máximo `limit` por vez). */
export function framesToCapture(views: StreamerView[], now: number, limit = 6): { id: number; thumbnail: string; avatar: string | null }[] {
  const out: { id: number; thumbnail: string; avatar: string | null }[] = [];
  for (const s of views) {
    if (!s.live) continue;
    if (s.last_frame_at && now - new Date(s.last_frame_at).getTime() < FRAME_INTERVAL_MS) continue;
    const ch = s.channels.find((c) => c.info?.live && c.info.thumbnail && isAllowedFrameUrl(c.info.thumbnail));
    if (!ch?.info?.thumbnail) continue;
    out.push({ id: s.id, thumbnail: ch.info.thumbnail, avatar: s.channels.map((c) => c.info?.avatar).find(Boolean) ?? null });
    if (out.length >= limit) break;
  }
  return out;
}

export const channelUrl = (platform: Platform, channel: string) =>
  platform === "twitch" ? `https://www.twitch.tv/${channel}` : `https://kick.com/${channel}`;
