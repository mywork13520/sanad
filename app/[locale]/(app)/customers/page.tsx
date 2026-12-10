import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Avatar, Card, Empty, PageHeader } from "@/components/ui";
import { listCustomers, pick } from "@/lib/data";
import { fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function CustomersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const customers = await listCustomers();

  return (
    <div>
      <PageHeader title={d("cu.title")} subtitle={d("cu.subtitle")} />

      {customers.length === 0 ? (
        <Card><Empty text={d("cu.none")} icon="customers" /></Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {customers.map((c: any) => (
            <Link key={c.id} href={`/${locale}/customers/${c.id}`} className="group">
              <Card className="card-pad h-full transition-shadow group-hover:shadow-md">
                <div className="flex items-start gap-3">
                  <Avatar name={pick(locale, c.name_en, c.name_ar)} color="#0f766e" size={38} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{pick(locale, c.name_en, c.name_ar)}</p>
                    <p className="truncate text-[12px] text-muted-foreground">
                      {pick(locale, c.city_en, c.city_ar)} · {c.phone}
                    </p>
                  </div>
                  <Icon name="arrowUpRight" size={15} className="text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:text-primary" />
                </div>

                <p className="mt-3 line-clamp-1 text-[12.5px] text-muted-foreground">
                  {pick(locale, c.contact_en, c.contact_ar)}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t pt-3 text-center">
                  <div>
                    <p className="text-base font-semibold tabular-nums">{fmtNumber(c.site_count, locale)}</p>
                    <p className="text-[11px] text-muted-foreground">{d("cu.sites")}</p>
                  </div>
                  <div>
                    <p className="text-base font-semibold tabular-nums">{fmtNumber(c.asset_count, locale)}</p>
                    <p className="text-[11px] text-muted-foreground">{d("cu.assets")}</p>
                  </div>
                  <div>
                    <p className={`text-base font-semibold tabular-nums ${Number(c.open_count) > 0 ? "text-amber-600 dark:text-amber-400" : ""}`}>
                      {fmtNumber(c.open_count, locale)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">{d("cu.openOrders")}</p>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
