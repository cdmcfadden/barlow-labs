import Link from "next/link";
import { cookies } from "next/headers";
import { SESSION_COOKIE, openSession } from "@/lib/session";
import BootstrapperTable from "./BootstrapperTable";
import LanternflySection from "./LanternflySection";
import DocumentsArea from "./DocumentsArea";

export const metadata = { title: "Members | Barlow Labs" };

export default async function MembersPage() {
  const cookieStore = await cookies();
  const session = await openSession(cookieStore.get(SESSION_COOKIE)?.value);

  return (
    <section className="mx-auto max-w-6xl px-6 py-16">
      <p className="text-sm text-muted-foreground">Barlow Labs team</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">
        Welcome{session?.name ? `, ${session.name}` : ""}
      </h1>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        This area is only visible to members of the Barlow Labs Slack workspace.
      </p>
      <p className="mt-4 max-w-2xl text-muted-foreground">
        <Link href="/members/archive" className="underline underline-offset-4 hover:text-foreground">
          Slack archive
        </Link>{" "}
        — everything we said in Slack, kept past the 90-day cutoff.
      </p>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        <Link href="/members/engineering" className="underline underline-offset-4 hover:text-foreground">
          Engineering
        </Link>{" "}
        — who is closing what in Jira and GitHub, what bounces back from QA, and what is stuck.
      </p>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        <Link href="/members/finance" className="underline underline-offset-4 hover:text-foreground">
          Finance
        </Link>{" "}
        — weekly spending from the Mercury account: what went out, to whom, and how long the cash lasts.
      </p>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        <Link href="/members/surveys" className="underline underline-offset-4 hover:text-foreground">
          Surveys
        </Link>{" "}
        — customer surveys with public links, ranked results and every response.
      </p>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        <Link href="/members/waitlist" className="underline underline-offset-4 hover:text-foreground">
          Waitlist
        </Link>{" "}
        — people who asked to join from the home page and still need a first weekly session.
      </p>
      <DocumentsArea />
      <BootstrapperTable />
      {session && <LanternflySection me={{ sub: session.sub, name: session.name }} />}
      <div className="mt-8">
        <form action="/api/auth/logout" method="post">
          <button
            type="submit"
            className="text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground transition-colors"
          >
            Sign out
          </button>
        </form>
      </div>
    </section>
  );
}
