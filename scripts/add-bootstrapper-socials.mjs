// Adds LinkedIn and X columns to the members Bootstrapper Details table. Safe to run again.
// Run: node --env-file=.env.local scripts/add-bootstrapper-socials.mjs
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);

await sql`ALTER TABLE bootstrappers ADD COLUMN IF NOT EXISTS linkedin TEXT NOT NULL DEFAULT ''`;
await sql`ALTER TABLE bootstrappers ADD COLUMN IF NOT EXISTS x_handle TEXT NOT NULL DEFAULT ''`;
console.log("bootstrappers.linkedin and bootstrappers.x_handle ready");
