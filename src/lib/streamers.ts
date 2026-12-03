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
};

export type LiveInfo = { live: boolean; title: string | null; viewers: number | null; thumbnail: string | null; category: string | null };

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

type KickChannel = { slug?: string; stream_title?: string; category?: { name?: string } | null; stream?: { is_live?: boolean; viewer_count?: number; thumbnail?: string } | null };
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

/** URL do player embutido. A Twitch exige `parent` = domínio da página. */
export function playerUrl(platform: Platform, channel: string, host: string): string {
  return platform === "twitch"
    ? `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(host)}&autoplay=true`
    : `https://player.kick.com/${encodeURIComponent(channel)}?autoplay=true`;
}

export const channelUrl = (platform: Platform, channel: string) =>
  platform === "twitch" ? `https://www.twitch.tv/${channel}` : `https://kick.com/${channel}`;
