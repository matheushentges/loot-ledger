import Link from "next/link";
import { requireOwner } from "@/lib/admin";
import { ADMIN_HOME } from "@/lib/admin-links";

/** Envolve uma página de admin inteira (título incluso): quem não é o dono vê só o 404. Use dentro de <Suspense>. */
export async function AdminGate({ back, children }: { back: string; children: React.ReactNode }) {
  await requireOwner(back);
  return (
    <>
      {back !== ADMIN_HOME && (
        <Link href={ADMIN_HOME} className="mb-3 inline-flex text-xs font-medium text-muted hover:text-yellow">
          ← Painel admin
        </Link>
      )}
      {children}
    </>
  );
}
