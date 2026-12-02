import Image from "next/image";
import Link from "next/link";
import { getCurrentUser, getMyCharacters, VOCATION_LABEL } from "@/lib/auth";

export async function UserPanel() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/" className="rounded-xl border border-line bg-raised p-3.5 text-sm font-medium text-yellow hover:underline">
        Entrar com Discord
      </Link>
    );
  }
  const [active] = await getMyCharacters();

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-line bg-raised p-3.5">
        <p className="text-[10px] font-semibold tracking-[0.08em] text-faint">PERSONAGEM ATIVO</p>
        {active ? (
          <>
            <p className="mt-1.5 text-sm font-semibold">{active.name}</p>
            <p className="text-xs text-muted">
              {active.vocation ? VOCATION_LABEL[active.vocation] : "Vocação ?"} · Level {active.level ?? "?"}
            </p>
          </>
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
          <Link href="/conta" className="text-[11px] text-muted hover:text-yellow hover:underline">Meus dados</Link>
        </div>
        <form action="/auth/signout" method="post">
          <button type="submit" className="text-[11px] text-muted hover:text-negative">
            Sair
          </button>
        </form>
      </div>
    </div>
  );
}
