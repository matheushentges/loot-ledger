import { TibiaIcon } from "@/components/tibia-icon";
import { SUPPORT } from "@/lib/support";
import { CopyButton } from "./copy-button";

/** As duas formas de apoiar (usado no modal e na página Sobre). */
export function SupportOptions() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="ti-host flex flex-col gap-3 rounded-xl border border-line bg-ink p-4">
        <div className="flex items-center gap-2">
          <TibiaIcon name="ind.crystal" size={18} />
          <h3 className="font-semibold">Rubini Coins</h3>
        </div>
        <p className="text-sm text-muted">Transfira Rubini Coins no RubinOT para o personagem:</p>
        <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
          <TibiaIcon name="outfit.none" size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{SUPPORT.character}</p>
            <p className="text-xs text-muted">Mundo {SUPPORT.world}</p>
          </div>
          <CopyButton text={SUPPORT.character} label="Copiar nome" />
        </div>
        <p className="text-[11px] text-faint">Confira o nome e o mundo antes de enviar: transferências no jogo não podem ser desfeitas.</p>
      </div>
      <div className={`flex flex-col gap-3 rounded-xl border border-line bg-ink p-4 ${SUPPORT.livepixUrl ? "" : "opacity-60"}`}>
        <div className="flex items-center gap-2">
          <TibiaIcon name="ind.gold" size={18} />
          <h3 className="font-semibold">Pix</h3>
          {!SUPPORT.livepixUrl && <span className="rounded bg-raised px-1.5 py-0.5 text-[10px] font-semibold text-muted">EM BREVE</span>}
        </div>
        <p className="text-sm text-muted">Contribua com qualquer valor via Pix pelo Livepix, com uma mensagem se quiser.</p>
        {SUPPORT.livepixUrl ? (
          <a href={SUPPORT.livepixUrl} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-yellow px-4 py-2.5 text-center text-sm font-bold text-ink hover:brightness-110">
            Apoiar com Pix
          </a>
        ) : (
          <span className="rounded-lg border border-dashed border-line-strong px-4 py-2.5 text-center text-sm text-faint">Disponível em breve</span>
        )}
        <p className="text-[11px] text-faint">O pagamento acontece no Livepix; o Loot Ledger não recebe seus dados de pagamento.</p>
      </div>
    </div>
  );
}
