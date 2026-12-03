// "Dia de jogo" do boost do RubinOT: troca no server save, às 10:00 de Brasília (UTC-3, sem horário de verão).
// Antes das 10:00 ainda vale o boost do dia anterior.
const OFFSET_MS = (3 + 10) * 3_600_000;

export function gameDay(now: Date): string {
  return new Date(now.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}
