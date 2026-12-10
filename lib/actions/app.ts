"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { one, q, tx } from "@/lib/db";

const TASKS: Record<string, { en: string; ar: string }[]> = {
  corrective: [
    { en: "Isolate the unit and lock out power", ar: "عزل الوحدة وفصل الكهرباء" },
    { en: "Diagnose the fault and record readings", ar: "تشخيص العطل وتسجيل القراءات" },
    { en: "Replace the faulty part", ar: "استبدال القطعة التالفة" },
    { en: "Test run and confirm normal operation", ar: "تشغيل تجريبي والتأكد من العمل الطبيعي" },
  ],
  preventive: [
    { en: "Clean filters and coils", ar: "تنظيف الفلاتر والكويلات" },
    { en: "Check belts, couplings and bearings", ar: "فحص السيور والوصلات والرولمانات" },
    { en: "Lubricate moving parts", ar: "تشحيم الأجزاء المتحركة" },
    { en: "Record readings in the service log", ar: "تسجيل القراءات في سجل الخدمة" },
  ],
  inspection: [
    { en: "Visual inspection of the unit", ar: "فحص بصري للوحدة" },
    { en: "Test safety devices and interlocks", ar: "اختبار أجهزة الأمان والترابط" },
    { en: "Check electrical connections", ar: "فحص التوصيلات الكهربائية" },
    { en: "Write the inspection report", ar: "كتابة تقرير الفحص" },
  ],
};

function refresh() {
  revalidatePath("/", "layout");
}

async function nextCode(client: any) {
  const year = new Date().getFullYear();
  const row = await client.query(`SELECT code FROM work_orders WHERE code LIKE $1 ORDER BY code DESC LIMIT 1`, [
    `WO-${year}-%`,
  ]);
  const last = row.rows[0]?.code ? Number(String(row.rows[0].code).split("-")[2]) : 0;
  return `WO-${year}-${String((Number.isFinite(last) ? last : 0) + 1).padStart(4, "0")}`;
}

export async function createWorkOrderAction(formData: FormData) {
  const session = await requireSession();
  const locale = String(formData.get("locale") ?? "en");
  const title = String(formData.get("title") ?? "").trim();
  const customerId = Number(formData.get("customer_id") ?? 0);
  if (!title || !customerId) redirect(`/${locale}/work-orders/new?error=1`);

  const type = String(formData.get("type") ?? "corrective");
  const priority = String(formData.get("priority") ?? "normal");
  const description = String(formData.get("description") ?? "").trim();
  const siteId = Number(formData.get("site_id") ?? 0) || null;
  const assetId = Number(formData.get("asset_id") ?? 0) || null;
  const assigneeId = Number(formData.get("assignee_id") ?? 0) || null;
  const scheduled = String(formData.get("scheduled_for") ?? "");
  const scheduledFor = scheduled ? new Date(scheduled) : null;

  const woId = await tx(async (client) => {
    const tenant = await client.query(`SELECT id FROM tenants ORDER BY id LIMIT 1`);
    const tenantId = tenant.rows[0].id;
    const policy = await client.query(`SELECT resolution_minutes FROM sla_policies WHERE priority = $1 LIMIT 1`, [priority]);
    const minutes = policy.rows[0]?.resolution_minutes ?? 2880;
    const code = await nextCode(client);
    const created = new Date();
    const slaDue = new Date(created.getTime() + minutes * 60000);

    const res = await client.query(
      `INSERT INTO work_orders (tenant_id, code, type, customer_id, site_id, asset_id, title_en, title_ar,
        description_en, description_ar, priority, status, assignee_id, created_by, scheduled_for, sla_due_at, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$7,$8,$8,$9,$10,$11,$12,$13,$14,$15,$15) RETURNING id`,
      [
        tenantId, code, type, customerId, siteId, assetId, title, description, priority,
        assigneeId ? "scheduled" : "new", assigneeId, session.userId, scheduledFor, slaDue, created,
      ]
    );
    const id = res.rows[0].id;
    const tasks = TASKS[type] ?? TASKS.corrective;
    for (let i = 0; i < tasks.length; i++) {
      await client.query(
        `INSERT INTO wo_tasks (work_order_id, label_en, label_ar, done, position) VALUES ($1,$2,$3,false,$4)`,
        [id, tasks[i].en, tasks[i].ar, i]
      );
    }
    await client.query(
      `INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'created',$3,$4)`,
      [id, session.userId, "Work order created", "تم إنشاء أمر الشغل"]
    );
    if (assigneeId) {
      await client.query(
        `INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'assigned',$3,$4)`,
        [id, session.userId, "Assigned to a technician", "تم الإسناد لفني"]
      );
    }
    return id;
  });

  refresh();
  redirect(`/${locale}/work-orders/${woId}`);
}

export async function setStatusAction(formData: FormData) {
  const session = await requireSession();
  const id = Number(formData.get("id"));
  const status = String(formData.get("status"));
  const locale = String(formData.get("locale") ?? "en");
  const resolution = String(formData.get("resolution") ?? "").trim();

  const map: Record<string, { en: string; ar: string }> = {
    in_progress: { en: "Technician started the job", ar: "الفني بدأ التنفيذ" },
    on_hold: { en: "Job put on hold", ar: "تم إيقاف المهمة مؤقتًا" },
    done: { en: "Job completed and signed off", ar: "تم إنجاز المهمة وتوقيعها" },
    cancelled: { en: "Work order cancelled", ar: "تم إلغاء أمر الشغل" },
    scheduled: { en: "Work order scheduled", ar: "تم جدولة أمر الشغل" },
  };

  const patch =
    status === "in_progress"
      ? `status = $2, started_at = COALESCE(started_at, now()), updated_at = now()`
      : status === "done"
      ? `status = $2, completed_at = now(), updated_at = now(), resolution_en = COALESCE(NULLIF($3,''), resolution_en), resolution_ar = COALESCE(NULLIF($3,''), resolution_ar)`
      : `status = $2, updated_at = now()`;

  await q(`UPDATE work_orders SET ${patch} WHERE id = $1`, status === "done" ? [id, status, resolution] : [id, status]);
  const ev = map[status];
  if (ev) {
    await q(`INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,$3,$4,$5)`, [
      id, session.userId, status, ev.en, ev.ar,
    ]);
  }
  refresh();
  redirect(`/${locale}/work-orders/${id}`);
}

export async function addNoteAction(formData: FormData) {
  const session = await requireSession();
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  const note = String(formData.get("note") ?? "").trim();
  if (note) {
    await q(`INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'note',$3,$3)`, [
      id, session.userId, note.slice(0, 500),
    ]);
    await q(`UPDATE work_orders SET updated_at = now() WHERE id = $1`, [id]);
  }
  refresh();
  redirect(`/${locale}/work-orders/${id}`);
}

export async function logTimeAction(formData: FormData) {
  const session = await requireSession();
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  const minutes = Math.max(5, Math.min(1440, Number(formData.get("minutes") ?? 0)));
  const note = String(formData.get("time_note") ?? "").trim();
  await q(`INSERT INTO time_logs (work_order_id, user_id, minutes, note) VALUES ($1,$2,$3,$4)`, [
    id, session.userId, minutes, note || null,
  ]);
  await q(`INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'time',$3,$4)`, [
    id, session.userId, `${minutes} minutes logged`, `تم تسجيل ${minutes} دقيقة`,
  ]);
  refresh();
  redirect(`/${locale}/work-orders/${id}`);
}

export async function addPartAction(formData: FormData) {
  const session = await requireSession();
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  const partId = Number(formData.get("part_id"));
  const qty = Math.max(1, Math.min(50, Number(formData.get("qty") ?? 1)));
  const part = await one<any>(`SELECT id, name_en, name_ar, unit_price, stock FROM parts WHERE id = $1`, [partId]);
  if (part) {
    await q(`INSERT INTO wo_parts (work_order_id, part_id, qty, unit_price) VALUES ($1,$2,$3,$4)`, [
      id, partId, qty, part.unit_price,
    ]);
    await q(`UPDATE parts SET stock = GREATEST(0, stock - $2) WHERE id = $1`, [partId, qty]);
    await q(`INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'part',$3,$4)`, [
      id, session.userId, `Part issued: ${part.name_en} x${qty}`, `صرف قطعة: ${part.name_ar} × ${qty}`,
    ]);
  }
  refresh();
  redirect(`/${locale}/work-orders/${id}`);
}

export async function toggleTaskAction(formData: FormData) {
  const taskId = Number(formData.get("task_id"));
  const locale = String(formData.get("locale") ?? "en");
  const woId = Number(formData.get("id"));
  await q(`UPDATE wo_tasks SET done = NOT done WHERE id = $1`, [taskId]);
  refresh();
  redirect(`/${locale}/work-orders/${woId}`);
}

export async function assignAction(formData: FormData) {
  const session = await requireSession();
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  const userId = Number(formData.get("assignee_id")) || null;
  await q(
    `UPDATE work_orders SET assignee_id = $2,
       status = CASE WHEN status = 'new' AND $2 IS NOT NULL THEN 'scheduled' ELSE status END, updated_at = now()
     WHERE id = $1`,
    [id, userId]
  );
  await q(`INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'assigned',$3,$4)`, [
    id, session.userId,
    userId ? "Assignment updated" : "Assignment cleared",
    userId ? "تم تحديث الإسناد" : "تم إلغاء الإسناد",
  ]);
  refresh();
  redirect(`/${locale}/work-orders/${id}`);
}

export async function generateDueAction(formData: FormData) {
  const session = await requireSession();
  const locale = String(formData.get("locale") ?? "en");
  const due = await q<any>(
    `SELECT pm.*, a.site_id, s.customer_id FROM pm_schedules pm
     JOIN assets a ON a.id = pm.asset_id
     LEFT JOIN sites s ON s.id = a.site_id
     WHERE pm.active AND pm.next_due_on <= CURRENT_DATE`
  );
  let created = 0;
  for (const pm of due) {
    if (!pm.customer_id) continue;
    await tx(async (client) => {
      const tenant = await client.query(`SELECT id FROM tenants ORDER BY id LIMIT 1`);
      const policy = await client.query(`SELECT resolution_minutes FROM sla_policies WHERE priority = $1 LIMIT 1`, [pm.priority]);
      const minutes = policy.rows[0]?.resolution_minutes ?? 2880;
      const code = await nextCode(client);
      const now = new Date();
      const res = await client.query(
        `INSERT INTO work_orders (tenant_id, code, type, customer_id, site_id, asset_id, title_en, title_ar,
          description_en, description_ar, priority, status, assignee_id, created_by, sla_due_at, created_at, updated_at)
         VALUES ($1,$2,'preventive',$3,$4,$5,$6,$7,$8,$9,$10,'scheduled',$11,$12,$13,$14,$14) RETURNING id`,
        [
          tenant.rows[0].id, code, pm.customer_id, pm.site_id, pm.asset_id, pm.title_en, pm.title_ar,
          "Generated from the preventive maintenance schedule.", "تم توليده من جدول الصيانة الوقائية.",
          pm.priority, pm.assignee_id, session.userId, new Date(now.getTime() + minutes * 60000), now,
        ]
      );
      const woId = res.rows[0].id;
      const tasks = TASKS.preventive;
      for (let i = 0; i < tasks.length; i++) {
        await client.query(
          `INSERT INTO wo_tasks (work_order_id, label_en, label_ar, done, position) VALUES ($1,$2,$3,false,$4)`,
          [woId, tasks[i].en, tasks[i].ar, i]
        );
      }
      await client.query(
        `INSERT INTO wo_events (work_order_id, actor_id, kind, message_en, message_ar) VALUES ($1,$2,'created',$3,$4)`,
        [woId, session.userId, "Preventive work order generated from schedule", "تم توليد أمر صيانة وقائية من الجدول"]
      );
      await client.query(`UPDATE pm_schedules SET next_due_on = next_due_on + frequency_days WHERE id = $1`, [pm.id]);
      created += 1;
    });
  }
  refresh();
  redirect(`/${locale}/maintenance?generated=${created}`);
}

export async function markPmDoneAction(formData: FormData) {
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  await q(`UPDATE pm_schedules SET last_done_on = CURRENT_DATE, next_due_on = CURRENT_DATE + frequency_days WHERE id = $1`, [id]);
  refresh();
  redirect(`/${locale}/maintenance`);
}

export async function togglePmAction(formData: FormData) {
  const id = Number(formData.get("id"));
  const locale = String(formData.get("locale") ?? "en");
  await q(`UPDATE pm_schedules SET active = NOT active WHERE id = $1`, [id]);
  refresh();
  redirect(`/${locale}/maintenance`);
}

export async function adjustStockAction(formData: FormData) {
  const id = Number(formData.get("part_id"));
  const delta = Number(formData.get("delta") ?? 0);
  const locale = String(formData.get("locale") ?? "en");
  if (Number.isFinite(delta) && delta !== 0) {
    await q(`UPDATE parts SET stock = GREATEST(0, stock + $2) WHERE id = $1`, [id, Math.round(delta)]);
  }
  refresh();
  redirect(`/${locale}/inventory`);
}

export async function saveSlaAction(formData: FormData) {
  const id = Number(formData.get("id"));
  const response = Math.max(5, Number(formData.get("response_minutes") ?? 60));
  const resolution = Math.max(response, Number(formData.get("resolution_minutes") ?? 480));
  const locale = String(formData.get("locale") ?? "en");
  await q(`UPDATE sla_policies SET response_minutes = $2, resolution_minutes = $3 WHERE id = $1`, [id, response, resolution]);
  refresh();
  redirect(`/${locale}/settings?saved=1`);
}
