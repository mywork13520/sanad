DROP TABLE IF EXISTS wo_events, time_logs, wo_parts, wo_tasks, work_orders, pm_schedules, assets, sites, customers, parts, sla_policies, users, tenants CASCADE;

CREATE TABLE tenants (
  id serial PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  timezone text NOT NULL DEFAULT 'Africa/Cairo',
  currency text NOT NULL DEFAULT 'EGP',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE users (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  email text NOT NULL UNIQUE,
  role text NOT NULL CHECK (role IN ('admin','dispatcher','technician')),
  password_hash text NOT NULL,
  phone text,
  avatar_color text NOT NULL DEFAULT '#0f766e',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE customers (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  name_en text NOT NULL,
  name_ar text NOT NULL,
  contact_en text,
  contact_ar text,
  phone text,
  email text,
  city_en text,
  city_ar text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sites (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  customer_id int NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  address_en text,
  address_ar text,
  city_en text,
  city_ar text
);

CREATE TABLE assets (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  site_id int REFERENCES sites(id) ON DELETE SET NULL,
  code text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  category text NOT NULL,
  brand text,
  model text,
  serial text,
  installed_on date,
  warranty_until date,
  status text NOT NULL DEFAULT 'operational' CHECK (status IN ('operational','down','retired')),
  criticality text NOT NULL DEFAULT 'medium' CHECK (criticality IN ('low','medium','high','critical'))
);

CREATE TABLE pm_schedules (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  asset_id int NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  frequency_days int NOT NULL,
  last_done_on date,
  next_due_on date NOT NULL,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  assignee_id int REFERENCES users(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE work_orders (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  code text NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('corrective','preventive','inspection')),
  customer_id int NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  site_id int REFERENCES sites(id) ON DELETE SET NULL,
  asset_id int REFERENCES assets(id) ON DELETE SET NULL,
  title_en text NOT NULL,
  title_ar text NOT NULL,
  description_en text,
  description_ar text,
  priority text NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','scheduled','in_progress','on_hold','done','cancelled')),
  assignee_id int REFERENCES users(id) ON DELETE SET NULL,
  created_by int REFERENCES users(id) ON DELETE SET NULL,
  scheduled_for timestamptz,
  sla_due_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  resolution_en text,
  resolution_ar text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wo_tasks (
  id serial PRIMARY KEY,
  work_order_id int NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  label_en text NOT NULL,
  label_ar text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  position int NOT NULL DEFAULT 0
);

CREATE TABLE parts (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  sku text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  category text,
  stock int NOT NULL DEFAULT 0,
  min_stock int NOT NULL DEFAULT 0,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  unit_en text,
  unit_ar text
);

CREATE TABLE wo_parts (
  id serial PRIMARY KEY,
  work_order_id int NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  part_id int NOT NULL REFERENCES parts(id),
  qty int NOT NULL DEFAULT 1,
  unit_price numeric(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE time_logs (
  id serial PRIMARY KEY,
  work_order_id int NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  user_id int NOT NULL REFERENCES users(id),
  minutes int NOT NULL,
  note text,
  logged_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wo_events (
  id serial PRIMARY KEY,
  work_order_id int NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
  actor_id int REFERENCES users(id) ON DELETE SET NULL,
  kind text NOT NULL,
  message_en text NOT NULL,
  message_ar text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE sla_policies (
  id serial PRIMARY KEY,
  tenant_id int NOT NULL REFERENCES tenants(id),
  priority text NOT NULL CHECK (priority IN ('low','normal','high','urgent')),
  response_minutes int NOT NULL,
  resolution_minutes int NOT NULL,
  UNIQUE (tenant_id, priority)
);

CREATE INDEX idx_wo_status ON work_orders(status);
CREATE INDEX idx_wo_created ON work_orders(created_at DESC);
CREATE INDEX idx_wo_customer ON work_orders(customer_id);
CREATE INDEX idx_wo_assignee ON work_orders(assignee_id);
CREATE INDEX idx_wo_asset ON work_orders(asset_id);
CREATE INDEX idx_pm_due ON pm_schedules(next_due_on);
CREATE INDEX idx_events_wo ON wo_events(work_order_id, created_at);
