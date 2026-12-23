import type { Metadata } from "next";
import { getSql } from "@/lib/db";
import { ADDRESS, EVENT, MAPS_URL, type Signup } from "./party";
import { Signups } from "./Signups";
import { Snow } from "./Snow";
import Image from "next/image";

export const dynamic = "force-dynamic";

const TITLE = "Cascades Holly Jolly Time";
const BLURB =
  "F3 Cascades family Christmas party at Barlow Labs in Factoria. Sunday, December 27, 4 to 7 pm. Sign up for the potluck, the white elephant and games.";

export const metadata: Metadata = {
  title: `${TITLE} | Sunday, December 27`,
  description: BLURB,
  robots: { index: false, follow: false },
  openGraph: { title: TITLE, description: BLURB, type: "website" },
};

async function loadSignups(): Promise<Signup[]> {
  try {
    return (await getSql()`
      SELECT id, kind, name, category, item, adults, kids, players FROM party_signups
      WHERE event = ${EVENT} ORDER BY created_at`) as Signup[];
  } catch (err) {
    console.error("party signups failed to load", err);
    return [];
  }
}

const THEME = `:root{
  --background:150 38% 7%; --card:150 30% 11%; --popover:150 30% 9%;
  --muted:150 22% 16%; --muted-foreground:90 18% 72%;
  --border:150 22% 22%; --input:150 22% 22%;
  --primary:356 74% 50%; --primary-foreground:0 0% 100%; --ring:356 74% 50%;
  --accent:140 58% 58%; --accent-foreground:150 38% 7%;
}`;

const facts = [
  { label: "When", value: "Sunday, December 27", detail: "4:00 to 7:00 pm" },
  { label: "Who", value: "PAX and families", detail: "Family friendly, kids welcome" },
  { label: "Wear", value: "Holiday festive", detail: "No pajamas" },
];

export default async function HollyJollyPage() {
  const signups = await loadSignups();
  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-6">
      {/* Christmas red and green, for this page only. */}
      <style>{THEME}</style>
      <Snow />
      <section className="pt-6 pb-8 sm:flex sm:items-center sm:gap-8 sm:pt-12">
        <div className="-mx-5 sm:order-2 sm:mx-0 sm:w-64 sm:shrink-0">
          <Image
            src="/holly-jolly.jpg"
            alt="A black F3 kettlebell ornament hanging from a red ribbon on a lit Christmas tree"
            width={447}
            height={447}
            priority
            className="aspect-[4/3] w-full object-cover object-[50%_58%] sm:aspect-square sm:rounded-xl sm:border sm:border-border"
          />
        </div>
        <div className="pt-7 sm:pt-0">
          <p className="mb-4 text-xs uppercase tracking-[0.22em] text-accent">F3 Cascades · 2nd F</p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Cascades <span className="text-primary">Holly Jolly</span> Time
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Tis the season to be jolly. It&rsquo;s allowed even after the 25th. A family friendly second F gathering at
            Barlow Labs, home of Red Eye Reps, in Factoria.
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label} className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-accent">{f.label}</p>
            <p className="mt-1.5 font-semibold text-foreground">{f.value}</p>
            <p className="text-sm text-muted-foreground">{f.detail}</p>
          </div>
        ))}
      </section>

      <section className="mt-3 rounded-lg border border-border bg-card p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-accent">Where</p>
          <p className="mt-1.5 font-semibold text-foreground">Barlow Labs</p>
          <p className="text-sm text-muted-foreground">{ADDRESS}</p>
          <p className="mt-1 text-sm text-muted-foreground">Call or DM a Q if you need to be let in.</p>
        </div>
        <a
          href={MAPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block shrink-0 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 sm:mt-0"
        >
          Open in Maps
        </a>
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold">What to expect</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          Potluck food. Games. Crafts. Jokes (Redbox). Football? Music. Burpees? Awards? Celebration! The main event is a
          post-Christmas white elephant extravaganza: bring an item to re-gift if you want in.
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Your Qs are KnuckleBustre and b.u.n.n.y.s.l.o.p.e. Sign up below so they know how many to plan for.
        </p>
      </section>

      <Signups signups={signups} />

      <p className="mt-12 text-sm text-muted-foreground">
        Anyone with this link can add to the lists, and names are visible to everyone who opens it. You can remove your
        own entry from the phone or computer you added it on.
      </p>
    </div>
  );
}
