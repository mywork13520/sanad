import { redirect } from "next/navigation";
import { BarChart, Donut, Legend } from "@/components/charts";
import { Avatar, Card, CardHead, Empty, PageHeader, Progress, StatCard } from "@/components/ui";
import { getReports, pick } from "@/lib/data";
import { fmtNumber, isLocale, money, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const TYPE_COLORS: Record<string, string> = { corrective: "#d97706", preventive: "#0f766e", inspection: "#0284c7" };
const PRIORITY_COLORS: Record<string, string> = { urgent: "#e11d48", high: "#d97706", normal: "#0284c7", low: "#71717a" };

export default async function ReportsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const r = await getReports();
  const totals = r.totals ?? {};

  const done = Number(totals.done ?? 0);
  const within = Number(totals.within_sla ?? 0);
  const breached = Number(totals.breached ?? 0);
  const compliance = done ? Math.round((within / done) * 100) : 0;
  const mttr = Number(totals.mttr ?? 0);

  const typeSegments = r.byType.map((x: any) => ({
    label: d(`type.${x.type}`),
    value: Number(x.total),
    color: TYPE_COLORS[x.type] ?? "#71717a",
  }));
  const priorityBars = ["urgent", "high", "normal", "low"].map((p) => ({
    label: d(`priority.${p}`),
    value: Number(r.byPriority.find((x: any) => x.priority === p)?.total ?? 0),
  }));

  return (
    <div className="space-y-5">
      <PageHeader title={d("rp.title")} subtitle={d("rp.subtitle")} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={d("rp.slaCompliance")} value={`${fmtNumber(compliance, locale)}%`} icon="shield" tone={compliance >= 85 ? "success" : "warning"} hint={`${fmtNumber(within, locale)} ${d("rp.withinSla")} · ${fmtNumber(breached, locale)} ${d("rp.breached")}`} />
        <StatCard label={d("rp.mttr")} value={`${fmtNumber(mttr, locale)} ${d("common.hours")}`} icon="clock" tone="info" hint={`${fmtNumber(done, locale)} ${d("rp.completedOrders")}`} />
        <StatCard label={d("rp.orders")} value={fmtNumber(done + breached, locale)} icon="workOrders" tone="primary" hint={locale === "ar" ? "آخر ٩٠ يومًا" : "Last 90 days"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHead title={d("rp.volumeType")} subtitle={locale === "ar" ? "آخر ٩٠ يومًا" : "Last 90 days"} />
          <div className="flex items-center gap-5 px-5 pb-5">
            <Donut
              segments={typeSegments}
              center={
                <span>
                  <span className="block text-lg font-semibold leading-none">
                    {fmtNumber(typeSegments.reduce((s: number, x: any) => s + x.value, 0), locale)}
                  </span>
                  <span className="block text-[10.5px] text-muted-foreground">{d("rp.orders")}</span>
                </span>
              }
            />
            <div className="min-w-0 flex-1">
              <Legend items={typeSegments.map((s: any) => ({ label: s.label, value: fmtNumber(s.value, locale), color: s.color }))} />
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-7">
          <CardHead title={d("rp.volumePriority")} subtitle={locale === "ar" ? "آخر ٩٠ يومًا" : "Last 90 days"} />
          <BarChart data={priorityBars} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-6">
          <CardHead title={d("rp.topAssets")} />
          {r.topAssets.length === 0 ? (
            <Empty text={d("rp.noData")} icon="assets" />
          ) : (
            <div className="overflow-x-auto border-t">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{d("common.asset")}</th>
                    <th>{d("rp.orders")}</th>
                    <th>{d("type.corrective")}</th>
                  </tr>
                </thead>
                <tbody>
                  {r.topAssets.map((a: any) => (
                    <tr key={a.code}>
                      <td>
                        <span className="block text-[11.5px] text-muted-foreground">{a.code}</span>
                        <span className="block max-w-[15rem] truncate font-medium">{pick(locale, a.name_en, a.name_ar)}</span>
                      </td>
                      <td className="tabular-nums">{fmtNumber(a.total, locale)}</td>
                      <td className="tabular-nums text-muted-foreground">{fmtNumber(a.corrective, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden lg:col-span-6">
          <CardHead title={d("rp.partsUsage")} subtitle={locale === "ar" ? "آخر ٩٠ يومًا" : "Last 90 days"} />
          {r.partsUsage.length === 0 ? (
            <Empty text={d("rp.noData")} icon="inventory" />
          ) : (
            <div className="overflow-x-auto border-t">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{d("common.name")}</th>
                    <th>{d("common.qty")}</th>
                    <th>{d("in.value")}</th>
                  </tr>
                </thead>
                <tbody>
                  {r.partsUsage.map((p: any) => (
                    <tr key={p.sku}>
                      <td>
                        <span className="block text-[11.5px] text-muted-foreground">{p.sku}</span>
                        <span className="block max-w-[14rem] truncate font-medium">{pick(locale, p.name_en, p.name_ar)}</span>
                      </td>
                      <td className="tabular-nums">
                        {fmtNumber(p.qty, locale)} <span className="text-[11px] text-muted-foreground">{pick(locale, p.unit_en, p.unit_ar)}</span>
                      </td>
                      <td className="whitespace-nowrap tabular-nums text-muted-foreground">{money(p.value, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHead title={d("rp.techPerf")} subtitle={locale === "ar" ? "أوامر مكتملة في آخر ٩٠ يومًا" : "Completed orders, last 90 days"} />
        {r.techPerf.length === 0 ? (
          <Empty text={d("rp.noData")} icon="team" />
        ) : (
          <div className="overflow-x-auto border-t">
            <table className="table-base min-w-[640px]">
              <thead>
                <tr>
                  <th>{d("common.technician")}</th>
                  <th>{d("rp.orders")}</th>
                  <th>{d("rp.withinSla")}</th>
                  <th>{d("rp.mttr")}</th>
                </tr>
              </thead>
              <tbody>
                {r.techPerf.map((tech: any) => {
                  const pct = tech.total ? Math.round((Number(tech.within_sla) / Number(tech.total)) * 100) : 0;
                  return (
                    <tr key={tech.name_en}>
                      <td>
                        <span className="flex items-center gap-2">
                          <Avatar name={pick(locale, tech.name_en, tech.name_ar)} color={tech.avatar_color} size={26} />
                          <span className="font-medium">{pick(locale, tech.name_en, tech.name_ar)}</span>
                        </span>
                      </td>
                      <td className="tabular-nums">{fmtNumber(tech.total, locale)}</td>
                      <td className="w-48">
                        <div className="flex items-center gap-2">
                          <span className="text-[12.5px] tabular-nums">{fmtNumber(pct, locale)}%</span>
                          <div className="w-20">
                            <Progress value={pct} tone={pct >= 85 ? "success" : pct >= 60 ? "warning" : "danger"} />
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap tabular-nums text-muted-foreground">
                        {fmtNumber(Number(tech.avg_hours ?? 0), locale)} {d("common.hours")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
