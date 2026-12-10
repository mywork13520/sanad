# Sanad — field service & maintenance

A field service management platform: work orders with a real lifecycle, preventive-maintenance
schedules that generate jobs, an asset register, technicians, spare-parts inventory with stock
consumption, service-level timers and reports.

- Next.js (App Router) + TypeScript + Tailwind CSS
- PostgreSQL (Neon) through `pg`
- Arabic / English with full RTL, light and dark themes
- Cookie session auth with scrypt password hashing and role-based views

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Operations manager | admin@sanad.app | Sanad1234 |
| Dispatcher | mona@sanad.app | Sanad1234 |
| Field technician | karim@sanad.app | Sanad1234 |

## Running locally

```bash
npm install
cp .env.example .env.local   # set DATABASE_URL and SESSION_SECRET
npm run db:setup             # creates the schema and seeds demo data
npm run dev
```

The data is sample data for a portfolio demo: companies, sites and equipment are invented.

## Structure

```
app/[locale]/(app)   dashboard, work orders, maintenance, assets, customers, team, inventory, reports, settings
app/[locale]/login   sign in
lib/                 db access, session auth, i18n dictionary, data queries
lib/actions          server actions for every mutation
db/                  schema.sql and the seed script
components/          shell, tables, charts, forms
```
