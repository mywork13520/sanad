import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Card, CardHead, Meta, PageHeader, Pill } from "@/components/ui";
import { saveSlaAction } from "@/lib/actions/app";
import { getSlaPolicies, getTenant, listTeam, pick } from "@/lib/data";
import { fmtNumber, isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { locale: raw } = await params;
  const { saved } = await searchParams;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const [tenant, policies, team] = await Promise.all([getTenant(), getSlaPolicies(), listTeam()]);

  return (
    <div className="space-y-5">
      <PageHeader title={d("st.title")} subtitle={d("st.subtitle")} />

      {saved ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[13px] text-emerald-700 dark:text-emerald-300">
          {d("st.saved")}
        </p>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="card-pad lg:col-span-5">
          <h2 className="mb-2 text-[15px] font-semibold tracking-tight">{d("st.workspace")}</h2>
          <div className="divide-y">
            <Meta label={d("st.name")} value={tenant?.name ?? "—"} />
            <Meta label={d("st.timezone")} value={tenant?.timezone ?? "Africa/Cairo"} />
            <Meta label={d("st.currency")} value={tenant?.currency ?? "EGP"} />
            <Meta label={d("nav.language")} value={locale === "ar" ? "العربية (RTL)" : "English (LTR)"} />
          </div>
        </Card>

        <Card className="card-pad lg:col-span-7">
          <h2 className="mb-1 text-[15px] font-semibold tracking-tight">{d("st.data")}</h2>
          <div className="divide-y">
            <Meta label={d("st.db")} value={<Pill tone="success">{d("st.connected")}</Pill>} />
            <Meta label="PostgreSQL" value="Neon · serverless" />
            <Meta label={d("nav.language")} value="AR / EN" />
          </div>
          <div className="mt-4 rounded-lg border bg-muted/40 p-3">
            <p className="text-[12.5px] font-medium">{d("st.about")}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">{d("st.aboutText")}</p>
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHead title={d("st.sla")} subtitle={locale === "ar" ? "المواعيد تُحسب تلقائيًا عند إنشاء أمر الشغل" : "Deadlines are applied automatically when a work order is created"} />
        <div className="overflow-x-auto border-t">
          <table className="table-base min-w-[620px]">
            <thead>
              <tr>
                <th>{d("st.priority")}</th>
                <th>{d("st.response")}</th>
                <th>{d("st.resolution")}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {policies.map((p: any) => (
                <tr key={p.id}>
                  <td>
                    <span className="font-medium">{d(`priority.${p.priority}`)}</span>
                  </td>
                  <td colSpan={3}>
                    <form action={saveSlaAction} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="locale" value={locale} />
                      <input
                        name="response_minutes"
                        type="number"
                        min={5}
                        defaultValue={p.response_minutes}
                        className="field h-8 w-24 text-[12.5px]"
                        aria-label={d("st.response")}
                      />
                      <span className="text-[11.5px] text-muted-foreground">{d("common.minutes")}</span>
                      <input
                        name="resolution_minutes"
                        type="number"
                        min={5}
                        defaultValue={p.resolution_minutes}
                        className="field h-8 w-24 text-[12.5px]"
                        aria-label={d("st.resolution")}
                      />
                      <span className="text-[11.5px] text-muted-foreground">{d("common.minutes")}</span>
                      <button type="submit" className="btn-outline btn-sm ms-auto">
                        <Icon name="check" size={14} />
                        {d("common.save")}
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="card-pad">
          <h2 className="text-[15px] font-semibold tracking-tight">{d("st.demo")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{d("st.demoNote")}</p>
          <ul className="mt-3 divide-y">
            {team.map((m: any) => (
              <li key={m.id} className="flex items-center justify-between gap-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium">{pick(locale, m.name_en, m.name_ar)}</span>
                  <span className="block text-[11.5px] text-muted-foreground">{m.email}</span>
                </span>
                <span className="shrink-0 text-[11.5px] text-muted-foreground">{d(`tm.${m.role}`)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12px] text-muted-foreground">
            {d("st.password")}: <code className="rounded bg-muted px-1.5 py-0.5">Sanad1234</code>
          </p>
        </Card>

        <Card className="card-pad">
          <h2 className="text-[15px] font-semibold tracking-tight">{d("common.total")}</h2>
          <div className="divide-y">
            <Meta label={d("nav.team")} value={fmtNumber(team.length, locale)} />
            <Meta label={d("st.sla")} value={fmtNumber(policies.length, locale)} />
            <Meta label={d("app.name")} value="v1.0" />
          </div>
          <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
            {locale === "ar"
              ? "نسخة عرض للبورتفوليو ببيانات توضيحية. الأسماء والأرقام أمثلة وليست عملاء حقيقيين."
              : "A portfolio demo with sample data. Names and numbers are examples, not real customers."}
          </p>
        </Card>
      </div>
    </div>
  );
}
