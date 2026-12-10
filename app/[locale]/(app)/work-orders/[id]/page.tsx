import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, Card, CardHead, Meta, PageHeader, PriorityPill, StatusPill, TypePill } from "@/components/ui";
import {
  addNoteAction,
  addPartAction,
  assignAction,
  logTimeAction,
  setStatusAction,
  toggleTaskAction,
} from "@/lib/actions/app";
import { getPartsLite, getTeamLite, getWorkOrder, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, money, t, timeLeft } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function WorkOrderPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const data = await getWorkOrder(Number(id));
  if (!data) notFound();
  const { wo, tasks, parts, logs, events, policy, history } = data;
  const [team, partsLite] = await Promise.all([getTeamLite(), getPartsLite()]);

  const doneTasks = tasks.filter((x: any) => x.done).length;
  const partsTotal = parts.reduce((sum: number, p: any) => sum + Number(p.qty) * Number(p.unit_price), 0);
  const minutesTotal = logs.reduce((sum: number, l: any) => sum + Number(l.minutes), 0);
  const left = timeLeft(wo.sla_due_at, locale);
  const isOpen = !["done", "cancelled"].includes(wo.status);

  const statusForm = (status: string, label: string, variant: "primary" | "outline" | "ghost", icon: string) => (
    <form action={setStatusAction}>
      <input type="hidden" name="id" value={wo.id} />
      <input type="hidden" name="status" value={status} />
      <input type="hidden" name="locale" value={locale} />
      <button type="submit" className={`btn-${variant} btn-sm`}>
        <Icon name={icon} size={15} />
        {label}
      </button>
    </form>
  );

  return (
    <div className="space-y-5">
      <div>
        <Link href={`/${locale}/work-orders`} className="link-quiet mb-3 inline-flex items-center gap-1.5">
          <Icon name="chevronLeft" size={14} className="rtl:rotate-180" />
          {d("wo.title")}
        </Link>

        <PageHeader
          title={
            <span className="flex flex-col gap-1">
              <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">{wo.code}</span>
              <span>{pick(locale, wo.title_en, wo.title_ar)}</span>
            </span>
          }
          subtitle={
            <span className="flex flex-wrap items-center gap-2">
              <TypePill label={d(`type.${wo.type}`)} />
              <PriorityPill priority={wo.priority} label={d(`priority.${wo.priority}`)} />
              <StatusPill status={wo.status} label={d(`status.${wo.status}`)} />
              <span className="text-xs text-muted-foreground">
                {d("common.created")} {fmtDate(wo.created_at, locale, true)}
              </span>
            </span>
          }
        >
          {["new", "scheduled"].includes(wo.status) ? statusForm("in_progress", d("wo.start"), "primary", "bolt") : null}
          {wo.status === "in_progress" ? statusForm("on_hold", d("wo.hold"), "outline", "clock") : null}
          {wo.status === "on_hold" ? statusForm("in_progress", d("wo.resume"), "outline", "refresh") : null}
          {isOpen ? statusForm("cancelled", d("status.cancelled"), "ghost", "x") : null}
        </PageHeader>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Card className="card-pad">
            <h2 className="text-[15px] font-semibold tracking-tight">{d("common.description")}</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">
              {pick(locale, wo.description_en, wo.description_ar) || "—"}
            </p>
            {wo.status === "done" && (wo.resolution_en || wo.resolution_ar) ? (
              <div className="mt-4 rounded-lg border bg-muted/40 p-3">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {d("wo.resolution")}
                </p>
                <p className="mt-1 text-[13.5px] leading-relaxed">{pick(locale, wo.resolution_en, wo.resolution_ar)}</p>
              </div>
            ) : null}
          </Card>

          <Card>
            <CardHead
              title={d("wo.checklist")}
              subtitle={`${fmtNumber(doneTasks, locale)} / ${fmtNumber(tasks.length, locale)} ${d("wo.tasks")}`}
            />
            <ul className="divide-y border-t">
              {tasks.map((task: any) => (
                <li key={task.id} className="flex items-center gap-3 px-5 py-2.5">
                  <form action={toggleTaskAction}>
                    <input type="hidden" name="task_id" value={task.id} />
                    <input type="hidden" name="id" value={wo.id} />
                    <input type="hidden" name="locale" value={locale} />
                    <button
                      type="submit"
                      className={`grid size-5 place-items-center rounded border transition-colors ${
                        task.done ? "border-primary bg-primary text-primary-foreground" : "border-input hover:border-primary"
                      }`}
                      aria-label={task.done ? "uncheck" : "check"}
                    >
                      {task.done ? <Icon name="check" size={12} /> : null}
                    </button>
                  </form>
                  <span className={`text-[13.5px] ${task.done ? "text-muted-foreground line-through" : ""}`}>
                    {pick(locale, task.label_en, task.label_ar)}
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card>
              <CardHead title={d("wo.parts")} subtitle={money(partsTotal, locale)} />
              <ul className="divide-y border-t">
                {parts.length === 0 ? (
                  <li className="px-5 py-4 text-[13px] text-muted-foreground">{d("common.empty")}</li>
                ) : (
                  parts.map((p: any) => (
                    <li key={p.id} className="flex items-center justify-between gap-2 px-5 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px]">{pick(locale, p.name_en, p.name_ar)}</span>
                        <span className="block text-[11px] text-muted-foreground">{p.sku}</span>
                      </span>
                      <span className="shrink-0 text-[12.5px] text-muted-foreground">×{fmtNumber(p.qty, locale)}</span>
                    </li>
                  ))
                )}
              </ul>
              <form action={addPartAction} className="flex items-end gap-2 border-t px-5 py-3">
                <input type="hidden" name="id" value={wo.id} />
                <input type="hidden" name="locale" value={locale} />
                <select name="part_id" className="field h-8 flex-1 text-[12.5px]" required>
                  <option value="">{d("wo.addPart")}</option>
                  {partsLite.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {pick(locale, p.name_en, p.name_ar)} ({p.stock})
                    </option>
                  ))}
                </select>
                <input name="qty" type="number" min={1} max={50} defaultValue={1} className="field h-8 w-16 text-[12.5px]" />
                <button type="submit" className="btn-outline btn-sm" aria-label={d("wo.addPart")}>
                  <Icon name="plus" size={14} />
                </button>
              </form>
            </Card>

            <Card>
              <CardHead title={d("wo.time")} subtitle={`${fmtNumber(minutesTotal, locale)} ${d("common.minutes")}`} />
              <ul className="divide-y border-t">
                {logs.length === 0 ? (
                  <li className="px-5 py-4 text-[13px] text-muted-foreground">{d("common.empty")}</li>
                ) : (
                  logs.map((l: any) => (
                    <li key={l.id} className="flex items-center justify-between gap-2 px-5 py-2.5">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px]">{pick(locale, l.name_en, l.name_ar)}</span>
                        <span className="block text-[11px] text-muted-foreground">{fmtDate(l.logged_at, locale, true)}</span>
                      </span>
                      <span className="shrink-0 text-[12.5px] font-medium">
                        {fmtNumber(l.minutes, locale)} {d("common.minutes")}
                      </span>
                    </li>
                  ))
                )}
              </ul>
              <form action={logTimeAction} className="flex items-end gap-2 border-t px-5 py-3">
                <input type="hidden" name="id" value={wo.id} />
                <input type="hidden" name="locale" value={locale} />
                <input name="minutes" type="number" min={5} max={1440} defaultValue={60} className="field h-8 w-20 text-[12.5px]" />
                <input name="time_note" placeholder={d("common.notes")} className="field h-8 flex-1 text-[12.5px]" />
                <button type="submit" className="btn-outline btn-sm" aria-label={d("wo.addTime")}>
                  <Icon name="clock" size={14} />
                </button>
              </form>
            </Card>
          </div>

          <Card>
            <CardHead title={d("wo.activity")} />
            <ol className="space-y-4 border-t px-5 py-4">
              {events.map((ev: any) => (
                <li key={ev.id} className="flex gap-3">
                  <Avatar name={pick(locale, ev.actor_en, ev.actor_ar) || "Sanad"} color={ev.avatar_color} size={26} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px]">
                      <span className="font-medium">{pick(locale, ev.actor_en, ev.actor_ar) || d("app.name")}</span>{" "}
                      <span className="text-muted-foreground">{pick(locale, ev.message_en, ev.message_ar)}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{fmtDate(ev.created_at, locale, true)}</p>
                  </div>
                </li>
              ))}
            </ol>
            <form action={addNoteAction} className="flex items-end gap-2 border-t px-5 py-3">
              <input type="hidden" name="id" value={wo.id} />
              <input type="hidden" name="locale" value={locale} />
              <input name="note" required maxLength={500} placeholder={d("wo.notePlaceholder")} className="field h-9 flex-1 text-[12.5px]" />
              <button type="submit" className="btn-primary btn-sm">
                {d("wo.addNote")}
              </button>
            </form>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          {isOpen ? (
            <Card className="card-pad">
              <h2 className="text-[15px] font-semibold tracking-tight">{d("wo.complete")}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{d("wo.completeHint")}</p>
              <form action={setStatusAction} className="mt-3 space-y-2">
                <input type="hidden" name="id" value={wo.id} />
                <input type="hidden" name="status" value="done" />
                <input type="hidden" name="locale" value={locale} />
                <textarea name="resolution" rows={3} className="field-area text-[13px]" placeholder={d("wo.completeHint")} />
                <button type="submit" className="btn-primary w-full">
                  <Icon name="check" size={15} />
                  {d("wo.complete")}
                </button>
              </form>
            </Card>
          ) : null}

          <Card className="card-pad">
            <h2 className="mb-1 text-[15px] font-semibold tracking-tight">{d("wo.slaCard")}</h2>
            <div className="divide-y">
              <Meta label={d("wo.policy")} value={d(`priority.${wo.priority}`)} />
              <Meta label={d("wo.response")} value={`${fmtNumber(policy?.response_minutes ?? 0, locale)} ${d("common.minutes")}`} />
              <Meta label={d("wo.sla")} value={fmtDate(wo.sla_due_at, locale, true)} />
              <Meta
                label={isOpen ? d("wo.slaLeft") : d("common.status")}
                value={
                  isOpen ? (
                    <span
                      className={
                        left.tone === "danger"
                          ? "text-rose-600 dark:text-rose-400"
                          : left.tone === "warning"
                          ? "text-amber-600 dark:text-amber-400"
                          : ""
                      }
                    >
                      {left.text}
                    </span>
                  ) : (
                    d(`status.${wo.status}`)
                  )
                }
              />
            </div>
          </Card>

          <Card className="card-pad">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("common.assignee")}</h2>
            <form action={assignAction} className="flex items-end gap-2">
              <input type="hidden" name="id" value={wo.id} />
              <input type="hidden" name="locale" value={locale} />
              <select name="assignee_id" defaultValue={wo.assignee_id ?? ""} className="field h-9 flex-1 text-[12.5px]">
                <option value="">{d("common.unassigned")}</option>
                {team.map((member: any) => (
                  <option key={member.id} value={member.id}>
                    {pick(locale, member.name_en, member.name_ar)}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-outline btn-sm">
                {d("common.save")}
              </button>
            </form>
          </Card>

          <Card className="card-pad">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("wo.customerCard")}</h2>
            <div className="divide-y">
              <Meta
                label={d("common.customer")}
                value={
                  <Link href={`/${locale}/customers/${wo.customer_id}`} className="hover:text-primary">
                    {pick(locale, wo.customer_en, wo.customer_ar)}
                  </Link>
                }
              />
              <Meta label={d("common.site")} value={pick(locale, wo.site_en, wo.site_ar) || "—"} />
              <Meta label={d("common.city")} value={pick(locale, wo.site_city_en, wo.site_city_ar) || "—"} />
              <Meta label={d("common.phone")} value={wo.customer_phone ?? "—"} />
            </div>
          </Card>

          {wo.asset_id ? (
            <Card className="card-pad">
              <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("wo.assetCard")}</h2>
              <div className="divide-y">
                <Meta
                  label={wo.asset_code}
                  value={
                    <Link href={`/${locale}/assets/${wo.asset_id}`} className="hover:text-primary">
                      {pick(locale, wo.asset_en, wo.asset_ar)}
                    </Link>
                  }
                />
                <Meta label={d("common.category")} value={wo.asset_category ?? "—"} />
                <Meta label={d("as.brand")} value={`${wo.asset_brand ?? "—"} ${wo.asset_model ?? ""}`} />
                <Meta label={d("as.serial")} value={wo.asset_serial ?? "—"} />
              </div>
            </Card>
          ) : null}

          {history.length ? (
            <Card>
              <CardHead title={d("wo.lastOrders")} />
              <ul className="divide-y border-t">
                {history.map((h: any) => (
                  <li key={h.id} className="px-5 py-2.5">
                    <Link href={`/${locale}/work-orders/${h.id}`} className="block">
                      <span className="block text-[11px] text-muted-foreground">{h.code}</span>
                      <span className="block truncate text-[13px]">{pick(locale, h.title_en, h.title_ar)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
