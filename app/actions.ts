"use server";

import { headers } from "next/headers";
import { getSql } from "@/lib/db";
import { SESSION_PREFS } from "@/lib/waitlist";
import {
  EMAIL_RE,
  approve,
  hasAttended,
  sendTeamNotice,
  sendWelcome,
  type WaitlistRow,
} from "@/lib/waitlist-server";

export type CommunityWaitlistState = {
  status: "idle" | "success" | "error";
  message: string;
};

const THANKS =
  "Thanks! Check your inbox for a note from us. If you've already joined one of our sessions you're in; otherwise we'll be in touch about an upcoming one.";

export async function joinCommunityWaitlist(
  _prev: CommunityWaitlistState,
  formData: FormData,
): Promise<CommunityWaitlistState> {
  // Honeypot: real people never see or fill this field.
  if (String(formData.get("company_website") ?? "").trim()) {
    return { status: "success", message: THANKS };
  }

  const name = String(formData.get("name") ?? "").trim().slice(0, 200);
  const email = String(formData.get("email") ?? "").trim().toLowerCase().slice(0, 320);
  const pref = String(formData.get("session_pref") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 2000);

  if (!name) return { status: "error", message: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { status: "error", message: "Please enter a valid email address." };
  if (!SESSION_PREFS.some((p) => p.value === pref)) {
    return { status: "error", message: "Please choose how you'd like to join a session." };
  }

  const userAgent = ((await headers()).get("user-agent") ?? "").slice(0, 400);

  let row: WaitlistRow;
  let isNew: boolean;
  try {
    // One row per email: signing up again updates the request instead of duplicating it.
    const rows = (await getSql()`
      INSERT INTO community_waitlist (name, email, session_pref, note, user_agent)
      VALUES (${name}, ${email}, ${pref}, ${note}, ${userAgent})
      ON CONFLICT (email) DO UPDATE
        SET name = EXCLUDED.name, session_pref = EXCLUDED.session_pref,
            note = EXCLUDED.note, user_agent = EXCLUDED.user_agent, updated_at = now()
      RETURNING id, name, email, session_pref, note, status, (xmax = 0) AS is_new`) as (WaitlistRow & {
      is_new: boolean;
    })[];
    row = rows[0];
    isNew = rows[0].is_new;
  } catch (err) {
    console.error("Community waitlist save failed", err);
    return { status: "error", message: "We couldn't save your request. Please try again." };
  }

  // The request is saved; a failed email must not make the person redo it.
  try {
    // Anyone who has already taken part in a session is let in on the spot.
    // approve() only acts once, so asking again never re-sends the invite.
    const autoApproved =
      row.status !== "approved" && (await hasAttended(email)) && (await approve(row.id, "auto: attended a session"));

    // Repeat submissions don't re-send, so the form can't be used to spam an inbox.
    if (isNew) {
      const [teamOk] = await Promise.all([
        sendTeamNotice(row, autoApproved),
        autoApproved ? Promise.resolve(true) : sendWelcome(email),
      ]);
      if (teamOk) await getSql()`UPDATE community_waitlist SET notified = true WHERE id = ${row.id}`;
    } else if (autoApproved) {
      await sendTeamNotice(row, true);
    }
  } catch (err) {
    console.error("Community waitlist follow-up failed", err);
  }

  return { status: "success", message: THANKS };
}
