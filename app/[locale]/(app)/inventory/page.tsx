import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Card, Empty, PageHeader, Progress, StatCard } from "@/components/ui";
import { adjustStockAction } from "@/lib/actions/app";
import { listParts, pick } from "@/lib/data";
import { fmtNumber, isLocale, money, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function InventoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; low?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const sp = await searchParams;
  const parts = await listParts({ q: sp.q, lowOnly: sp.low === "1" });
  const all = await listParts();

  const totalValue = all.reduce((sum: number, p: any) => sum + Number(p.stock) * Number(p.unit_price), 0);
  const lowCount = all.filter((p: any) => Number(p.stock) <= Number(p.min_stock)).length;
  const usedTotal = all.reduce((sum: number, p: any) => sum + Number(p.used ?? 0), 0);

  return (
    <div>
      <PageHeader title={d("in.title")} subtitle={d("in.subtitle")}>
        <form action={`/${locale}/inventory`} className="flex items-center gap-2">
          <div className="relative">
            <Icon name="search" size={15} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={sp.q ?? ""} placeholder={d("common.search")} className="field h-9 w-48 ps-8 text-[13px]" />
          </div>
          <label className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
            <input type="checkbox" name="low" value="1" defaultChecked={sp.low === "1"} className="size-4 rounded border-input" />
            {d("in.low")}
          </label>
          <button type="submit" className="btn-outline btn-sm h-9">
            {d("common.apply")}
          </button>
        </form>
      </PageHeader>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <StatCard label={d("in.totalValue")} value={money(totalValue, locale)} icon="inventory" tone="primary" hint={`${fmtNumber(all.length, locale)} ${d("common.results")}`} />
        <StatCard label={d("in.itemsLow")} value={fmtNumber(lowCount, locale)} icon="alert" tone={lowCount ? "danger" : "success"} hint={d("in.reorder")} />
        <StatCard label={d("in.used")} value={fmtNumber(usedTotal, locale)} icon="reports" tone="info" hint={d("common.total")} />
      </div>

      <Card className="overflow-hidden">
        {parts.length === 0 ? (
          <Empty text={d("in.none")} icon="inventory" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[860px]">
              <thead>
                <tr>
                  <th>{d("in.sku")}</th>
                  <th>{d("common.name")}</th>
                  <th>{d("in.stock")}</th>
                  <th>{d("in.min")}</th>
                  <th>{d("common.price")}</th>
                  <th>{d("in.value")}</th>
                  <th className="text-end">{d("in.adjust")}</th>
                </tr>
              </thead>
              <tbody>
                {parts.map((p: any) => {
                  const stock = Number(p.stock);
                  const min = Number(p.min_stock);
                  const low = stock <= min;
                  return (
                    <tr key={p.id}>
                      <td className="text-[12px] text-muted-foreground">{p.sku}</td>
                      <td>
                        <span className="block font-medium">{pick(locale, p.name_en, p.name_ar)}</span>
                        <span className="block text-[11.5px] text-muted-foreground">{p.category}</span>
                      </td>
                      <td className="w-40">
                        <div className="flex items-center gap-2">
                          <span className={`text-[13px] font-medium tabular-nums ${low ? "text-rose-600 dark:text-rose-400" : ""}`}>
                            {fmtNumber(stock, locale)}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {pick(locale, p.unit_en, p.unit_ar)}
                          </span>
                        </div>
                        <div className="mt-1.5 w-24">
                          <Progress value={Math.min(100, (stock / Math.max(1, min * 2)) * 100)} tone={low ? "danger" : "success"} />
                        </div>
                      </td>
                      <td className="tabular-nums text-muted-foreground">{fmtNumber(min, locale)}</td>
                      <td className="whitespace-nowrap tabular-nums text-muted-foreground">{money(p.unit_price, locale)}</td>
                      <td className="whitespace-nowrap tabular-nums">{money(stock * Number(p.unit_price), locale)}</td>
                      <td>
                        <div className="flex items-center justify-end gap-1">
                          <form action={adjustStockAction}>
                            <input type="hidden" name="part_id" value={p.id} />
                            <input type="hidden" name="delta" value={-1} />
                            <input type="hidden" name="locale" value={locale} />
                            <button type="submit" className="btn-outline btn-sm size-8 p-0" aria-label="minus">
                              −
                            </button>
                          </form>
                          <form action={adjustStockAction}>
                            <input type="hidden" name="part_id" value={p.id} />
                            <input type="hidden" name="delta" value={1} />
                            <input type="hidden" name="locale" value={locale} />
                            <button type="submit" className="btn-outline btn-sm size-8 p-0" aria-label="plus">
                              +
                            </button>
                          </form>
                          <form action={adjustStockAction}>
                            <input type="hidden" name="part_id" value={p.id} />
                            <input type="hidden" name="delta" value={10} />
                            <input type="hidden" name="locale" value={locale} />
                            <button type="submit" className="btn-ghost btn-sm">
                              +10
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
