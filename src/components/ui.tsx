import Link from "next/link";
import type { ReactNode } from "react";
import { TibiaIcon } from "@/components/tibia-icon";
import type { TibiaIconKey } from "@/lib/tibia-icons";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold md:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Card({ title, right, children, className = "" }: { title?: string; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center gap-3">
          <h2 className="flex-1 text-[15px] font-semibold">{title}</h2>
          {right && <span className="text-xs text-muted">{right}</span>}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line-strong bg-surface px-6 py-12 text-center">
      <p className="text-base font-semibold">{title}</p>
      {children && <div className="max-w-md text-sm text-muted">{children}</div>}
      {action}
    </div>
  );
}

export function Chip({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "yellow" | "positive" | "info" }) {
  const color = { muted: "text-muted", yellow: "text-yellow", positive: "text-positive", info: "text-info" }[tone];
  return <span className={`inline-flex rounded-full border border-line-strong bg-raised px-2 py-0.5 text-[11px] font-semibold ${color}`}>{children}</span>;
}

export function ButtonLink({ href, children, variant = "secondary" }: { href: string; children: ReactNode; variant?: "primary" | "secondary" }) {
  const cls =
    variant === "primary"
      ? "bg-yellow text-ink hover:brightness-110"
      : "border border-line-strong bg-surface text-fg hover:bg-raised";
  return (
    <Link href={href} className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-semibold ${cls}`}>
      {children}
    </Link>
  );
}

export function Stars({ value }: { value: number | null }) {
  if (value == null) return <span className="text-faint">—</span>;
  const full = Math.max(0, Math.min(5, value));
  return (
    <span role="img" aria-label={`${full} de 5`} className="inline-flex items-center gap-px align-[-2px]">
      {Array.from({ length: 5 }, (_, i) => (
        <TibiaIcon key={i} name={i < full ? "ind.star" : "ind.star-empty"} size={13} className={i < full ? "" : "opacity-50"} />
      ))}
    </span>
  );
}

/** Número de destaque com rótulo (dashboard, sessão, perfil). `hint` aparece pequeno embaixo. */
export function StatTile({ label, value, icon, hint, tone }: { label: string; value: ReactNode; icon?: TibiaIconKey; hint?: ReactNode; tone?: "positive" | "negative" }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4 md:p-5">
      <p className="flex items-center gap-1.5 text-[13px] text-muted">
        {icon && <TibiaIcon name={icon} size={16} />}
        {label}
      </p>
      <p className={`mt-2 font-mono text-2xl font-medium md:text-[28px] ${tone === "positive" ? "text-positive" : tone === "negative" ? "text-negative" : ""}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-faint">{hint}</p>}
    </div>
  );
}
