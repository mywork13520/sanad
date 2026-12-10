import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, Card, Empty, PageHeader, PriorityPill, StatusPill, TypePill } from "@/components/ui";
import { getSession } from "@/lib/auth";
import { listWorkOrders, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t, timeLeft } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const STATUS_TABS = ["all", "open", "new", "scheduled", "in_progress", "on_hold", "done"] as const;

export default async function WorkOrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ status?: string; priority?: string; type?: string; q?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const sp = await searchParams;
  const session = await getSession();

  const status = sp.status ?? "all";
  const priority = sp.priority ?? "all";
  const type = sp.type ?? "all";
  const query = sp.q ?? "";

  const orders = await listWorkOrders({
    status,
    priority,
    type,
    q: query,
    assigneeId: session?.role === "technician" ? session.userId : undefined,
  });

  const buildHref = (patch: Record<string, string>) => {
    const next = new URLSearchParams();
    const merged = { status, priority, type, q: query, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v && v !== "all") next.set(k, v);
    const qs = next.toString();
    return `/${locale}/work-orders${qs ? `?${qs}` : ""}`;
  };

  return (
    <div>
      <PageHeader title={d("wo.title")} subtitle={d("wo.subtitle")}>
        <Link href={`/${locale}/work-orders/new`} className="btn-primary">
          <Icon name="plus" size={16} />
          {d("wo.new")}
        </Link>
      </PageHeader>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <div className="flex flex-wrap items-center gap-1">
            {STATUS_TABS.map((tab) => (
              <Link
                key={tab}
                href={buildHref({ status: tab })}
                className={`rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  status === tab ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                }`}
              >
                {tab === "all" ? d("common.all") : tab === "open" ? d("common.open") : d(`status.${tab}`)}
              </Link>
            ))}
          </div>

          <form action={`/${locale}/work-orders`} className="ms-auto flex flex-wrap items-center gap-2">
            <input type="hidden" name="status" value={status} />
            <input
              name="q"
              defaultValue={query}
              placeholder={d("wo.search")}
              className="field h-8 w-44 text-[12.5px]"
            />
            <select name="priority" defaultValue={priority} className="field h-8 w-auto text-[12.5px]">
              <option value="all">{d("common.priority")}: {d("common.all")}</option>
              {["urgent", "high", "normal", "low"].map((p) => (
                <option key={p} value={p}>
                  {d(`priority.${p}`)}
                </option>
              ))}
            </select>
            <select name="type" defaultValue={type} className="field h-8 w-auto text-[12.5px]">
              <option value="all">{d("common.type")}: {d("common.all")}</option>
              {["corrective", "preventive", "inspection"].map((tp) => (
                <option key={tp} value={tp}>
                  {d(`type.${tp}`)}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-outline btn-sm">
              <Icon name="filter" size={14} />
              {d("common.apply")}
            </button>
          </form>
        </div>

        {orders.length === 0 ? (
          <Empty text={d("wo.none")} />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[860px]">
              <thead>
                <tr>
                  <th>{d("wo.code")}</th>
                  <th>{d("common.customer")}</th>
                  <th>{d("common.type")}</th>
                  <th>{d("common.priority")}</th>
                  <th>{d("common.status")}</th>
                  <th>{d("common.assignee")}</th>
                  <th>{d("wo.sla")}</th>
                  <th>{d("common.created")}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((wo) => {
                  const left = timeLeft(wo.sla_due_at, locale);
                  const open = !["done", "cancelled"].includes(wo.status);
                  return (
                    <tr key={wo.id}>
                      <td>
                        <Link href={`/${locale}/work-orders/${wo.id}`} className="block">
                          <span className="block text-[11.5px] font-medium tabular-nums text-muted-foreground">{wo.code}</span>
                          <span className="block max-w-[17rem] truncate font-medium">{pick(locale, wo.title_en, wo.title_ar)}</span>
                        </Link>
                      </td>
                      <td>
                        <span className="block text-[13px]">{pick(locale, wo.customer_en, wo.customer_ar)}</span>
                        <span className="block text-[11.5px] text-muted-foreground">
                          {pick(locale, wo.site_en, wo.site_ar)}
                        </span>
                      </td>
                      <td>
                        <TypePill label={d(`type.${wo.type}`)} />
                      </td>
                      <td>
                        <PriorityPill priority={wo.priority} label={d(`priority.${wo.priority}`)} />
                      </td>
                      <td>
                        <StatusPill status={wo.status} label={d(`status.${wo.status}`)} />
                      </td>
                      <td>
                        {wo.assignee_en ? (
                          <span className="flex items-center gap-2">
                            <Avatar name={pick(locale, wo.assignee_en, wo.assignee_ar)} color={wo.avatar_color} size={24} />
                            <span className="text-[12.5px]">{pick(locale, wo.assignee_en, wo.assignee_ar)}</span>
                          </span>
                        ) : (
                          <span className="text-[12.5px] text-muted-foreground">{d("common.unassigned")}</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`text-[12.5px] font-medium ${
                            !open
                              ? "text-muted-foreground"
                              : left.tone === "danger"
                              ? "text-rose-600 dark:text-rose-400"
                              : left.tone === "warning"
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-muted-foreground"
                          }`}
                        >
                          {open ? left.text : "—"}
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-[12.5px] text-muted-foreground">
                        {fmtDate(wo.created_at, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t px-4 py-2.5 text-[12px] text-muted-foreground">
          <span>
            {d("common.showing")} {fmtNumber(orders.length, locale)} {d("common.results")}
          </span>
          <span>{query ? `"${query}"` : d("common.all")}</span>
        </div>
      </Card>
    </div>
  );
}
