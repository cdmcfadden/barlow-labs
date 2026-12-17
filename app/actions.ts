"use server";

import { headers } from "next/headers";
import { Resend } from "resend";
import { getSql } from "@/lib/db";
import { SESSION_PREFS, sessionPrefLabel } from "@/lib/waitlist";

export type CommunityWaitlistState = {
  status: "idle" | "success" | "error";
  message: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const THANKS =
  "You're on the waitlist. We'll email you about an upcoming weekly session — that's the first step to an invitation.";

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

  let id: number;
  let isNew: boolean;
  try {
    // One row per email: signing up again updates the request instead of duplicating it.
    const rows = (await getSql()`
      INSERT INTO community_waitlist (name, email, session_pref, note, user_agent)
      VALUES (${name}, ${email}, ${pref}, ${note}, ${userAgent})
      ON CONFLICT (email) DO UPDATE
        SET name = EXCLUDED.name, session_pref = EXCLUDED.session_pref,
            note = EXCLUDED.note, user_agent = EXCLUDED.user_agent, updated_at = now()
      RETURNING id, (xmax = 0) AS is_new`) as { id: number; is_new: boolean }[];
    id = rows[0].id;
    isNew = rows[0].is_new;
  } catch (err) {
    console.error("Community waitlist save failed", err);
    return { status: "error", message: "We couldn't save your request. Please try again." };
  }

  // The request is saved; a failed email must not make the person redo it.
  // Repeat submissions don't re-send, so the form can't be used to spam an inbox.
  if (isNew) {
    try {
      if (await notify(name, email, pref, note)) {
        await getSql()`UPDATE community_waitlist SET notified = true WHERE id = ${id}`;
      }
    } catch (err) {
      console.error("Community waitlist notification failed", err);
    }
  }

  return { status: "success", message: THANKS };
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

async function notify(name: string, email: string, pref: string, note: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY not set; community waitlist request saved without notification");
    return false;
  }
  const to = process.env.WAITLIST_NOTIFY_EMAIL ?? "hello@barlow-labs.com";
  const from = process.env.WAITLIST_FROM_EMAIL ?? "Barlow Labs <hello@barlow-labs.com>";
  const site = process.env.SITE_URL ?? "https://barlow-labs.com";
  const listUrl = `${site}/members/waitlist`;
  const prefLabel = sessionPrefLabel(pref);
  const resend = new Resend(apiKey);

  const [team, confirm] = await Promise.all([
    resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `New Barlow Labs waitlist request: ${name}`,
      html:
        `<p><strong>${esc(name)}</strong> (${esc(email)}) asked to join Barlow Labs.</p>` +
        `<p>Session preference: <strong>${esc(prefLabel)}</strong></p>` +
        (note ? `<p>About them:</p><blockquote>${esc(note).replace(/\n/g, "<br>")}</blockquote>` : "") +
        `<p>Invite them to a weekly session before adding them to Slack.</p>` +
        `<p><a href="${listUrl}">See the whole waitlist</a></p>`,
      text:
        `${name} (${email}) asked to join Barlow Labs.\n\nSession preference: ${prefLabel}\n` +
        (note ? `\nAbout them:\n${note}\n` : "") +
        `\nInvite them to a weekly session before adding them to Slack.\n\nWaitlist: ${listUrl}`,
    }),
    // Fixed wording only: nothing the visitor typed is echoed to the address they gave.
    resend.emails.send({
      from,
      to: email,
      replyTo: to,
      subject: "You're on the Barlow Labs waitlist",
      html:
        `<p>Thanks for your interest in Barlow Labs.</p>` +
        `<p>Joining is by invitation only, and every new bootstrapper starts by taking part in one of ` +
        `our weekly sessions, in person or virtual. We'll be in touch with details for an upcoming one.</p>` +
        `<p>— The Barlow Labs bootstrappers</p>`,
      text:
        "Thanks for your interest in Barlow Labs.\n\n" +
        "Joining is by invitation only, and every new bootstrapper starts by taking part in one of " +
        "our weekly sessions, in person or virtual. We'll be in touch with details for an upcoming one.\n\n" +
        "— The Barlow Labs bootstrappers",
    }),
  ]);
  if (team.error || confirm.error) {
    console.error("Resend error", { team: team.error, confirm: confirm.error });
  }
  return !team.error;
}
