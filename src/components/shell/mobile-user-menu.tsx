import Image from "next/image";
import Link from "next/link";
import { TibiaIcon } from "@/components/tibia-icon";
import { LoginTrigger } from "@/components/auth/login-prompt";
import { getCurrentUser } from "@/lib/auth";
import { isOwner } from "@/lib/admin";

const item = "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm text-fg hover:bg-raised";

export async function MobileUserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <LoginTrigger className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-yellow">
        Entrar
      </LoginTrigger>
    );
  }
  const admin = await isOwner();
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center rounded-full [&::-webkit-details-marker]:hidden" aria-label="Menu da conta">
        {user.avatarUrl ? (
          <Image src={user.avatarUrl} alt="" width={30} height={30} className="rounded-full" />
        ) : (
          <span className="grid size-[30px] place-items-center rounded-full bg-blue text-sm font-semibold">{user.username.slice(0, 1).toUpperCase()}</span>
        )}
      </summary>
      <div className="absolute right-0 z-[1000] mt-2 w-56 rounded-xl border border-line-strong bg-surface p-2 shadow-xl">
        <p className="truncate px-3 py-1.5 text-xs text-muted">{user.username}</p>
        <Link href="/sessoes" className={item}><TibiaIcon name="ind.gold" size={20} />Minhas hunts</Link>
        <Link href="/rotas" className={item}><TibiaIcon name="nav.routes" size={20} />Rotas de hunt</Link>
        <Link href="/comunidade" className={item}><TibiaIcon name="nav.community" size={20} />Comunidade</Link>
        <Link href="/streamers" className={item}><TibiaIcon name="nav.streamers" size={20} />Streamers</Link>
        <Link href="/personagens" className={item}><TibiaIcon name="outfit.none" size={20} />Meus personagens</Link>
        <Link href="/conta" className={item}><TibiaIcon name="ui.account" size={20} />Meus dados</Link>
        <Link href="/sobre" className={item}><TibiaIcon name="ui.help" size={20} />Sobre o projeto</Link>
        {admin && <Link href="/rotas/moderacao" className={item}><TibiaIcon name="ui.moderation" size={20} />Moderação</Link>}
        {admin && <Link href="/sobre/apoiadores" className={item}><TibiaIcon name="ind.crystal" size={20} />Apoiadores</Link>}
        {admin && <Link href="/streamers/admin" className={item}><TibiaIcon name="ind.crystal" size={20} />Streamers (admin)</Link>}
        {admin && <Link href="/admin/boosted" className={item}><TibiaIcon name="marker.skull" size={20} />Boostados do dia</Link>}
        {admin && <Link href="/admin/usuarios" className={item}><TibiaIcon name="ui.account" size={20} />Usuários</Link>}
        {admin && <Link href="/admin/registro" className={item}><TibiaIcon name="ui.moderation" size={20} />Registro de ações</Link>}
        <form action="/auth/signout" method="post">
          <button type="submit" className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-negative hover:bg-raised"><TibiaIcon name="ui.logout" size={20} />Sair</button>
        </form>
      </div>
    </details>
  );
}
