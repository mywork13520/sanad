import { q, one } from "./db";
import type { Locale } from "./i18n";

export const pick = (locale: Locale, en?: string | null, ar?: string | null) =>
  (locale === "ar" ? ar || en : en || ar) ?? "";

export type WorkOrderRow = {
  id: number;
  code: string;
  title_en: string;
  title_ar: string;
  type: string;
  priority: string;
  status: string;
  created_at: string;
  sla_due_at: string | null;
  scheduled_for: string | null;
  completed_at: string | null;
  assignee_en: string | null;
  assignee_ar: string | null;
  avatar_color: string | null;
  customer_en: string;
  customer_ar: string;
  customer_id: number;
  site_en: string | null;
  site_ar: string | null;
  asset_en: string | null;
  asset_ar: string | null;
  asset_code: string | null;
};

const WO_SELECT = `
  SELECT wo.id, wo.code, wo.title_en, wo.title_ar, wo.type, wo.priority, wo.status,
         wo.created_at, wo.sla_due_at, wo.scheduled_for, wo.completed_at, wo.customer_id,
         u.name_en AS assignee_en, u.name_ar AS assignee_ar, u.avatar_color,
         c.name_en AS customer_en, c.name_ar AS customer_ar,
         s.name_en AS site_en, s.name_ar AS site_ar,
         a.name_en AS asset_en, a.name_ar AS asset_ar, a.code AS asset_code
  FROM work_orders wo
  LEFT JOIN users u ON u.id = wo.assignee_id
  JOIN customers c ON c.id = wo.customer_id
  LEFT JOIN sites s ON s.id = wo.site_id
  LEFT JOIN assets a ON a.id = wo.asset_id
`;

export async function listWorkOrders(opts: {
  status?: string;
  priority?: string;
  type?: string;
  q?: string;
  customerId?: number;
  assigneeId?: number;
  limit?: number;
}) {
  const where: string[] = [];
  const params: any[] = [];
  if (opts.status && opts.status !== "all") {
    if (opts.status === "open") where.push(`wo.status IN ('new','scheduled','in_progress','on_hold')`);
    else {
      params.push(opts.status);
      where.push(`wo.status = $${params.length}`);
    }
  }
  if (opts.priority && opts.priority !== "all") {
    params.push(opts.priority);
    where.push(`wo.priority = $${params.length}`);
  }
  if (opts.type && opts.type !== "all") {
    params.push(opts.type);
    where.push(`wo.type = $${params.length}`);
  }
  if (opts.customerId) {
    params.push(opts.customerId);
    where.push(`wo.customer_id = $${params.length}`);
  }
  if (opts.assigneeId) {
    params.push(opts.assigneeId);
    where.push(`wo.assignee_id = $${params.length}`);
  }
  if (opts.q) {
    params.push(`%${opts.q.trim()}%`);
    where.push(`(wo.code ILIKE $${params.length} OR wo.title_en ILIKE $${params.length} OR wo.title_ar ILIKE $${params.length} OR c.name_en ILIKE $${params.length} OR c.name_ar ILIKE $${params.length})`);
  }
  const sql = `${WO_SELECT} ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY CASE wo.status WHEN 'in_progress' THEN 0 WHEN 'new' THEN 1 WHEN 'scheduled' THEN 2 WHEN 'on_hold' THEN 3 ELSE 4 END,
             CASE wo.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'normal' THEN 2 ELSE 3 END,
             wo.created_at DESC
    LIMIT ${Math.min(opts.limit ?? 100, 200)}`;
  return q<WorkOrderRow>(sql, params);
}

export async function getWorkOrder(id: number) {
  const wo = await one<any>(
    `SELECT wo.*, u.name_en AS assignee_en, u.name_ar AS assignee_ar, u.avatar_color, u.role AS assignee_role,
            c.name_en AS customer_en, c.name_ar AS customer_ar, c.phone AS customer_phone, c.email AS customer_email,
            s.name_en AS site_en, s.name_ar AS site_ar, s.city_en AS site_city_en, s.city_ar AS site_city_ar,
            s.address_en AS site_address_en, s.address_ar AS site_address_ar,
            a.name_en AS asset_en, a.name_ar AS asset_ar, a.code AS asset_code, a.category AS asset_category,
            a.brand AS asset_brand, a.model AS asset_model, a.serial AS asset_serial, a.id AS asset_id,
            cb.name_en AS creator_en, cb.name_ar AS creator_ar
     FROM work_orders wo
     LEFT JOIN users u ON u.id = wo.assignee_id
     LEFT JOIN users cb ON cb.id = wo.created_by
     JOIN customers c ON c.id = wo.customer_id
     LEFT JOIN sites s ON s.id = wo.site_id
     LEFT JOIN assets a ON a.id = wo.asset_id
     WHERE wo.id = $1`,
    [id]
  );
  if (!wo) return null;
  const [tasks, parts, logs, events, policy, history] = await Promise.all([
    q(`SELECT * FROM wo_tasks WHERE work_order_id = $1 ORDER BY position`, [id]),
    q(
      `SELECT wp.*, p.name_en, p.name_ar, p.sku, p.unit_en, p.unit_ar
       FROM wo_parts wp JOIN parts p ON p.id = wp.part_id WHERE wp.work_order_id = $1 ORDER BY wp.id`,
      [id]
    ),
    q(
      `SELECT tl.*, u.name_en, u.name_ar FROM time_logs tl JOIN users u ON u.id = tl.user_id
       WHERE tl.work_order_id = $1 ORDER BY tl.logged_at DESC`,
      [id]
    ),
    q(
      `SELECT e.*, u.name_en AS actor_en, u.name_ar AS actor_ar, u.avatar_color
       FROM wo_events e LEFT JOIN users u ON u.id = e.actor_id WHERE e.work_order_id = $1 ORDER BY e.created_at ASC`,
      [id]
    ),
    one(`SELECT * FROM sla_policies WHERE priority = $1`, [wo.priority]),
    q(`${WO_SELECT} WHERE wo.asset_id = $1 AND wo.id <> $2 ORDER BY wo.created_at DESC LIMIT 5`, [wo.asset_id ?? 0, id]),
  ]);
  return { wo, tasks, parts, logs, events, policy, history };
}

export async function getDashboard() {
  const [kpis, weekly, byStatus, byPriority, queue, techLoad, lowStock, activity] = await Promise.all([
    one<any>(`
      SELECT
        (SELECT count(*) FROM work_orders WHERE status IN ('new','scheduled','in_progress','on_hold')) AS open,
        (SELECT count(*) FROM pm_schedules WHERE active AND next_due_on < CURRENT_DATE) AS overdue_pm,
        (SELECT count(*) FROM work_orders WHERE status NOT IN ('done','cancelled') AND sla_due_at BETWEEN now() AND now() + interval '4 hours') AS sla_risk,
        (SELECT count(*) FROM work_orders WHERE status = 'done' AND completed_at >= date_trunc('month', now())) AS done_month,
        (SELECT count(*) FROM work_orders WHERE status = 'done' AND completed_at >= date_trunc('month', now()) - interval '1 month' AND completed_at < date_trunc('month', now())) AS done_prev,
        (SELECT count(*) FROM work_orders WHERE status = 'done' AND completed_at >= now() - interval '90 days') AS done_90,
        (SELECT count(*) FROM work_orders WHERE status = 'done' AND completed_at >= now() - interval '90 days' AND completed_at <= sla_due_at) AS within_90,
        (SELECT coalesce(avg(extract(epoch from (completed_at - created_at)) / 3600), 0) FROM work_orders
          WHERE status = 'done' AND completed_at >= now() - interval '90 days') AS mttr_hours,
        (SELECT count(*) FROM work_orders WHERE created_at >= date_trunc('week', now())) AS this_week
    `),
    q<any>(`
      SELECT w::date AS week_start, count(wo.id)::int AS total,
             count(wo.id) FILTER (WHERE wo.type = 'corrective')::int AS corrective
      FROM generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') w
      LEFT JOIN work_orders wo ON date_trunc('week', wo.created_at) = w
      GROUP BY 1 ORDER BY 1
    `),
    q<any>(`SELECT status, count(*)::int AS total FROM work_orders GROUP BY 1`),
    q<any>(`SELECT priority, count(*)::int AS total FROM work_orders WHERE status NOT IN ('done','cancelled') GROUP BY 1`),
    q<WorkOrderRow>(`${WO_SELECT} WHERE wo.status NOT IN ('done','cancelled')
      ORDER BY CASE wo.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 ELSE 2 END, wo.sla_due_at ASC NULLS LAST LIMIT 6`),
    q<any>(`
      SELECT u.id, u.name_en, u.name_ar, u.avatar_color,
             count(wo.id) FILTER (WHERE wo.status NOT IN ('done','cancelled'))::int AS open_count,
             count(wo.id) FILTER (WHERE wo.status = 'done' AND wo.completed_at >= date_trunc('month', now()))::int AS done_month
      FROM users u LEFT JOIN work_orders wo ON wo.assignee_id = u.id
      WHERE u.role = 'technician' AND u.active
      GROUP BY u.id ORDER BY open_count DESC, u.name_en
    `),
    q<any>(`SELECT id, sku, name_en, name_ar, stock, min_stock, unit_en, unit_ar FROM parts
            WHERE stock <= min_stock ORDER BY (stock - min_stock) ASC, name_en LIMIT 6`),
    q<any>(`
      SELECT e.id, e.kind, e.message_en, e.message_ar, e.created_at, e.work_order_id,
             w.code AS wo_code, u.name_en AS actor_en, u.name_ar AS actor_ar, u.avatar_color
      FROM wo_events e JOIN work_orders w ON w.id = e.work_order_id
      LEFT JOIN users u ON u.id = e.actor_id
      ORDER BY e.created_at DESC LIMIT 8
    `),
  ]);
  return { kpis, weekly, byStatus, byPriority, queue, techLoad, lowStock, activity };
}

export async function listPm() {
  return q<any>(`
    SELECT pm.*, a.code AS asset_code, a.name_en AS asset_en, a.name_ar AS asset_ar, a.category,
           s.name_en AS site_en, s.name_ar AS site_ar,
           c.name_en AS customer_en, c.name_ar AS customer_ar,
           u.name_en AS assignee_en, u.name_ar AS assignee_ar, u.avatar_color,
           (CURRENT_DATE - pm.next_due_on)::int AS days_overdue
    FROM pm_schedules pm
    JOIN assets a ON a.id = pm.asset_id
    LEFT JOIN sites s ON s.id = a.site_id
    LEFT JOIN customers c ON c.id = s.customer_id
    LEFT JOIN users u ON u.id = pm.assignee_id
    ORDER BY pm.active DESC, pm.next_due_on ASC
  `);
}

export async function listAssets(opts: { q?: string; category?: string; status?: string } = {}) {
  const where: string[] = [];
  const params: any[] = [];
  if (opts.q) {
    params.push(`%${opts.q.trim()}%`);
    where.push(`(a.code ILIKE $${params.length} OR a.name_en ILIKE $${params.length} OR a.name_ar ILIKE $${params.length} OR a.serial ILIKE $${params.length})`);
  }
  if (opts.category && opts.category !== "all") {
    params.push(opts.category);
    where.push(`a.category = $${params.length}`);
  }
  if (opts.status && opts.status !== "all") {
    params.push(opts.status);
    where.push(`a.status = $${params.length}`);
  }
  return q<any>(`
    SELECT a.*, s.name_en AS site_en, s.name_ar AS site_ar, s.city_en AS city_en, s.city_ar AS city_ar,
           c.name_en AS customer_en, c.name_ar AS customer_ar, c.id AS customer_id,
           pm.next_due_on, pm.frequency_days, pm.active AS pm_active,
           (SELECT count(*)::int FROM work_orders wo WHERE wo.asset_id = a.id AND wo.status NOT IN ('done','cancelled')) AS open_count
    FROM assets a
    LEFT JOIN sites s ON s.id = a.site_id
    LEFT JOIN customers c ON c.id = s.customer_id
    LEFT JOIN LATERAL (SELECT * FROM pm_schedules p WHERE p.asset_id = a.id ORDER BY p.next_due_on LIMIT 1) pm ON true
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY a.code
  `, params);
}

export async function getAsset(id: number) {
  const asset = await one<any>(`
    SELECT a.*, s.name_en AS site_en, s.name_ar AS site_ar, s.address_en AS address_en, s.address_ar AS address_ar,
           s.city_en AS city_en, s.city_ar AS city_ar, c.name_en AS customer_en, c.name_ar AS customer_ar, c.id AS customer_id
    FROM assets a LEFT JOIN sites s ON s.id = a.site_id LEFT JOIN customers c ON c.id = s.customer_id
    WHERE a.id = $1`, [id]);
  if (!asset) return null;
  const [pm, orders] = await Promise.all([
    q<any>(`SELECT pm.*, u.name_en AS assignee_en, u.name_ar AS assignee_ar FROM pm_schedules pm
            LEFT JOIN users u ON u.id = pm.assignee_id WHERE pm.asset_id = $1 ORDER BY pm.next_due_on`, [id]),
    q<WorkOrderRow>(`${WO_SELECT} WHERE wo.asset_id = $1 ORDER BY wo.created_at DESC LIMIT 12`, [id]),
  ]);
  return { asset, pm, orders };
}

export async function listCustomers() {
  return q<any>(`
    SELECT c.*,
      (SELECT count(*)::int FROM sites s WHERE s.customer_id = c.id) AS site_count,
      (SELECT count(*)::int FROM assets a JOIN sites s ON s.id = a.site_id WHERE s.customer_id = c.id) AS asset_count,
      (SELECT count(*)::int FROM work_orders wo WHERE wo.customer_id = c.id AND wo.status NOT IN ('done','cancelled')) AS open_count,
      (SELECT count(*)::int FROM work_orders wo WHERE wo.customer_id = c.id) AS total_orders
    FROM customers c ORDER BY c.name_en
  `);
}

export async function getCustomer(id: number) {
  const customer = await one<any>(`SELECT * FROM customers WHERE id = $1`, [id]);
  if (!customer) return null;
  const [sites, assets, orders] = await Promise.all([
    q<any>(`SELECT s.*,
              (SELECT count(*)::int FROM assets a WHERE a.site_id = s.id) AS asset_count,
              (SELECT count(*)::int FROM work_orders wo WHERE wo.site_id = s.id AND wo.status NOT IN ('done','cancelled')) AS open_count
            FROM sites s WHERE s.customer_id = $1 ORDER BY s.name_en`, [id]),
    q<any>(`SELECT a.*, s.name_en AS site_en, s.name_ar AS site_ar FROM assets a LEFT JOIN sites s ON s.id = a.site_id
            WHERE s.customer_id = $1 ORDER BY a.code`, [id]),
    q<WorkOrderRow>(`${WO_SELECT} WHERE wo.customer_id = $1 ORDER BY wo.created_at DESC LIMIT 10`, [id]),
  ]);
  return { customer, sites, assets, orders };
}

export async function listTeam() {
  return q<any>(`
    SELECT u.*,
      count(wo.id) FILTER (WHERE wo.status NOT IN ('done','cancelled'))::int AS open_count,
      count(wo.id) FILTER (WHERE wo.status = 'done' AND wo.completed_at >= date_trunc('month', now()))::int AS done_month,
      coalesce(avg(extract(epoch from (wo.completed_at - wo.created_at)) / 3600) FILTER (WHERE wo.status = 'done' AND wo.completed_at >= now() - interval '90 days'), 0) AS avg_hours
    FROM users u LEFT JOIN work_orders wo ON wo.assignee_id = u.id
    WHERE u.active GROUP BY u.id ORDER BY u.role, u.name_en
  `);
}

export async function listParts(opts: { q?: string; lowOnly?: boolean } = {}) {
  const where: string[] = [];
  const params: any[] = [];
  if (opts.q) {
    params.push(`%${opts.q.trim()}%`);
    where.push(`(sku ILIKE $${params.length} OR name_en ILIKE $${params.length} OR name_ar ILIKE $${params.length})`);
  }
  if (opts.lowOnly) where.push(`stock <= min_stock`);
  return q<any>(`
    SELECT p.*, coalesce((SELECT sum(qty)::int FROM wo_parts wp WHERE wp.part_id = p.id), 0) AS used
    FROM parts p ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY (p.stock <= p.min_stock) DESC, p.name_en
  `, params);
}

export async function getReports() {
  const [totals, byType, byPriority, topAssets, partsUsage, techPerf] = await Promise.all([
    one<any>(`
      SELECT
        count(*) FILTER (WHERE status = 'done')::int AS done,
        count(*) FILTER (WHERE status = 'done' AND completed_at <= sla_due_at)::int AS within_sla,
        count(*) FILTER (WHERE status = 'done' AND completed_at > sla_due_at)::int AS breached,
        coalesce(avg(extract(epoch from (completed_at - created_at)) / 3600) FILTER (WHERE status = 'done'), 0) AS mttr
      FROM work_orders WHERE created_at >= now() - interval '90 days'
    `),
    q<any>(`SELECT type, count(*)::int AS total FROM work_orders WHERE created_at >= now() - interval '90 days' GROUP BY 1 ORDER BY total DESC`),
    q<any>(`SELECT priority, count(*)::int AS total FROM work_orders WHERE created_at >= now() - interval '90 days' GROUP BY 1`),
    q<any>(`
      SELECT a.code, a.name_en, a.name_ar, a.category, count(wo.id)::int AS total,
             count(wo.id) FILTER (WHERE wo.type = 'corrective')::int AS corrective
      FROM assets a JOIN work_orders wo ON wo.asset_id = a.id
      WHERE wo.created_at >= now() - interval '90 days'
      GROUP BY a.id ORDER BY total DESC LIMIT 6
    `),
    q<any>(`
      SELECT p.sku, p.name_en, p.name_ar, p.unit_en, p.unit_ar, sum(wp.qty)::int AS qty, sum(wp.qty * wp.unit_price) AS value
      FROM wo_parts wp JOIN parts p ON p.id = wp.part_id JOIN work_orders wo ON wo.id = wp.work_order_id
      WHERE wo.created_at >= now() - interval '90 days'
      GROUP BY p.id ORDER BY qty DESC LIMIT 6
    `),
    q<any>(`
      SELECT u.name_en, u.name_ar, u.avatar_color,
             count(wo.id)::int AS total,
             count(wo.id) FILTER (WHERE wo.completed_at <= wo.sla_due_at)::int AS within_sla,
             coalesce(avg(extract(epoch from (wo.completed_at - wo.created_at)) / 3600), 0) AS avg_hours
      FROM users u JOIN work_orders wo ON wo.assignee_id = u.id
      WHERE u.role = 'technician' AND wo.status = 'done' AND wo.completed_at >= now() - interval '90 days'
      GROUP BY u.id ORDER BY total DESC
    `),
  ]);
  return { totals, byType, byPriority, topAssets, partsUsage, techPerf };
}

export async function getFormData() {
  const [customers, sites, assets, technicians] = await Promise.all([
    q<any>(`SELECT id, name_en, name_ar FROM customers ORDER BY name_en`),
    q<any>(`SELECT id, customer_id, name_en, name_ar FROM sites ORDER BY name_en`),
    q<any>(`SELECT id, site_id, code, name_en, name_ar FROM assets ORDER BY code`),
    q<any>(`SELECT id, name_en, name_ar, role FROM users WHERE role IN ('technician','dispatcher') AND active ORDER BY role, name_en`),
  ]);
  return { customers, sites, assets, technicians };
}

export async function getSlaPolicies() {
  return q<any>(`SELECT * FROM sla_policies ORDER BY resolution_minutes`);
}

export async function getPartsLite() {
  return q<any>(`SELECT id, sku, name_en, name_ar, stock, unit_price, unit_en, unit_ar FROM parts ORDER BY name_en`);
}

export async function getTenant() {
  return one<any>(`SELECT * FROM tenants ORDER BY id LIMIT 1`);
}

export async function getTeamLite() {
  return q<any>(`SELECT id, name_en, name_ar, role FROM users WHERE active ORDER BY name_en`);
}
