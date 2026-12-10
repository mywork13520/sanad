import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart, Donut, Legend } from "@/components/charts";
import { Icon } from "@/components/icons";
import { Reveal } from "@/components/reveal";
import { Avatar, Card, CardHead, Empty, PageHeader, PriorityPill, Progress, StatCard } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { getDashboard, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t, timeLeft } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, string> = {
  new: "#0284c7",
  scheduled: "#0f766e",
  in_progress: "#d97706",
  on_hold: "#71717a",
  done: "#059669",
  cancelled: "#e11d48",
};

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const session = await getSession();
  const data = await getDashboard();

  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Africa/Cairo" }).format(new Date())
  );
  const greeting = hour < 12 ? d("dash.morning") : hour < 17 ? d("dash.afternoon") : d("dash.evening");
  const firstName = (session?.name ?? "").split(" ")[0];

  const kpis = data.kpis ?? {};
  const doneMonth = Number(kpis.done_month ?? 0);
  const donePrev = Number(kpis.done_prev ?? 0);
  const delta = donePrev ? Math.round(((doneMonth - donePrev) / donePrev) * 100) : 0;
  const done90 = Number(kpis.done_90 ?? 0);
  const within90 = Number(kpis.within_90 ?? 0);
  const compliance = done90 ? Math.round((within90 / done90) * 100) : 0;

  const weekly = data.weekly.map((w: any) => ({
    label: new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", {
      day: "2-digit",
      month: "short",
      numberingSystem: "latn",
      timeZone: "Africa/Cairo",
    }).format(new Date(w.week_start)),
    value: Number(w.total ?? 0),
  }));

  const statusSegments = data.byStatus
    .filter((s: any) => Number(s.total) > 0)
    .map((s: any) => ({ label: d(`status.${s.status}`), value: Number(s.total), color: STATUS_COLORS[s.status] ?? "#71717a" }));
  const totalOrders = statusSegments.reduce((sum: number, s: any) => sum + s.value, 0);
  const loadMax = Math.max(1, ...data.techLoad.map((x: any) => Number(x.open_count ?? 0)));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${greeting}, ${firstName}`}
        subtitle={`${fmtDate(new Date(), locale, false)} · ${d("dash.subtitle")}`}
      >
        <Link href={`/${locale}/work-orders/new`} className="btn-primary">
          <Icon name="plus" size={16} />
          {d("dash.newWorkOrder")}
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={d("dash.kpiOpen")} value={fmtNumber(kpis.open ?? 0, locale)} hint={d("dash.kpiOpenHint")} icon="workOrders" tone="info" />
        <StatCard
          label={d("dash.kpiOverdue")}
          value={fmtNumber(kpis.overdue_pm ?? 0, locale)}
          hint={d("dash.kpiOverdueHint")}
          icon="maintenance"
          tone={Number(kpis.overdue_pm ?? 0) > 0 ? "danger" : "success"}
        />
        <StatCard
          label={d("dash.kpiSla")}
          value={fmtNumber(kpis.sla_risk ?? 0, locale)}
          hint={d("dash.kpiSlaHint")}
          icon="clock"
          tone={Number(kpis.sla_risk ?? 0) > 0 ? "warning" : "success"}
        />
        <StatCard
          label={d("dash.kpiCompleted")}
          value={fmtNumber(doneMonth, locale)}
          hint={d("dash.kpiCompletedHint")}
          icon="check"
          tone="success"
          trend={
            delta !== 0 ? (
              <span className={`text-[11px] font-medium ${delta > 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                {delta > 0 ? "+" : ""}
                {delta}%
              </span>
            ) : null
          }
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Reveal className="lg:col-span-8">
          <Card className="h-full">
            <CardHead title={d("dash.weeklyTitle")} subtitle={d("dash.weeklySub")} />
            <BarChart data={weekly} />
          </Card>
        </Reveal>

        <Reveal delay={80} className="lg:col-span-4">
          <Card className="h-full">
            <CardHead title={d("dash.byStatus")} />
            <div className="flex items-center gap-5 px-5 pb-5">
              <Donut
                segments={statusSegments}
                center={
                  <span>
                    <span className="block text-lg font-semibold leading-none">{fmtNumber(totalOrders, locale)}</span>
                    <span className="block text-[10.5px] text-muted-foreground">{d("wo.total")}</span>
                  </span>
                }
              />
              <div className="min-w-0 flex-1">
                <Legend
                  items={statusSegments.map((s: any) => ({ label: s.label, value: fmtNumber(s.value, locale), color: s.color }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 border-t px-5 py-3 text-center">
              <div>
                <p className="text-[11px] text-muted-foreground">{d("dash.slaCompliance")}</p>
                <p className="text-base font-semibold">{fmtNumber(compliance, locale)}%</p>
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground">{d("dash.avgResolution")}</p>
                <p className="text-base font-semibold">
                  {fmtNumber(kpis.mttr_hours ?? 0, locale)} {d("common.hours")}
                </p>
              </div>
            </div>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Reveal className="lg:col-span-7">
          <Card className="h-full overflow-hidden">
            <CardHead
              title={d("dash.queueTitle")}
              subtitle={d("dash.queueSub")}
              action={
                <Link href={`/${locale}/work-orders?status=open`} className="btn-ghost btn-sm text-[12.5px]">
                  {d("dash.viewAll")}
                </Link>
              }
            />
            {data.queue.length === 0 ? (
              <Empty text={d("dash.nothing")} />
            ) : (
              <table className="table-base">
                <thead>
                  <tr>
                    <th>{d("wo.code")}</th>
                    <th className="hidden sm:table-cell">{d("common.customer")}</th>
                    <th>{d("common.priority")}</th>
                    <th>{d("wo.sla")}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.queue.map((wo: any) => {
                    const left = timeLeft(wo.sla_due_at, locale);
                    return (
                      <tr key={wo.id}>
                        <td>
                          <Link href={`/${locale}/work-orders/${wo.id}`} className="block max-w-[15rem]">
                            <span className="block text-[12.5px] font-medium text-muted-foreground">{wo.code}</span>
                            <span className="block truncate font-medium">{pick(locale, wo.title_en, wo.title_ar)}</span>
                          </Link>
                        </td>
                        <td className="hidden text-muted-foreground sm:table-cell">{pick(locale, wo.customer_en, wo.customer_ar)}</td>
                        <td>
                          <PriorityPill priority={wo.priority} label={d(`priority.${wo.priority}`)} />
                        </td>
                        <td>
                          <span
                            className={`text-[12.5px] font-medium ${
                              left.tone === "danger"
                                ? "text-rose-600 dark:text-rose-400"
                                : left.tone === "warning"
                                ? "text-amber-600 dark:text-amber-400"
                                : "text-muted-foreground"
                            }`}
                          >
                            {left.text}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </Card>
        </Reveal>

        <Reveal delay={80} className="lg:col-span-5">
          <Card className="h-full">
            <CardHead
              title={d("dash.loadTitle")}
              subtitle={d("dash.loadSub")}
              action={
                <Link href={`/${locale}/team`} className="btn-ghost btn-sm text-[12.5px]">
                  {d("dash.viewAll")}
                </Link>
              }
            />
            <ul className="space-y-3 px-5 pb-5">
              {data.techLoad.map((tech: any) => (
                <li key={tech.id} className="flex items-center gap-3">
                  <Avatar name={pick(locale, tech.name_en, tech.name_ar)} color={tech.avatar_color} size={30} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-[13px] font-medium">{pick(locale, tech.name_en, tech.name_ar)}</span>
                      <span className="text-[11.5px] text-muted-foreground">
                        {fmtNumber(tech.open_count, locale)} {d("common.open")} · {fmtNumber(tech.done_month, locale)}{" "}
                        {d("dash.completedCount")}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Progress
                        value={(Number(tech.open_count) / loadMax) * 100}
                        tone={Number(tech.open_count) >= loadMax && loadMax > 2 ? "warning" : "primary"}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <Card className="h-full">
            <CardHead
              title={d("dash.stockTitle")}
              subtitle={d("dash.stockSub")}
              action={
                <Link href={`/${locale}/inventory`} className="btn-ghost btn-sm text-[12.5px]">
                  {d("dash.viewAll")}
                </Link>
              }
            />
            {data.lowStock.length === 0 ? (
              <Empty text={d("common.empty")} icon="inventory" />
            ) : (
              <ul className="divide-y border-t">
                {data.lowStock.map((part: any) => (
                  <li key={part.id} className="flex items-center justify-between gap-3 px-5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium">{pick(locale, part.name_en, part.name_ar)}</p>
                      <p className="text-[11px] text-muted-foreground">{part.sku}</p>
                    </div>
                    <span className="pill border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300">
                      {fmtNumber(part.stock, locale)} / {fmtNumber(part.min_stock, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </Reveal>

        <Reveal delay={80} className="lg:col-span-7">
          <Card className="h-full">
            <CardHead title={d("dash.activityTitle")} subtitle={d("dash.activitySub")} />
            <ul className="space-y-3.5 px-5 pb-5">
              {data.activity.map((ev: any) => (
                <li key={ev.id} className="flex gap-3">
                  <Avatar name={pick(locale, ev.actor_en, ev.actor_ar) || "Sanad"} color={ev.avatar_color} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] leading-snug">
                      <span className="font-medium">{pick(locale, ev.actor_en, ev.actor_ar) || d("app.name")}</span>{" "}
                      <span className="text-muted-foreground">{pick(locale, ev.message_en, ev.message_ar)}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      <Link href={`/${locale}/work-orders/${ev.work_order_id}`} className="hover:text-foreground">
                        {ev.wo_code}
                      </Link>{" "}
                      · {fmtDate(ev.created_at, locale, true)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
