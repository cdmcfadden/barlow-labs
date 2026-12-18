"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { SESSION_COOKIE, openSession } from "@/lib/session";
import { WORKSPACES } from "@/lib/workspaces";
import { EMAIL_RE, approve } from "@/lib/waitlist-server";

/** Middleware already gates /members; this re-checks so the action can't be called without a Barlow session. */
async function member(): Promise<string> {
  const session = await openSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session || (session.team ?? WORKSPACES[0].teamId) !== WORKSPACES[0].teamId) {
    throw new Error("unauthorized");
  }
  return session.name || session.email || session.sub;
}

/**
 * Records people who have taken part in a session. Anyone already waiting
 * under one of these emails is approved and emailed their way in.
 */
export async function addAttendees(formData: FormData): Promise<void> {
  const by = await member();
  const emails = [
    ...new Set(
      String(formData.get("emails") ?? "")
        .toLowerCase()
        .split(/[\s,;]+/)
        .map((e) => e.trim())
        .filter((e) => e.length <= 320 && EMAIL_RE.test(e)),
    ),
  ].slice(0, 200);
  if (!emails.length) return;

  const sql = getSql();
  for (const email of emails) {
    await sql`INSERT INTO session_attendees (email, added_by) VALUES (${email}, ${by}) ON CONFLICT (email) DO NOTHING`;
  }
  const waiting = (await sql`
    SELECT id FROM community_waitlist WHERE status <> 'approved' AND email = ANY(${emails})`) as { id: number }[];
  for (const w of waiting) await approve(w.id, by);
  revalidatePath("/members/waitlist");
}

/** One click for someone on the waitlist who has now taken part in a session. */
export async function markAttended(formData: FormData): Promise<void> {
  const by = await member();
  const id = Number(formData.get("id"));
  if (!Number.isInteger(id)) return;
  const sql = getSql();
  const rows = (await sql`SELECT email FROM community_waitlist WHERE id = ${id}`) as { email: string }[];
  if (!rows.length) return;
  await sql`INSERT INTO session_attendees (email, added_by) VALUES (${rows[0].email}, ${by}) ON CONFLICT (email) DO NOTHING`;
  await approve(id, by);
  revalidatePath("/members/waitlist");
}

export async function removeAttendee(formData: FormData): Promise<void> {
  await member();
  const email = String(formData.get("email") ?? "");
  await getSql()`DELETE FROM session_attendees WHERE email = ${email}`;
  revalidatePath("/members/waitlist");
}
