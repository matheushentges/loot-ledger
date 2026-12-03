import { describe, expect, it } from "vitest";
import { buildStreamerViews, normalizeChannel, parseKickChannels, parseTwitchStreams, playerUrl, type Streamer } from "../src/lib/streamers";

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
    expect(m["kick:gama"]).toEqual({ live: true, title: "Ao vivo", viewers: 30, thumbnail: "https://k/t.jpg", category: "Tibia" });
    expect(m["kick:delta"]).toEqual({ live: false, title: null, viewers: null, thumbnail: null, category: null });
    expect(m["kick:eps"].live).toBe(false);
  });
});

describe("buildStreamerViews", () => {
  const s = (o: Partial<Streamer> & { id: number; name: string }): Streamer => ({ twitch_login: null, kick_slug: null, featured: false, sort_order: 0, ...o });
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
    expect(playerUrl("twitch", "ana", "loot-ledger-mu.vercel.app")).toBe("https://player.twitch.tv/?channel=ana&parent=loot-ledger-mu.vercel.app&autoplay=true");
    expect(playerUrl("kick", "ana-k", "x")).toBe("https://player.kick.com/ana-k?autoplay=true");
  });
});
