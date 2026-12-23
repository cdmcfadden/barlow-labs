// Setup for event sign-up sheets (potluck dishes, gifts, games). Safe to run again.
// Run: node --env-file=.env.local scripts/create-party-table.mjs
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);

await sql`CREATE TABLE IF NOT EXISTS party_signups (
  id SERIAL PRIMARY KEY,
  event TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  item TEXT NOT NULL DEFAULT '',
  -- Kept in the browser of whoever signed up, so they can remove their own entry.
  token TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;
// Head counts for the "who's coming" list.
await sql`ALTER TABLE party_signups ADD COLUMN IF NOT EXISTS adults INT NOT NULL DEFAULT 0`;
await sql`ALTER TABLE party_signups ADD COLUMN IF NOT EXISTS kids INT NOT NULL DEFAULT 0`;
// How many people in the family are playing the white elephant.
await sql`ALTER TABLE party_signups ADD COLUMN IF NOT EXISTS players INT NOT NULL DEFAULT 0`;
await sql`CREATE INDEX IF NOT EXISTS party_signups_event ON party_signups (event, kind, created_at)`;
console.log("party_signups table ready");
