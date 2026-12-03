import Image from "next/image";
import Link from "next/link";
import { TibiaIcon } from "@/components/tibia-icon";
import { LoginTrigger } from "@/components/auth/login-prompt";
import { getCurrentUser, getMyCharacters, VOCATION_LABEL } from "@/lib/auth";
import { outfitFor } from "@/lib/tibia-icons";

export async function UserPanel() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <LoginTrigger className="rounded-xl border border-line bg-raised p-3.5 text-left text-sm font-medium text-yellow hover:underline">
        Entrar com Discord
      </LoginTrigger>
    );
  }
  const [active] = await getMyCharacters();

  return (
    <div className="flex flex-col gap-3">
      <div className="ti-host rounded-xl border border-line bg-raised p-3.5">
        <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">PERSONAGEM ATIVO</p>
        {active ? (
          <div className="mt-1.5 flex items-center gap-2.5">
            <TibiaIcon name={outfitFor(active.vocation)} size={36} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{active.name}</p>
              <p className="text-xs text-muted">
                {active.vocation ? VOCATION_LABEL[active.vocation] : "Vocação ?"} · Level {active.level ?? "?"}
              </p>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-1.5 text-sm font-semibold">Nenhum personagem</p>
            <Link href="/onboarding" className="text-xs text-muted hover:text-yellow hover:underline">
              Cadastrar personagem
            </Link>
          </>
        )}
      </div>
      <div className="flex items-center gap-2.5 px-1.5">
        {user.avatarUrl ? (
          <Image src={user.avatarUrl} alt="" width={32} height={32} className="rounded-full" />
        ) : (
          <span className="grid size-8 place-items-center rounded-full bg-blue text-sm font-semibold">
            {user.username.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium">{user.username}</p>
          <Link href="/conta" className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-yellow hover:underline">
            <TibiaIcon name="ui.account" size={14} />
            Meus dados
          </Link>
        </div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-negative">
            <TibiaIcon name="ui.logout" size={16} />
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}
