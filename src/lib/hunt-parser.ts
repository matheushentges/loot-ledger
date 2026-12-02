// Parser do texto do Hunt Analyser ("Copy to clipboard") do client do Tibia/OTServers.
// Função pura: roda no navegador (prévia) e no servidor (validação antes de salvar).

export type Counted = { name: string; count: number };

export type ParsedHunt = {
  /** Início/fim como horário local do jogador, sem fuso ("2025-11-28T21:04:12"). */
  startLocal: string | null;
  endLocal: string | null;
  durationSeconds: number;
  rawXp: number | null;
  xp: number | null;
  loot: number | null;
  supplies: number | null;
  balance: number | null;
  damage: number | null;
  healing: number | null;
  monsters: Counted[];
  items: Counted[];
};

export type ParseResult = { ok: true; hunt: ParsedHunt; warnings: string[] } | { ok: false; error: string };

const NUM = "(-?[\\d.,]+)";

function toNumber(s: string): number {
  // O client usa "," como separador de milhar; alguns servidores usam ".". Ambos são removidos.
  const n = Number(s.replace(/[.,\s]/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

function field(text: string, label: string): number | null {
  const m = text.match(new RegExp(`^\\s*${label}:\\s*${NUM}\\s*$`, "im"));
  if (!m) return null;
  const n = toNumber(m[1]);
  return Number.isNaN(n) ? null : n;
}

function parseList(lines: string[], startIdx: number): Counted[] {
  const out = new Map<string, number>();
  for (let i = startIdx + 1; i < lines.length; i++) {
    const m = lines[i].match(/^\s*([\d.,]+)x\s+(.+?)\s*$/i);
    if (!m) {
      if (lines[i].trim() === "" || /^\s/.test(lines[i])) continue;
      break; // próxima seção
    }
    const name = m[2].replace(/^(an?|the)\s+/i, "").toLowerCase();
    out.set(name, (out.get(name) ?? 0) + toNumber(m[1]));
  }
  return [...out].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}

function isoLocal(date: string, time: string) {
  return `${date}T${time}`;
}

export function parseHuntLog(input: string): ParseResult {
  const text = input.replace(/\r\n?/g, "\n").trim();
  if (!text) return { ok: false, error: "Cole o texto do Hunt Analyser." };
  if (text.length > 100_000) return { ok: false, error: "Texto grande demais para um Hunt Analyser." };
  if (/^\s*Loot Type:/im.test(text) || /^\s*Leader:/im.test(text)) {
    return { ok: false, error: "Isso parece o Party Hunt Analyser. Por enquanto só aceitamos o Hunt Analyser individual." };
  }

  const warnings: string[] = [];
  const session = text.match(/Session data:\s*From\s*(\d{4}-\d{2}-\d{2}),\s*(\d{2}:\d{2}:\d{2})\s*to\s*(\d{4}-\d{2}-\d{2}),\s*(\d{2}:\d{2}:\d{2})/i);
  const startLocal = session ? isoLocal(session[1], session[2]) : null;
  const endLocal = session ? isoLocal(session[3], session[4]) : null;

  let durationSeconds = 0;
  if (startLocal && endLocal) {
    durationSeconds = Math.round((Date.parse(`${endLocal}Z`) - Date.parse(`${startLocal}Z`)) / 1000);
  }
  if (durationSeconds <= 0) {
    const dur = text.match(/^\s*Session:\s*(\d+):(\d{2})h?\s*$/im);
    if (dur) durationSeconds = Number(dur[1]) * 3600 + Number(dur[2]) * 60;
  }
  if (durationSeconds <= 0) return { ok: false, error: "Não encontrei a duração da sessão (linhas \"Session data\" ou \"Session\")." };

  const rawXp = field(text, "Raw XP Gain");
  const xp = field(text, "XP Gain");
  const loot = field(text, "Loot");
  const supplies = field(text, "Supplies");
  let balance = field(text, "Balance");
  const damage = field(text, "Damage");
  const healing = field(text, "Healing");

  if (rawXp == null && xp == null && loot == null) {
    return { ok: false, error: "Não reconheci o formato. Copie pelo botão de copiar do Hunt Analyser e cole aqui sem editar." };
  }
  // Valores fora da realidade distorcem as médias da comunidade: recusamos em vez de salvar.
  if (durationSeconds > 24 * 3600) return { ok: false, error: "Sessões com mais de 24h não são aceitas. Divida a hunt em sessões menores." };
  const xpPerHour = ((xp ?? rawXp ?? 0) * 3600) / durationSeconds;
  if (xpPerHour > 100_000_000) return { ok: false, error: "XP/h acima de 100M parece um erro no log. Confira o texto colado." };
  if (balance == null && loot != null && supplies != null) {
    balance = loot - supplies;
    warnings.push("Balance calculado a partir de Loot − Supplies.");
  }
  if (!session) warnings.push("Sem a linha \"Session data\": a data da hunt fica como a data da importação.");

  const lines = text.split("\n");
  const killedIdx = lines.findIndex((l) => /^\s*Killed Monsters:\s*$/i.test(l));
  const lootedIdx = lines.findIndex((l) => /^\s*Looted Items:\s*$/i.test(l));
  const monsters = killedIdx >= 0 ? parseList(lines, killedIdx) : [];
  const items = lootedIdx >= 0 ? parseList(lines, lootedIdx) : [];
  if (monsters.length === 0) warnings.push("Nenhum monstro listado em \"Killed Monsters\".");

  return {
    ok: true,
    warnings,
    hunt: { startLocal, endLocal, durationSeconds, rawXp, xp, loot, supplies, balance, damage, healing, monsters, items },
  };
}

/** Texto normalizado usado no hash de deduplicação. */
export function normalizeForHash(input: string) {
  return input.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
}

export function perHour(value: number | null, seconds: number): number | null {
  if (value == null || seconds <= 0) return null;
  return Math.round((value * 3600) / seconds);
}

export function formatCompact(n: number | null): string {
  if (n == null) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}${Math.round(abs / 1e3)}k`;
  return `${n}`;
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
