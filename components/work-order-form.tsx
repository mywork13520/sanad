"use client";

import { useMemo, useState } from "react";
import { createWorkOrderAction } from "@/lib/actions/app";
import { SubmitButton } from "./submit-button";

type Row = { id: number; name_en: string; name_ar: string };
type Site = Row & { customer_id: number };
type Asset = Row & { site_id: number | null; code: string };
type Tech = Row & { role: string };

export function WorkOrderForm({
  locale,
  labels,
  customers,
  sites,
  assets,
  technicians,
}: {
  locale: string;
  labels: Record<string, string>;
  customers: Row[];
  sites: Site[];
  assets: Asset[];
  technicians: Tech[];
}) {
  const [customerId, setCustomerId] = useState<number | "">("");
  const [siteId, setSiteId] = useState<number | "">("");

  const siteOptions = useMemo(
    () => (customerId ? sites.filter((s) => s.customer_id === customerId) : []),
    [customerId, sites]
  );
  const assetOptions = useMemo(() => {
    if (siteId) return assets.filter((a) => a.site_id === siteId);
    const ids = new Set(siteOptions.map((s) => s.id));
    return assets.filter((a) => a.site_id && ids.has(a.site_id));
  }, [siteId, assets, siteOptions]);

  return (
    <form action={createWorkOrderAction} className="grid gap-4 lg:grid-cols-12">
      <input type="hidden" name="locale" value={locale} />

      <div className="card card-pad lg:col-span-8">
        <h2 className="text-[15px] font-semibold tracking-tight">{labels.jobDetails}</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label mb-1.5 block" htmlFor="type">
              {labels.type}
            </label>
            <select id="type" name="type" className="field" defaultValue="corrective">
              <option value="corrective">{labels.typeCorrective}</option>
              <option value="preventive">{labels.typePreventive}</option>
              <option value="inspection">{labels.typeInspection}</option>
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="priority">
              {labels.priority}
            </label>
            <select id="priority" name="priority" className="field" defaultValue="normal">
              <option value="urgent">{labels.priorityUrgent}</option>
              <option value="high">{labels.priorityHigh}</option>
              <option value="normal">{labels.priorityNormal}</option>
              <option value="low">{labels.priorityLow}</option>
            </select>
            <p className="mt-1.5 text-[11px] text-muted-foreground">{labels.priorityHint}</p>
          </div>

          <div>
            <label className="label mb-1.5 block" htmlFor="customer_id">
              {labels.customer}
            </label>
            <select
              id="customer_id"
              name="customer_id"
              required
              className="field"
              value={customerId}
              onChange={(e) => {
                setCustomerId(e.target.value ? Number(e.target.value) : "");
                setSiteId("");
              }}
            >
              <option value="">{labels.pickCustomer}</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {locale === "ar" ? c.name_ar : c.name_en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="site_id">
              {labels.site}
            </label>
            <select
              id="site_id"
              name="site_id"
              className="field"
              value={siteId}
              disabled={!customerId}
              onChange={(e) => setSiteId(e.target.value ? Number(e.target.value) : "")}
            >
              <option value="">{labels.pickSite}</option>
              {siteOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {locale === "ar" ? s.name_ar : s.name_en}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="label mb-1.5 block" htmlFor="asset_id">
              {labels.asset} <span className="font-normal text-muted-foreground">({labels.optional})</span>
            </label>
            <select id="asset_id" name="asset_id" className="field" disabled={!assetOptions.length}>
              <option value="">{labels.pickAsset}</option>
              {assetOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} · {locale === "ar" ? a.name_ar : a.name_en}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="label mb-1.5 block" htmlFor="title">
              {labels.title}
            </label>
            <input id="title" name="title" required maxLength={140} placeholder={labels.titlePlaceholder} className="field" />
          </div>

          <div className="sm:col-span-2">
            <label className="label mb-1.5 block" htmlFor="description">
              {labels.description}
            </label>
            <textarea id="description" name="description" rows={5} placeholder={labels.descPlaceholder} className="field-area" />
          </div>
        </div>
      </div>

      <div className="card card-pad lg:col-span-4">
        <h2 className="text-[15px] font-semibold tracking-tight">{labels.assignment}</h2>
        <div className="mt-4 space-y-4">
          <div>
            <label className="label mb-1.5 block" htmlFor="assignee_id">
              {labels.technician}
            </label>
            <select id="assignee_id" name="assignee_id" className="field" defaultValue="">
              <option value="">{labels.unassigned}</option>
              {technicians.map((tech) => (
                <option key={tech.id} value={tech.id}>
                  {locale === "ar" ? tech.name_ar : tech.name_en}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label mb-1.5 block" htmlFor="scheduled_for">
              {labels.schedule} <span className="font-normal text-muted-foreground">({labels.optional})</span>
            </label>
            <input id="scheduled_for" name="scheduled_for" type="datetime-local" className="field" />
          </div>
          <p className="rounded-lg border bg-muted/50 px-3 py-2 text-[11.5px] leading-relaxed text-muted-foreground">
            {labels.slaNote}
          </p>
        </div>
        <div className="mt-5">
          <SubmitButton label={labels.create} pendingLabel={labels.creating} />
        </div>
      </div>
    </form>
  );
}
