import Link from "next/link";
import { redirect } from "next/navigation";
import { Avatar, Card, Empty, PageHeader, Progress } from "@/components/ui";
import { listTeam, pick } from "@/lib/data";
import { fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function TeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const team = await listTeam();
  const maxOpen = Math.max(1, ...team.map((m: any) => Number(m.open_count ?? 0)));

  return (
    <div>
      <PageHeader title={d("tm.title")} subtitle={d("tm.subtitle")} />

      {team.length === 0 ? (
        <Card><Empty text={d("tm.none")} icon="team" /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {team.map((m: any) => (
            <Card key={m.id} className="card-pad">
              <div className="flex items-center gap-3">
                <Avatar name={pick(locale, m.name_en, m.name_ar)} color={m.avatar_color} size={42} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{pick(locale, m.name_en, m.name_ar)}</p>
                  <p className="text-[12px] text-muted-foreground">{d(`tm.${m.role}`)}</p>
                </div>
                <span className={`pill ${m.role === "technician" ? "border-border bg-muted text-muted-foreground" : "border-primary/20 bg-primary/10 text-primary"}`}>
                  {m.phone}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y py-3 text-center">
                <div>
                  <p className="text-lg font-semibold tabular-nums">{fmtNumber(m.open_count, locale)}</p>
                  <p className="text-[11px] text-muted-foreground">{d("tm.open")}</p>
                </div>
                <div>
                  <p className="text-lg font-semibold tabular-nums">{fmtNumber(m.done_month, locale)}</p>
                  <p className="text-[11px] text-muted-foreground">{d("tm.doneMonth")}</p>
                </div>
                <div>
                  <p className="text-lg font-semibold tabular-nums">
                    {fmtNumber(Number(m.avg_hours ?? 0), locale)}
                    <span className="text-[11px] font-normal text-muted-foreground"> {d("common.hours")}</span>
                  </p>
                  <p className="text-[11px] text-muted-foreground">{d("tm.avg")}</p>
                </div>
              </div>

              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted-foreground">
                  <span>{d("tm.utilisation")}</span>
                  <span className="tabular-nums">
                    {fmtNumber((Number(m.open_count) / maxOpen) * 100, locale)}%
                  </span>
                </div>
                <Progress
                  value={(Number(m.open_count) / maxOpen) * 100}
                  tone={Number(m.open_count) === maxOpen && maxOpen > 2 ? "warning" : "primary"}
                />
              </div>

              <Link href={`/${locale}/work-orders?q=${encodeURIComponent(m.name_en)}`} className="btn-outline btn-sm mt-4 w-full">
                {d("wo.title")}
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
