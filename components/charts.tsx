import type { ReactNode } from "react";

export function BarChart({
  data,
  height = 190,
  accent = "hsl(var(--primary))",
}: {
  data: { label: string; value: number; sub?: number }[];
  height?: number;
  accent?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="px-5 pb-5">
      <div className="relative" style={{ height }}>
        <div className="absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="border-t border-border/60" />
          ))}
        </div>
        <div className="relative flex h-full items-end gap-2 sm:gap-3">
          {data.map((d, i) => (
            <div key={`${d.label}-${i}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <span className="text-[11px] font-medium tabular-nums text-muted-foreground opacity-0 transition group-hover:opacity-100">
                {d.value}
              </span>
              <div
                className="w-full origin-bottom animate-rise rounded-t-md transition-[filter] group-hover:brightness-110"
                style={{
                  height: `${Math.max(3, (d.value / max) * 100)}%`,
                  background: accent,
                  opacity: 0.9,
                  animationDelay: `${i * 55}ms`,
                }}
                title={`${d.label}: ${d.value}`}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex gap-2 sm:gap-3">
        {data.map((d, i) => (
          <div key={`${d.label}-l-${i}`} className="flex-1 text-center text-[11px] text-muted-foreground">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Donut({
  segments,
  size = 156,
  thickness = 14,
  center,
}: {
  segments: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  center?: ReactNode;
}) {
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--muted))" strokeWidth={thickness} />
        {segments.map((s, i) => {
          const len = (s.value / total) * c;
          const el = (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
              strokeDashoffset={-offset}
              strokeLinecap="round"
              style={{ transition: "stroke-dasharray .8s ease" }}
            />
          );
          offset += len;
          return el;
        })}
      </svg>
      {center ? <div className="absolute inset-0 grid place-items-center text-center">{center}</div> : null}
    </div>
  );
}

export function Legend({
  items,
}: {
  items: { label: string; value: ReactNode; color?: string }[];
}) {
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: it.color ?? "hsl(var(--muted-foreground))" }} />
            {it.label}
          </span>
          <span className="font-medium tabular-nums">{it.value}</span>
        </li>
      ))}
    </ul>
  );
}
