import Image from "next/image";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { isAdmin } from "@/lib/route-data";

const item = "block rounded-md px-3 py-2 text-sm text-fg hover:bg-raised";

export async function MobileUserMenu() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link href="/" className="rounded-lg border border-line-strong px-3 py-1.5 text-xs font-semibold text-yellow">
        Entrar
      </Link>
    );
  }
  const admin = await isAdmin(user.id);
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
        <Link href="/rotas" className={item}>Rotas de hunt</Link>
        <Link href="/personagens" className={item}>Meus personagens</Link>
        <Link href="/conta" className={item}>Meus dados</Link>
        {admin && <Link href="/rotas/moderacao" className={item}>Moderação</Link>}
        <form action="/auth/signout" method="post">
          <button type="submit" className="block w-full rounded-md px-3 py-2 text-left text-sm text-negative hover:bg-raised">Sair</button>
        </form>
      </div>
    </details>
  );
}
