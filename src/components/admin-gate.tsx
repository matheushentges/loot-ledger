import { requireOwner } from "@/lib/admin";

/** Envolve uma página de admin inteira (título incluso): quem não é o dono vê só o 404. Use dentro de <Suspense>. */
export async function AdminGate({ back, children }: { back: string; children: React.ReactNode }) {
  await requireOwner(back);
  return <>{children}</>;
}
