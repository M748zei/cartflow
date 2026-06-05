import { readFile } from "fs/promises";
import { Client } from "pg";

const ref = process.env.SUPABASE_PROJECT_REF || "jjrzejtwyzgznrheefbv";
const password = process.env.SUPABASE_DB_PASSWORD;
const file = process.argv[2];

if (!password) {
  console.error("Set SUPABASE_DB_PASSWORD env var.");
  process.exit(1);
}
if (!file) {
  console.error("Usage: SUPABASE_DB_PASSWORD=... node scripts/apply-migration.mjs <file.sql>");
  process.exit(1);
}

const candidates = [
  `postgresql://postgres:${encodeURIComponent(password)}@db.${ref}.supabase.co:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-eu-west-3.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-eu-central-1.pooler.supabase.com:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-us-east-1.pooler.supabase.com:5432/postgres`,
];

const sql = await readFile(file, "utf-8");

for (const conn of candidates) {
  const client = new Client({
    connectionString: conn,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  });
  const host = conn.split("@")[1].split("/")[0];
  try {
    await client.connect();
    console.log("CONNECTED via", host);
    await client.query(sql);
    console.log("MIGRATION_OK");
    await client.end();
    process.exit(0);
  } catch (e) {
    console.log("FAIL", host, "-", e.message);
    try {
      await client.end();
    } catch {}
  }
}
console.log("ALL_FAILED");
process.exit(1);
