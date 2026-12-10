import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { WorkOrderForm } from "@/components/work-order-form";
import { getFormData } from "@/lib/data";
import { isLocale, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function NewWorkOrderPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { locale: raw } = await params;
  const { error } = await searchParams;
  if (!isLocale(raw)) redirect("/en");
  const locale = raw;
  const d = t(locale);
  const data = await getFormData();

  const labels: Record<string, string> = {
    jobDetails: d("wo.overview"),
    assignment: d("common.assignee"),
    type: d("common.type"),
    priority: d("common.priority"),
    priorityHint: d("wo.priorityHint"),
    customer: d("common.customer"),
    site: d("common.site"),
    asset: d("common.asset"),
    title: d("wo.titleLabel"),
    description: d("common.description"),
    technician: d("common.technician"),
    schedule: d("wo.scheduleLabel"),
    optional: d("common.optional"),
    unassigned: d("common.unassigned"),
    create: d("common.create"),
    creating: locale === "ar" ? "جارٍ الإنشاء…" : "Creating…",
    typeCorrective: d("type.corrective"),
    typePreventive: d("type.preventive"),
    typeInspection: d("type.inspection"),
    priorityUrgent: d("priority.urgent"),
    priorityHigh: d("priority.high"),
    priorityNormal: d("priority.normal"),
    priorityLow: d("priority.low"),
    pickCustomer: d("wo.pickCustomer"),
    pickSite: d("wo.pickSite"),
    pickAsset: d("wo.pickAsset"),
    titlePlaceholder: d("wo.titlePlaceholder"),
    descPlaceholder: d("wo.descPlaceholder"),
    slaNote:
      locale === "ar"
        ? "يُحسب موعد الاتفاقية تلقائيًا من سياسة الأولوية المختارة، ويظهر مؤقت التأخير في تفاصيل الأمر."
        : "The service-level deadline is set automatically from the chosen priority policy, and the countdown appears on the work order.",
  };

  return (
    <div>
      <PageHeader title={d("wo.new")} subtitle={d("wo.newSubtitle")}>
        <Link href={`/${locale}/work-orders`} className="btn-outline">
          <Icon name="chevronLeft" size={15} className="rtl:rotate-180" />
          {d("common.back")}
        </Link>
      </PageHeader>

      {error ? (
        <p className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[13px] text-rose-700 dark:text-rose-300">
          {locale === "ar" ? "أدخل عنوانًا واختر عميلًا أولًا." : "Add a title and choose a customer first."}
        </p>
      ) : null}

      <WorkOrderForm
        locale={locale}
        labels={labels}
        customers={data.customers}
        sites={data.sites}
        assets={data.assets}
        technicians={data.technicians}
      />
    </div>
  );
}
