// Setup for the community waitlist. Safe to run again.
// Run: node --env-file=.env.local scripts/create-waitlist-table.mjs
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);

await sql`CREATE TABLE IF NOT EXISTS community_waitlist (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  session_pref TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  notified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;
// 'waiting' until the person has taken part in a session, then 'approved'.
await sql`ALTER TABLE community_waitlist ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'waiting'`;
await sql`ALTER TABLE community_waitlist ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ`;
await sql`ALTER TABLE community_waitlist ADD COLUMN IF NOT EXISTS approved_by TEXT NOT NULL DEFAULT ''`;

// Everyone who has taken part in a session. A waitlist request from one of
// these emails is let in automatically.
await sql`CREATE TABLE IF NOT EXISTS session_attendees (
  email TEXT PRIMARY KEY,
  added_by TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
)`;
console.log("community_waitlist and session_attendees tables ready");
