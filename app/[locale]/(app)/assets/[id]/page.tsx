import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Card, CardHead, Meta, PageHeader, Pill, PriorityPill, StatusPill, TypePill } from "@/components/ui";
import { getAsset, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AssetPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const data = await getAsset(Number(id));
  if (!data) notFound();
  const { asset, pm, orders } = data;

  const installed = asset.installed_on ? new Date(asset.installed_on) : null;
  const age = installed ? Math.max(0, Math.round((Date.now() - installed.getTime()) / (365.25 * 86400000))) : null;

  return (
    <div className="space-y-5">
      <Link href={`/${locale}/assets`} className="link-quiet inline-flex items-center gap-1.5">
        <Icon name="chevronLeft" size={14} className="rtl:rotate-180" />
        {d("as.title")}
      </Link>

      <PageHeader
        title={
          <span className="flex flex-col gap-1">
            <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">{asset.code}</span>
            <span>{pick(locale, asset.name_en, asset.name_ar)}</span>
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Pill tone={asset.criticality === "critical" ? "danger" : asset.criticality === "high" ? "warning" : "info"}>
              {d(`as.${asset.criticality}`)}
            </Pill>
            <span className="text-xs text-muted-foreground">
              {pick(locale, asset.customer_en, asset.customer_ar)} · {pick(locale, asset.site_en, asset.site_ar)}
            </span>
          </span>
        }
      >
        <Link href={`/${locale}/work-orders/new`} className="btn-outline">
          <Icon name="plus" size={15} />
          {d("wo.new")}
        </Link>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Card className="card-pad">
            <h2 className="text-[15px] font-semibold tracking-tight">{d("as.specs")}</h2>
            <div className="mt-2 grid gap-x-8 sm:grid-cols-2">
              <div className="divide-y">
                <Meta label={d("as.brand")} value={asset.brand ?? "—"} />
                <Meta label={d("as.model")} value={asset.model ?? "—"} />
                <Meta label={d("as.serial")} value={asset.serial ?? "—"} />
                <Meta label={d("common.category")} value={asset.category} />
              </div>
              <div className="divide-y">
                <Meta label={d("as.installed")} value={fmtDate(asset.installed_on, locale)} />
                <Meta label={d("as.warranty")} value={fmtDate(asset.warranty_until, locale)} />
                <Meta label={d("as.age")} value={age === null ? "—" : `${fmtNumber(age, locale)} ${d("as.years")}`} />
                <Meta label={d("common.status")} value={d(`as.${asset.status}`)} />
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHead title={d("as.history")} subtitle={`${fmtNumber(orders.length, locale)} ${d("common.results")}`} />
            <div className="overflow-x-auto border-t">
              <table className="table-base min-w-[720px]">
                <thead>
                  <tr>
                    <th>{d("wo.code")}</th>
                    <th>{d("common.type")}</th>
                    <th>{d("common.priority")}</th>
                    <th>{d("common.status")}</th>
                    <th>{d("common.created")}</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((wo: any) => (
                    <tr key={wo.id}>
                      <td>
                        <Link href={`/${locale}/work-orders/${wo.id}`} className="block">
                          <span className="block text-[11.5px] text-muted-foreground">{wo.code}</span>
                          <span className="block max-w-[16rem] truncate font-medium">{pick(locale, wo.title_en, wo.title_ar)}</span>
                        </Link>
                      </td>
                      <td><TypePill label={d(`type.${wo.type}`)} /></td>
                      <td><PriorityPill priority={wo.priority} label={d(`priority.${wo.priority}`)} /></td>
                      <td><StatusPill status={wo.status} label={d(`status.${wo.status}`)} /></td>
                      <td className="whitespace-nowrap text-[12.5px] text-muted-foreground">{fmtDate(wo.created_at, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-4">
          <Card className="card-pad">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("as.schedule")}</h2>
            {pm.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">{d("common.empty")}</p>
            ) : (
              <ul className="space-y-3">
                {pm.map((p: any) => {
                  const overdue = p.active && new Date(p.next_due_on) < new Date();
                  return (
                    <li key={p.id} className="rounded-lg border p-3">
                      <p className="text-[13px] font-medium">{pick(locale, p.title_en, p.title_ar)}</p>
                      <p className="mt-1 text-[11.5px] text-muted-foreground">
                        {d("pm.frequency")} {fmtNumber(p.frequency_days, locale)} {d("pm.dayUnit")} · {d("pm.nextDue")}{" "}
                        <span className={overdue ? "font-medium text-rose-600 dark:text-rose-400" : ""}>
                          {fmtDate(p.next_due_on, locale)}
                        </span>
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <PriorityPill priority={p.priority} label={d(`priority.${p.priority}`)} />
                        <span className="text-[11px] text-muted-foreground">
                          {p.active ? d("pm.active") : d("pm.paused")}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="card-pad">
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("wo.customerCard")}</h2>
            <div className="divide-y">
              <Meta
                label={d("common.customer")}
                value={
                  <Link href={`/${locale}/customers/${asset.customer_id}`} className="hover:text-primary">
                    {pick(locale, asset.customer_en, asset.customer_ar)}
                  </Link>
                }
              />
              <Meta label={d("common.site")} value={pick(locale, asset.site_en, asset.site_ar)} />
              <Meta label={d("cu.address")} value={pick(locale, asset.address_en, asset.address_ar)} />
              <Meta label={d("common.city")} value={pick(locale, asset.city_en, asset.city_ar)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
