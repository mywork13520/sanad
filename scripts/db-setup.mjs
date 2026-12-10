import { readFileSync } from "node:fs";
import { Client } from "pg";
import { seed } from "../db/seed.mjs";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set");
  process.exit(1);
}

const client = new Client({
  connectionString: url,
  ssl: url.includes("neon.tech") ? { rejectUnauthorized: false } : undefined,
});

await client.connect();
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");
await client.query(schema);
console.log("schema applied");
const counts = await seed(client);
console.log("seeded", counts);
const check = await client.query("SELECT count(*)::int AS c FROM work_orders");
console.log("work orders in db:", check.rows[0].c);
await client.end();
