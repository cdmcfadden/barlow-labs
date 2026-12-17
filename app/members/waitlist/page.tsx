import Link from "next/link";
import { getSql } from "@/lib/db";
import { sessionPrefLabel } from "@/lib/waitlist";

export const dynamic = "force-dynamic";
export const metadata = { title: "Waitlist | Barlow Labs" };

type Row = {
  id: number;
  name: string;
  email: string;
  session_pref: string;
  note: string;
  created_at: string;
};

export default async function WaitlistPage() {
  const rows = (await getSql()`
    SELECT id, name, email, session_pref, note, created_at
    FROM community_waitlist ORDER BY created_at DESC`) as Row[];

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm text-muted-foreground">
        <Link href="/members" className="underline underline-offset-4 hover:text-foreground">Members</Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Waitlist</h1>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        People who asked to join from the home page. Invite them to a weekly session first; add them to
        Slack only after they&rsquo;ve taken part in one.
      </p>
      {rows.length === 0 ? (
        <p className="mt-8 text-muted-foreground">Nobody is waiting right now.</p>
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
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      timeZone: "America/Los_Angeles",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
