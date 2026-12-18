import { Resend } from "resend";
import { getSql } from "@/lib/db";
import { sessionPrefLabel } from "@/lib/waitlist";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type WaitlistRow = {
  id: number;
  name: string;
  email: string;
  session_pref: string;
  note: string;
  status: string;
};

const teamInbox = () => process.env.WAITLIST_NOTIFY_EMAIL ?? "hello@barlow-labs.com";
const fromAddress = () => process.env.WAITLIST_FROM_EMAIL ?? "Barlow Labs <hello@barlow-labs.com>";
const siteUrl = () => process.env.SITE_URL ?? "https://www.barlow-labs.com";
/** A Slack shared invite link (Slack → Invite people → Copy invite link). */
const slackInvite = () => {
  const url = (process.env.SLACK_INVITE_URL ?? "").trim();
  return url.startsWith("https://") ? url : "";
};

function resend(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn("RESEND_API_KEY not set; waitlist email skipped");
    return null;
  }
  return new Resend(apiKey);
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export async function hasAttended(email: string): Promise<boolean> {
  const rows = (await getSql()`SELECT 1 FROM session_attendees WHERE email = ${email}`) as unknown[];
  return rows.length > 0;
}

/**
 * Marks a waiting request approved and emails the person their way in.
 * Returns false when the request was already approved, so nobody is emailed twice.
 */
export async function approve(id: number, by: string): Promise<boolean> {
  const rows = (await getSql()`
    UPDATE community_waitlist
    SET status = 'approved', approved_at = now(), approved_by = ${by}
    WHERE id = ${id} AND status <> 'approved'
    RETURNING id, name, email, session_pref, note, status`) as WaitlistRow[];
  if (!rows.length) return false;
  try {
    await sendApproved(rows[0].email);
  } catch (err) {
    console.error("Waitlist approval email failed", err);
  }
  return true;
}

const PRODUCTS: [string, string][] = [
  ["yoova", "one place for your home documents, scheduled maintenance and recommended vendors"],
  ["Speak Easy", "AI-powered mock interviews that call your phone and coach you"],
  ["DeepTunnel", "tap an NFC tag and your distracting apps go dark until you tap out"],
  ["PlaceMont", "a two-person scorecard for finding a home in Seattle"],
  ["Lanternflies", "founders trading testing time to squash each other's bugs"],
];

/**
 * Applicant emails use fixed wording only: nothing typed into the public form
 * is echoed to the address given, so the form can't be used to send someone
 * else arbitrary text.
 */
export async function sendWelcome(email: string): Promise<boolean> {
  const client = resend();
  if (!client) return false;
  const intro =
    "Thanks for asking to join Barlow Labs. We're really glad you found us.";
  const who =
    "We're a low-key group of builders (we prefer the term bootstrappers) who meet every week to " +
    "encourage each other, hold each other accountable and share what we're learning. The idea we " +
    "keep coming back to is simple: a person must not serve their tech.";
  const next =
    "What happens next: joining is by invitation, and everyone starts by taking part in one of our " +
    "sessions. We meet in person once a month and virtually every week, so you can pick whichever " +
    "suits you. We'll get back to you soon with details for an upcoming " +
    "one. In the meantime, just reply to this email if you have questions.";
  const { error } = await client.emails.send({
    from: fromAddress(),
    to: email,
    replyTo: teamInbox(),
    subject: "Thanks for knocking! You're on the Barlow Labs waitlist",
    html:
      `<p>${esc(intro)}</p><p>${esc(who)}</p>` +
      `<p>Here's some of what's on the workbench right now:</p><ul>` +
      PRODUCTS.map(([n, d]) => `<li><strong>${esc(n)}</strong>: ${esc(d)}</li>`).join("") +
      `</ul><p>You can read more of our story at <a href="${siteUrl()}/story">${esc(siteUrl().replace(/^https?:\/\//, ""))}/story</a>.</p>` +
      `<p>${esc(next)}</p><p>— The Barlow Labs bootstrappers</p>`,
    text:
      `${intro}\n\n${who}\n\nHere's some of what's on the workbench right now:\n` +
      PRODUCTS.map(([n, d]) => `  - ${n}: ${d}`).join("\n") +
      `\n\nYou can read more of our story at ${siteUrl()}/story\n\n${next}\n\n— The Barlow Labs bootstrappers`,
  });
  if (error) console.error("Resend error (welcome)", error);
  return !error;
}

export async function sendApproved(email: string): Promise<boolean> {
  const client = resend();
  if (!client) return false;
  const invite = slackInvite();
  const intro =
    "Good news: since you've already taken part in one of our sessions, you're in. Welcome to Barlow Labs!";
  const how = invite
    ? "Use the link below to join our Slack. It's meant just for you, so please don't pass it along."
    : "We'll send your Slack invitation to this email address shortly.";
  const { error } = await client.emails.send({
    from: fromAddress(),
    to: email,
    replyTo: teamInbox(),
    subject: "You're in! Welcome to Barlow Labs",
    html:
      `<p>${esc(intro)}</p><p>${esc(how)}</p>` +
      (invite ? `<p><a href="${esc(invite)}">Join the Barlow Labs Slack</a></p>` : "") +
      `<p>See you in there, and at the next session.</p><p>— The Barlow Labs bootstrappers</p>`,
    text:
      `${intro}\n\n${how}\n` +
      (invite ? `\n${invite}\n` : "") +
      `\nSee you in there, and at the next session.\n\n— The Barlow Labs bootstrappers`,
  });
  if (error) console.error("Resend error (approved)", error);
  return !error;
}

/** Tells the team about a new request, and whether it was let in automatically. */
export async function sendTeamNotice(row: WaitlistRow, autoApproved: boolean): Promise<boolean> {
  const client = resend();
  if (!client) return false;
  const listUrl = `${siteUrl()}/members/waitlist`;
  const prefLabel = sessionPrefLabel(row.session_pref);
  const verdict = autoApproved
    ? slackInvite()
      ? "They have already taken part in a session, so they were approved automatically and emailed the Slack invite link."
      : "They have already taken part in a session, so they were approved automatically. No SLACK_INVITE_URL is set, so please send their Slack invitation by hand."
    : "They are not on the session attendee list yet. Invite them to a session (monthly in person or weekly virtual), then mark them as attended on the waitlist page to let them in.";
  const { error } = await client.emails.send({
    from: fromAddress(),
    to: teamInbox(),
    replyTo: row.email,
    subject: `${autoApproved ? "Approved" : "New"} Barlow Labs waitlist request: ${row.name}`,
    html:
      `<p><strong>${esc(row.name)}</strong> (${esc(row.email)}) asked to join Barlow Labs.</p>` +
      `<p>Session preference: <strong>${esc(prefLabel)}</strong></p>` +
      (row.note ? `<p>About them:</p><blockquote>${esc(row.note).replace(/\n/g, "<br>")}</blockquote>` : "") +
      `<p>${esc(verdict)}</p><p><a href="${listUrl}">Open the waitlist</a></p>`,
    text:
      `${row.name} (${row.email}) asked to join Barlow Labs.\n\nSession preference: ${prefLabel}\n` +
      (row.note ? `\nAbout them:\n${row.note}\n` : "") +
      `\n${verdict}\n\nWaitlist: ${listUrl}`,
  });
  if (error) console.error("Resend error (team notice)", error);
  return !error;
}
