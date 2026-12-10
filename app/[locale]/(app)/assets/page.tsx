import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Card, Empty, PageHeader, Pill } from "@/components/ui";
import { listAssets, pick } from "@/lib/data";
import { fmtDate, fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

const critTone: Record<string, "danger" | "warning" | "info" | "muted"> = {
  critical: "danger",
  high: "warning",
  medium: "info",
  low: "muted",
};

export default async function AssetsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; category?: string; status?: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const sp = await searchParams;
  const rows = await listAssets({ q: sp.q, category: sp.category, status: sp.status });
  const all = await listAssets();
  const categories = Array.from(new Set(all.map((a: any) => a.category))).sort();

  return (
    <div>
      <PageHeader title={d("as.title")} subtitle={d("as.subtitle")}>
        <form action={`/${locale}/assets`} className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Icon name="search" size={15} className="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={sp.q ?? ""} placeholder={d("common.search")} className="field h-9 w-52 ps-8 text-[13px]" />
          </div>
          <select name="category" defaultValue={sp.category ?? "all"} className="field h-9 w-auto text-[13px]">
            <option value="all">{d("common.category")}: {d("common.all")}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select name="status" defaultValue={sp.status ?? "all"} className="field h-9 w-auto text-[13px]">
            <option value="all">{d("common.status")}: {d("common.all")}</option>
            <option value="operational">{d("as.operational")}</option>
            <option value="down">{d("as.down")}</option>
            <option value="retired">{d("as.retired")}</option>
          </select>
          <button type="submit" className="btn-outline btn-sm h-9">
            {d("common.apply")}
          </button>
        </form>
      </PageHeader>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <Empty text={d("as.none")} icon="assets" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-base min-w-[900px]">
              <thead>
                <tr>
                  <th>{d("as.code")}</th>
                  <th>{d("common.category")}</th>
                  <th>{d("common.customer")}</th>
                  <th>{d("as.criticality")}</th>
                  <th>{d("common.status")}</th>
                  <th>{d("pm.nextDue")}</th>
                  <th>{d("as.openOrders")}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a: any) => {
                  const overdue = a.next_due_on && new Date(a.next_due_on) < new Date();
                  return (
                    <tr key={a.id}>
                      <td>
                        <Link href={`/${locale}/assets/${a.id}`} className="block">
                          <span className="block text-[11.5px] font-medium tabular-nums text-muted-foreground">{a.code}</span>
                          <span className="block max-w-[18rem] truncate font-medium">{pick(locale, a.name_en, a.name_ar)}</span>
                        </Link>
                      </td>
                      <td className="text-muted-foreground">{a.category}</td>
                      <td>
                        <span className="block text-[13px]">{pick(locale, a.customer_en, a.customer_ar)}</span>
                        <span className="block text-[11.5px] text-muted-foreground">{pick(locale, a.site_en, a.site_ar)}</span>
                      </td>
                      <td>
                        <Pill tone={critTone[a.criticality] ?? "muted"}>{d(`as.${a.criticality}`)}</Pill>
                      </td>
                      <td>
                        <span className={`pill ${a.status === "operational" ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300"}`}>
                          <span className="dot" />
                          {d(`as.${a.status}`)}
                        </span>
                      </td>
                      <td className={`whitespace-nowrap text-[12.5px] ${overdue ? "font-medium text-rose-600 dark:text-rose-400" : "text-muted-foreground"}`}>
                        {a.next_due_on ? fmtDate(a.next_due_on, locale) : "—"}
                      </td>
                      <td className="tabular-nums">{fmtNumber(a.open_count ?? 0, locale)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <div className="border-t px-4 py-2.5 text-[12px] text-muted-foreground">
          {d("common.showing")} {fmtNumber(rows.length, locale)} {d("common.of")} {fmtNumber(all.length, locale)}
        </div>
      </Card>
    </div>
  );
}
