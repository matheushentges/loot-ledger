import { describe, expect, it } from "vitest";
import { buildStreamerViews, frameUrl, framesToCapture, isAllowedFrameUrl, normalizeChannel, parseKickChannels, parseTwitchStreams, parseTwitchUsers, playerUrl, type Streamer } from "../src/lib/streamers";

describe("normalizeChannel", () => {
  it("aceita login, @login e URL", () => {
    expect(normalizeChannel("twitch", "Gaules")).toBe("gaules");
    expect(normalizeChannel("twitch", "https://www.twitch.tv/gaules?x=1")).toBe("gaules");
    expect(normalizeChannel("kick", "@meu-canal")).toBe("meu-canal");
    expect(normalizeChannel("kick", "kick.com/abc_def")).toBe("abc_def");
    expect(normalizeChannel("twitch", "no")).toBeNull();
    expect(normalizeChannel("twitch", "com espaço")).toBeNull();
  });
});

describe("parsers", () => {
  it("Twitch: só quem está em data fica ao vivo; thumbnail com tamanho", () => {
    const m = parseTwitchStreams(
      { data: [{ user_login: "Alpha", type: "live", title: "Hunt", viewer_count: 120, thumbnail_url: "https://x/{width}x{height}.jpg", game_name: "Tibia" }] },
      ["alpha", "beta"],
    );
    expect(m["twitch:alpha"]).toEqual({ live: true, title: "Hunt", viewers: 120, thumbnail: "https://x/640x360.jpg", category: "Tibia" });
    expect(m["twitch:beta"].live).toBe(false);
  });
  it("Kick: usa stream.is_live e ignora dados de stream offline", () => {
    const m = parseKickChannels(
      {
        data: [
          { slug: "gama", stream_title: "Ao vivo", category: { name: "Tibia" }, stream: { is_live: true, viewer_count: 30, thumbnail: "https://k/t.jpg" } },
          { slug: "delta", stream_title: "velho", stream: { is_live: false, viewer_count: 0, thumbnail: "x" } },
        ],
      },
      ["gama", "delta", "eps"],
    );
    expect(m["kick:gama"]).toEqual({ live: true, title: "Ao vivo", viewers: 30, thumbnail: "https://k/t.jpg", category: "Tibia", avatar: null });
    expect(m["kick:delta"]).toEqual({ live: false, title: null, viewers: null, thumbnail: null, category: null, avatar: null });
    expect(m["kick:eps"].live).toBe(false);
  });
});

describe("buildStreamerViews", () => {
  const s = (o: Partial<Streamer> & { id: number; name: string }): Streamer => ({ twitch_login: null, kick_slug: null, featured: false, sort_order: 0, last_frame_at: null, avatar_url: null, ...o });
  it("ao vivo primeiro, por espectadores, depois ordem e nome; canal ao vivo primeiro", () => {
    const list = [
      s({ id: 1, name: "Zeca", twitch_login: "zeca", sort_order: 0 }),
      s({ id: 2, name: "Ana", twitch_login: "ana", kick_slug: "ana-k" }),
      s({ id: 3, name: "Bruno", kick_slug: "bruno" }),
      s({ id: 4, name: "Caio", twitch_login: "caio", sort_order: -1 }),
    ];
    const live = {
      ...parseTwitchStreams({ data: [] }, ["zeca", "ana", "caio"]),
      ...parseKickChannels({ data: [{ slug: "ana-k", stream: { is_live: true, viewer_count: 10 } }, { slug: "bruno", stream: { is_live: true, viewer_count: 50 } }] }, ["ana-k", "bruno"]),
    };
    const v = buildStreamerViews(list, live);
    expect(v.map((x) => x.name)).toEqual(["Bruno", "Ana", "Caio", "Zeca"]);
    expect(v[1].channels[0].platform).toBe("kick");
  });
  it("sem status (null) mantém a ordem definida", () => {
    const v = buildStreamerViews([s({ id: 1, name: "B", kick_slug: "bbb" }), s({ id: 2, name: "A", kick_slug: "aaa" })], null);
    expect(v.map((x) => x.name)).toEqual(["A", "B"]);
    expect(v[0].channels[0].info).toBeNull();
  });
});

describe("playerUrl", () => {
  it("Twitch com parent e Kick pelo slug", () => {
    expect(playerUrl("twitch", "ana", "loot-ledger-mu.vercel.app")).toBe("https://player.twitch.tv/?channel=ana&parent=loot-ledger-mu.vercel.app&autoplay=true&muted=true");
    expect(playerUrl("kick", "ana-k", "x")).toBe("https://player.kick.com/ana-k?autoplay=true&muted=true");
  });
});

describe("último frame", () => {
  const base: Streamer = { id: 1, name: "A", twitch_login: "a_live", kick_slug: null, featured: false, sort_order: 0, last_frame_at: null, avatar_url: null };
  const thumb = "https://static-cdn.jtvnw.net/previews-ttv/live_user_a_live-640x360.jpg";
  const liveMap = { "twitch:a_live": { live: true, title: "t", viewers: 10, thumbnail: thumb, category: null, avatar: "https://static-cdn.jtvnw.net/a.png" } };
  const now = Date.parse("2026-12-03T18:00:00Z");

  it("só aceita thumbnails https da Twitch/Kick", () => {
    expect(isAllowedFrameUrl(thumb)).toBe(true);
    expect(isAllowedFrameUrl("https://images.kick.com/video_thumbnails/x.webp")).toBe(true);
    expect(isAllowedFrameUrl("http://static-cdn.jtvnw.net/x.jpg")).toBe(false);
    expect(isAllowedFrameUrl("https://evil.example/static-cdn.jtvnw.net.jpg")).toBe(false);
    expect(isAllowedFrameUrl("https://static-cdn.jtvnw.net.evil.example/x.jpg")).toBe(false);
  });

  it("captura quem está ao vivo sem frame ou com frame de mais de 10 min", () => {
    const views = buildStreamerViews([base], liveMap);
    expect(framesToCapture(views, now)).toEqual([{ id: 1, thumbnail: thumb, avatar: "https://static-cdn.jtvnw.net/a.png" }]);
    const recent = buildStreamerViews([{ ...base, last_frame_at: "2026-12-03T17:55:00Z" }], liveMap);
    expect(framesToCapture(recent, now)).toEqual([]);
    const old = buildStreamerViews([{ ...base, last_frame_at: "2026-12-03T17:40:00Z" }], liveMap);
    expect(framesToCapture(old, now)).toHaveLength(1);
  });

  it("não captura quem está offline", () => {
    const views = buildStreamerViews([base], { "twitch:a_live": { live: false, title: null, viewers: null, thumbnail: null, category: null } });
    expect(framesToCapture(views, now)).toEqual([]);
  });

  it("URL pública do frame muda a cada captura", () => {
    expect(frameUrl("https://x.supabase.co", base)).toBeNull();
    expect(frameUrl("https://x.supabase.co", { id: 7, last_frame_at: "2026-12-03T18:00:00Z" })).toBe(
      `https://x.supabase.co/storage/v1/object/public/streamer-frames/7.jpg?v=${Date.parse("2026-12-03T18:00:00Z")}`,
    );
  });

  it("lê a foto do canal da Twitch", () => {
    expect(parseTwitchUsers({ data: [{ login: "A_Live", profile_image_url: "https://static-cdn.jtvnw.net/a.png" }, { login: "b", profile_image_url: "http://x" }] })).toEqual({
      "twitch:a_live": "https://static-cdn.jtvnw.net/a.png",
    });
  });

  it("player começa mudo", () => {
    expect(playerUrl("twitch", "a", "site.com")).toContain("muted=true");
    expect(playerUrl("kick", "a", "site.com")).toContain("muted=true");
  });
});
