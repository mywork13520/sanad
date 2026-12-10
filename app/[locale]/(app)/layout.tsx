import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { getSession } from "@/lib/auth";
import { isLocale, t } from "@/lib/i18n";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const session = await getSession();
  if (!session) redirect(`/${locale}/login`);
  const d = t(locale);

  const user = await one<{ name_en: string; name_ar: string; avatar_color: string }>(
    "SELECT name_en, name_ar, avatar_color FROM users WHERE id = $1",
    [session.userId]
  );

  const roleLabel =
    session.role === "admin" ? d("tm.admin") : session.role === "dispatcher" ? d("tm.dispatcher") : d("tm.technician");

  const labels: Record<string, string> = {
    appName: d("app.name"),
    appTagline: d("app.tagline"),
    navOverview: d("nav.overview"),
    navOperations: d("nav.operations"),
    navDirectory: d("nav.directory"),
    navInsight: locale === "ar" ? "التحليل" : "Insight",
    navDashboard: d("nav.dashboard"),
    navWorkOrders: d("nav.workOrders"),
    navMaintenance: d("nav.maintenance"),
    navAssets: d("nav.assets"),
    navCustomers: d("nav.customers"),
    navTeam: d("nav.team"),
    navInventory: d("nav.inventory"),
    navReports: d("nav.reports"),
    navSettings: d("nav.settings"),
    navLogout: d("nav.logout"),
    language: d("nav.language"),
    themeLight: d("nav.light"),
    themeDark: d("nav.dark"),
    search: d("common.search"),
    searchPlaceholder: d("common.searchPlaceholder"),
  };

  return (
    <AppShell
      locale={locale}
      labels={labels}
      user={{
        name: locale === "ar" ? user?.name_ar ?? session.name : user?.name_en ?? session.name,
        role: roleLabel,
        color: user?.avatar_color ?? "#0f766e",
      }}
    >
      {children}
    </AppShell>
  );
}
