import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, Card, CardHead, Empty, PageHeader, PriorityPill, Progress, StatCard } from "@/components/ui";
import { generateDueAction, markPmDoneAction, togglePmAction } from "@/lib/actions/app";
import { listPm, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function MaintenancePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ generated?: string }>;
}) {
  const { locale: raw } = await params;
  const { generated } = await searchParams;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const schedules = await listPm();

  const today = new Date();
  const overdue = schedules.filter((s: any) => s.active && new Date(s.next_due_on) < today);
  const dueSoon = schedules.filter((s: any) => {
    if (!s.active) return false;
    const diff = (new Date(s.next_due_on).getTime() - today.getTime()) / 86400000;
    return diff >= 0 && diff <= 14;
  });
  const active = schedules.filter((s: any) => s.active);
  const compliance = schedules.length ? Math.round(((schedules.length - overdue.length) / schedules.length) * 100) : 100;

  return (
    <div>
      <PageHeader title={d("pm.title")} subtitle={d("pm.subtitle")}>
        <form action={generateDueAction}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className="btn-primary">
            <Icon name="refresh" size={16} />
            {d("pm.generate")}
          </button>
        </form>
      </PageHeader>

      {generated ? (
        <p className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[13px] text-emerald-700 dark:text-emerald-300">
          {fmtNumber(generated, locale)} {d("pm.generated")}
        </p>
      ) : null}

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={d("pm.overdueBy")} value={fmtNumber(overdue.length, locale)} icon="alert" tone={overdue.length ? "danger" : "success"} hint={d("pm.due")} />
        <StatCard label={d("pm.due")} value={fmtNumber(dueSoon.length, locale)} icon="clock" tone="warning" hint={locale === "ar" ? "خلال ١٤ يومًا" : "Next 14 days"} />
        <StatCard label={d("pm.active")} value={fmtNumber(active.length, locale)} icon="maintenance" tone="primary" hint={`${fmtNumber(schedules.length, locale)} ${d("common.total")}`} />
        <StatCard label={d("pm.compliance")} value={`${fmtNumber(compliance, locale)}%`} icon="shield" tone={compliance > 80 ? "success" : "warning"} hint={d("pm.upToDate")} />
      </div>

      <Card className="overflow-hidden">
        <CardHead title={d("pm.title")} subtitle={`${fmtNumber(schedules.length, locale)} ${d("common.results")}`} />
        {schedules.length === 0 ? (
          <Empty text={d("pm.none")} icon="maintenance" />
        ) : (
          <div className="overflow-x-auto border-t">
            <table className="table-base min-w-[900px]">
              <thead>
                <tr>
                  <th>{d("common.asset")}</th>
                  <th>{d("pm.frequency")}</th>
                  <th>{d("pm.lastDone")}</th>
                  <th>{d("pm.nextDue")}</th>
                  <th>{d("common.priority")}</th>
                  <th>{d("common.assignee")}</th>
                  <th>{d("common.status")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {schedules.map((s: any) => {
                  const overdueDays = Number(s.days_overdue ?? 0);
                  return (
                    <tr key={s.id} className={!s.active ? "opacity-60" : ""}>
                      <td>
                        <Link href={`/${locale}/assets/${s.asset_id}`} className="block max-w-[19rem]">
                          <span className="block text-[11.5px] text-muted-foreground">{s.asset_code}</span>
                          <span className="block truncate font-medium">{pick(locale, s.asset_en, s.asset_ar)}</span>
                          <span className="block truncate text-[11.5px] text-muted-foreground">
                            {pick(locale, s.customer_en, s.customer_ar)} · {pick(locale, s.site_en, s.site_ar)}
                          </span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap text-muted-foreground">
                        {d("pm.frequency")} {fmtNumber(s.frequency_days, locale)} {d("pm.dayUnit")}
                      </td>
                      <td className="whitespace-nowrap text-muted-foreground">{fmtDate(s.last_done_on, locale)}</td>
                      <td className="whitespace-nowrap">
                        <span className="block">{fmtDate(s.next_due_on, locale)}</span>
                        {overdueDays > 0 ? (
                          <span className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
                            {d("pm.overdueBy")} {fmtNumber(overdueDays, locale)} {d("pm.dayUnit")}
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">{d("pm.upToDate")}</span>
                        )}
                      </td>
                      <td>
                        <PriorityPill priority={s.priority} label={d(`priority.${s.priority}`)} />
                      </td>
                      <td>
                        {s.assignee_en ? (
                          <span className="flex items-center gap-2">
                            <Avatar name={pick(locale, s.assignee_en, s.assignee_ar)} color={s.avatar_color} size={24} />
                            <span className="text-[12.5px]">{pick(locale, s.assignee_en, s.assignee_ar)}</span>
                          </span>
                        ) : (
                          <span className="text-[12.5px] text-muted-foreground">{d("common.unassigned")}</span>
                        )}
                      </td>
                      <td>
                        <span className={`pill ${s.active ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-border bg-muted text-muted-foreground"}`}>
                          <span className="dot" />
                          {s.active ? d("pm.active") : d("pm.paused")}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <form action={markPmDoneAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="locale" value={locale} />
                            <button type="submit" className="btn-ghost btn-sm" title={d("pm.markDone")}>
                              <Icon name="check" size={15} />
                            </button>
                          </form>
                          <form action={togglePmAction}>
                            <input type="hidden" name="id" value={s.id} />
                            <input type="hidden" name="locale" value={locale} />
                            <button type="submit" className="btn-ghost btn-sm" title={s.active ? d("pm.pause") : d("pm.activate")}>
                              <Icon name={s.active ? "clock" : "refresh"} size={15} />
                            </button>
                          </form>
                        </div>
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
