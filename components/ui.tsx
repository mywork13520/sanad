import type { ReactNode } from "react";
import { Icon } from "./icons";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>;
}

export function CardHead({
  title,
  subtitle,
  action,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="h-page">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

const tones: Record<string, string> = {
  primary: "bg-primary/10 text-primary border-primary/20",
  success: "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300",
  warning: "bg-amber-500/10 text-amber-700 border-amber-500/25 dark:text-amber-300",
  danger: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:text-rose-300",
  info: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-300",
  muted: "bg-muted text-muted-foreground border-border",
};

export function Pill({ tone = "muted", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`pill ${tones[tone]}`}>
      <span className="dot" />
      {children}
    </span>
  );
}

const statusTone: Record<string, keyof typeof tones> = {
  new: "info",
  scheduled: "primary",
  in_progress: "warning",
  on_hold: "muted",
  done: "success",
  cancelled: "danger",
};

export function StatusPill({ status, label }: { status: string; label: string }) {
  return <Pill tone={statusTone[status] ?? "muted"}>{label}</Pill>;
}

const priorityTone: Record<string, keyof typeof tones> = {
  urgent: "danger",
  high: "warning",
  normal: "info",
  low: "muted",
};

export function PriorityPill({ priority, label }: { priority: string; label: string }) {
  return <Pill tone={priorityTone[priority] ?? "muted"}>{label}</Pill>;
}

export function TypePill({ label }: { label: string }) {
  return <span className="pill border-border bg-muted text-muted-foreground">{label}</span>;
}

export function Avatar({
  name,
  color = "#0f766e",
  size = 28,
}: {
  name: string;
  color?: string | null;
  size?: number;
}) {
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        backgroundColor: `${color ?? "#0f766e"}1f`,
        color: color ?? "#0f766e",
      }}
      title={name}
    >
      {initials}
    </span>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "primary",
  trend,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: string;
  tone?: keyof typeof tones;
  trend?: ReactNode;
}) {
  return (
    <div className="card card-pad animate-fade-up">
      <div className="flex items-start justify-between">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span className={`grid size-8 place-items-center rounded-lg border ${tones[tone]}`}>
          <Icon name={icon} size={16} />
        </span>
      </div>
      <div className="mt-3 flex items-end gap-2">
        <span className="text-[26px] font-semibold leading-none tracking-tight">{value}</span>
        {trend}
      </div>
      {hint ? <p className="mt-2 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function Empty({ text, icon = "workOrders" }: { text: string; icon?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
        <Icon name={icon} size={18} />
      </span>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

export function Progress({ value, tone = "primary" }: { value: number; tone?: "primary" | "warning" | "danger" | "success" }) {
  const colors = {
    primary: "bg-primary",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
    success: "bg-emerald-500",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        className={`h-full rounded-full ${colors[tone]} transition-all duration-700`}
        style={{ width: `${Math.min(100, Math.max(2, value))}%` }}
      />
    </div>
  );
}

export function Meta({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-end text-sm font-medium">{value}</span>
    </div>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h3 className="mb-3 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{children}</h3>;
}
