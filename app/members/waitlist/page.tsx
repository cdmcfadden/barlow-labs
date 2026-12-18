import Link from "next/link";
import { getSql } from "@/lib/db";
import { sessionPrefLabel } from "@/lib/waitlist";
import { addAttendees, markAttended, removeAttendee } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Waitlist | Barlow Labs" };

type Row = {
  id: number;
  name: string;
  email: string;
  session_pref: string;
  note: string;
  status: string;
  approved_by: string;
  created_at: string;
};

type Attendee = { email: string; added_by: string; created_at: string };

const day = (d: string) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Los_Angeles",
  });

export default async function WaitlistPage() {
  const sql = getSql();
  const [rows, attendees] = (await Promise.all([
    sql`SELECT id, name, email, session_pref, note, status, approved_by, created_at
        FROM community_waitlist ORDER BY (status = 'approved'), created_at DESC`,
    sql`SELECT email, added_by, created_at FROM session_attendees ORDER BY created_at DESC`,
  ])) as [Row[], Attendee[]];
  const waiting = rows.filter((r) => r.status !== "approved").length;
  const inviteLinkSet = (process.env.SLACK_INVITE_URL ?? "").trim().startsWith("https://");

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm text-muted-foreground">
        <Link href="/members" className="underline underline-offset-4 hover:text-foreground">Members</Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Waitlist</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        People who asked to join from the home page. Anyone on the session attendee list below is let in
        automatically; everyone else waits until they&rsquo;ve taken part in a session (monthly in person or weekly virtual).
        {waiting > 0 && ` ${waiting} waiting.`}
      </p>
      {!inviteLinkSet && (
        <p className="mt-4 max-w-2xl rounded-lg border border-accent/40 bg-accent/5 px-4 py-3 text-sm">
          No Slack invite link is configured (SLACK_INVITE_URL), so approved people are told an invitation
          is coming and you&rsquo;ll need to send it from Slack by hand.
        </p>
      )}

      {rows.length === 0 ? (
        <p className="mt-8 text-muted-foreground">Nobody has asked to join yet.</p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Session</th>
                <th className="px-4 py-3 font-medium">What they&rsquo;re building</th>
                <th className="px-4 py-3 font-medium">Requested</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 font-medium whitespace-nowrap">{r.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <a href={`mailto:${r.email}`} className="underline underline-offset-4 hover:text-foreground">
                      {r.email}
                    </a>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">{sessionPrefLabel(r.session_pref)}</td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-pre-wrap">{r.note || "—"}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{day(r.created_at)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.status === "approved" ? (
                      <span className="text-muted-foreground" title={r.approved_by}>Let in</span>
                    ) : (
                      <form action={markAttended}>
                        <input type="hidden" name="id" value={r.id} />
                        <button
                          type="submit"
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
                          title="Adds them to the attendee list and emails them their way in"
                        >
                          Attended, let in
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-14 text-xl font-semibold tracking-tight">Session attendees</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Add the email of everyone who takes part in a session. If they&rsquo;re already waiting they&rsquo;re
        let in and emailed right away; if they ask later, they&rsquo;re let in on the spot.
      </p>
      <form action={addAttendees} className="mt-4 max-w-2xl space-y-3">
        <label htmlFor="attendee-emails" className="block text-sm font-medium">
          Emails, separated by commas, spaces or new lines
        </label>
        <textarea
          id="attendee-emails"
          name="emails"
          rows={3}
          required
          placeholder="ada@example.com, grace@example.com"
          className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent"
        />
        <button
          type="submit"
          className="inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          Add attendees
        </button>
      </form>
      {attendees.length > 0 && (
        <ul className="mt-6 max-w-2xl divide-y divide-border rounded-lg border border-border text-sm">
          {attendees.map((a) => (
            <li key={a.email} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span>
                {a.email}
                <span className="ml-2 text-muted-foreground">
                  added {day(a.created_at)}
                  {a.added_by ? ` by ${a.added_by}` : ""}
                </span>
              </span>
              <form action={removeAttendee}>
                <input type="hidden" name="email" value={a.email} />
                <button type="submit" className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground">
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
