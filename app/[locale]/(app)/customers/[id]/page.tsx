import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, Card, CardHead, Meta, PageHeader, PriorityPill, StatusPill } from "@/components/ui";
import { getCustomer, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CustomerPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const data = await getCustomer(Number(id));
  if (!data) notFound();
  const { customer, sites, assets, orders } = data;
  const name = pick(locale, customer.name_en, customer.name_ar);

  return (
    <div className="space-y-5">
      <Link href={`/${locale}/customers`} className="link-quiet inline-flex items-center gap-1.5">
        <Icon name="chevronLeft" size={14} className="rtl:rotate-180" />
        {d("cu.title")}
      </Link>

      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <Avatar name={name} color="#0f766e" size={40} />
            {name}
          </span>
        }
        subtitle={`${pick(locale, customer.city_en, customer.city_ar)} · ${d("common.since")} ${fmtDate(customer.created_at, locale)}`}
      >
        <Link href={`/${locale}/work-orders?customerId=${customer.id}`} className="btn-outline">
          {d("cu.allOrders")}
        </Link>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Card className="overflow-hidden">
            <CardHead title={d("cu.sitesTitle")} subtitle={`${fmtNumber(sites.length, locale)} ${d("cu.sites")}`} />
            <div className="overflow-x-auto border-t">
              <table className="table-base min-w-[600px]">
                <thead>
                  <tr>
                    <th>{d("common.site")}</th>
                    <th>{d("cu.address")}</th>
                    <th>{d("cu.assets")}</th>
                    <th>{d("cu.openOrders")}</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.map((s: any) => (
                    <tr key={s.id}>
                      <td className="font-medium">{pick(locale, s.name_en, s.name_ar)}</td>
                      <td className="text-muted-foreground">{pick(locale, s.address_en, s.address_ar)}</td>
                      <td className="tabular-nums">{fmtNumber(s.asset_count, locale)}</td>
                      <td className="tabular-nums">{fmtNumber(s.open_count, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHead title={d("cu.assets")} subtitle={`${fmtNumber(assets.length, locale)} ${d("common.results")}`} />
            <div className="overflow-x-auto border-t">
              <table className="table-base min-w-[600px]">
                <thead>
                  <tr>
                    <th>{d("as.code")}</th>
                    <th>{d("common.asset")}</th>
                    <th>{d("common.site")}</th>
                    <th>{d("common.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {assets.map((a: any) => (
                    <tr key={a.id}>
                      <td className="text-[12px] text-muted-foreground">{a.code}</td>
                      <td>
                        <Link href={`/${locale}/assets/${a.id}`} className="font-medium hover:text-primary">
                          {pick(locale, a.name_en, a.name_ar)}
                        </Link>
                      </td>
                      <td className="text-muted-foreground">{pick(locale, a.site_en, a.site_ar)}</td>
                      <td className="text-[12.5px]">{d(`as.${a.status}`)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <CardHead title={d("wo.lastOrders")} />
            <div className="overflow-x-auto border-t">
              <table className="table-base min-w-[640px]">
                <thead>
                  <tr>
                    <th>{d("wo.code")}</th>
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
            <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("cu.overview")}</h2>
            <div className="divide-y">
              <Meta label={d("cu.contact")} value={pick(locale, customer.contact_en, customer.contact_ar)} />
              <Meta label={d("common.phone")} value={customer.phone} />
              <Meta label={d("common.email")} value={customer.email} />
              <Meta label={d("common.city")} value={pick(locale, customer.city_en, customer.city_ar)} />
              <Meta label={d("cu.sites")} value={fmtNumber(sites.length, locale)} />
              <Meta label={d("cu.assets")} value={fmtNumber(assets.length, locale)} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
