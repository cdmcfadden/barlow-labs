"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { removeSignup, signUp, type SignupState } from "./actions";
import { FOOD_CATEGORIES, type Signup } from "./party";

const initialState: SignupState = { status: "idle", message: "" };
const STORE = "holly-jolly-mine";
const NAME = "holly-jolly-name";

const field =
  "w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";
const label = "mb-1.5 block text-sm font-medium text-foreground";
const step = "rounded-lg border border-border bg-background/40 p-4";

type Mine = Record<string, string>;

type Section = {
  title: string;
  tagline: string;
  image: string;
  alt: string;
  total: string;
  unit: string;
  empty: string;
  chips?: { label: string; count: number }[];
  rows: { id: number; main: string; sub: string; tag?: string }[];
};

function readMine(): Mine {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Mine;
  } catch {
    return {};
  }
}

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export function Signups({ signups }: { signups: Signup[] }) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(signUp, initialState);
  const [mine, setMine] = useState<Mine>({});
  const [savedName, setSavedName] = useState("");
  const [gift, setGift] = useState(false);
  const [removing, startRemoving] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setMine(readMine());
    try {
      setSavedName(localStorage.getItem(NAME) ?? "");
    } catch {}
  }, []);

  useEffect(() => {
    if (state.status !== "success" || !state.added) return;
    const next = { ...readMine() };
    for (const id of state.added.ids) next[id] = state.added.token;
    const name = (formRef.current?.elements.namedItem("name") as HTMLInputElement | null)?.value ?? "";
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
      localStorage.setItem(NAME, name);
    } catch {}
    setMine(next);
    setSavedName(name);
    setGift(false);
    formRef.current?.reset();
  }, [state]);

  function remove(id: number) {
    const token = mine[id];
    if (!token) return;
    startRemoving(async () => {
      await removeSignup(id, token);
      const next = { ...readMine() };
      delete next[id];
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {}
      setMine(next);
      router.refresh();
    });
  }

  const of = (kind: Signup["kind"]) => signups.filter((s) => s.kind === kind);
  const rsvps = of("rsvp");
  const food = of("food");
  const gifts = of("gift");
  const games = of("game");
  const adults = rsvps.reduce((n, s) => n + s.adults, 0);
  const kids = rsvps.reduce((n, s) => n + s.kids, 0);
  // Already counted on this device: coming back only adds a dish, gift or game.
  const counted = rsvps.some((s) => mine[s.id]);

  // Entries saved before the player count existed count as one player.
  const players = gifts.reduce((n, s) => n + (s.players || 1), 0);

  const lists: Section[] = [
    {
      title: "Who's coming",
      tagline: "The more the merrier. Bring the 2.0s.",
      image: "/holly-jolly/crowd.jpg",
      alt: "Adults and kids laughing together at a Christmas party",
      total: `${adults + kids}`,
      unit: `${plural(adults, "adult", "adults")} · ${plural(kids, "kid", "kids")}`,
      empty: "Nobody yet. Be the first on the list.",
      rows: rsvps.map((s) => ({
        id: s.id,
        main: s.name,
        sub: plural(s.adults, "adult", "adults") + (s.kids ? `, ${plural(s.kids, "kid", "kids")}` : ""),
      })),
    },
    {
      title: "Potluck",
      tagline: "Check what's covered, then fill a gap.",
      image: "/holly-jolly/potluck.jpg",
      alt: "A long table full of homemade holiday dishes",
      total: `${food.length}`,
      unit: food.length === 1 ? "dish" : "dishes",
      chips: FOOD_CATEGORIES.map((c) => ({ label: c, count: food.filter((s) => s.category === c).length })),
      empty: "The table is empty. Somebody bring the brisket.",
      rows: food.map((s) => ({ id: s.id, main: s.item, sub: s.name, tag: s.category })),
    },
    {
      title: "White elephant",
      tagline: "Re-gift it, wrap it, steal something better.",
      image: "/holly-jolly/gifts.jpg",
      alt: "A pile of oddly shaped wrapped gifts beside a Christmas tree",
      total: `${players}`,
      unit: players === 1 ? "player" : "players",
      empty: "Nobody's playing yet. Someone has to go first.",
      rows: gifts.map((s) => ({
        id: s.id,
        main: s.name,
        sub: `${plural(s.players || 1, "player", "players")}${s.item ? ` · Hint: ${s.item}` : ""}`,
      })),
    },
    {
      title: "Games",
      tagline: "Bring one the kids and the PAX can jump into.",
      image: "/holly-jolly/games.jpg",
      alt: "Cards, dice and game pieces on a table at a Christmas party",
      total: `${games.length}`,
      unit: games.length === 1 ? "game" : "games",
      empty: "No games yet. Burpees are the fallback.",
      rows: games.map((s) => ({ id: s.id, main: s.item, sub: s.name })),
    },
  ];

  return (
    <>
      <section className="mt-12 rounded-xl border border-primary/50 bg-card p-5 sm:p-6">
        <h2 className="text-2xl font-semibold">{counted ? "Add something else" : "Sign up"}</h2>
        <p className="mt-2 text-muted-foreground">
          {counted
            ? "You're already counted. Add another dish, a gift or a game."
            : "Your name once, then fill in whatever you're bringing. Everything but the head count is optional."}
        </p>

        <form ref={formRef} action={formAction} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="hj-name" className={label}>
                Your name
              </label>
              <input
                id="hj-name"
                name="name"
                required
                maxLength={60}
                autoComplete="nickname"
                placeholder="F3 name or real name"
                defaultValue={savedName}
                key={savedName}
                className={field}
              />
            </div>
            {counted ? (
              <input type="hidden" name="counted" value="1" />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="hj-adults" className={label}>
                    Total adults
                  </label>
                  <input id="hj-adults" name="adults" type="number" inputMode="numeric" min={1} max={10} defaultValue={1} required className={field} />
                </div>
                <div>
                  <label htmlFor="hj-kids" className={label}>
                    Total kids
                  </label>
                  <input id="hj-kids" name="kids" type="number" inputMode="numeric" min={0} max={12} defaultValue={0} required className={field} />
                </div>
              </div>
            )}
          </div>

          <div className={step}>
            <label htmlFor="hj-dish" className={label}>
              Potluck dish <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input id="hj-dish" name="dish" maxLength={120} placeholder="Smoked brisket, mac and cheese…" className={field} />
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Kind of dish">
              {FOOD_CATEGORIES.map((c) => (
                <label
                  key={c}
                  className="cursor-pointer rounded-lg border border-border px-3.5 py-2 text-sm text-foreground transition-colors hover:bg-muted has-[:checked]:border-accent has-[:checked]:bg-accent/15 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-accent"
                >
                  <input type="radio" name="category" value={c} className="sr-only" />
                  {c}
                </label>
              ))}
            </div>
          </div>

          <div className={step}>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                name="gift"
                checked={gift}
                onChange={(e) => setGift(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[hsl(var(--primary))]"
              />
              <span>
                <span className="block text-sm font-medium text-foreground">I&rsquo;m in for the white elephant</span>
                <span className="block text-sm text-muted-foreground">
                  Everyone playing brings one wrapped gift, ideally something to re-gift. We take turns opening a
                  new gift or stealing one that&rsquo;s already open. Open to adults and kids.
                </span>
              </span>
            </label>
            {gift && (
              <div className="mt-4 grid gap-3 sm:grid-cols-[10rem_1fr]">
                <div>
                  <label htmlFor="hj-players" className={label}>
                    How many playing?
                  </label>
                  <select id="hj-players" name="players" defaultValue="1" className={field}>
                    {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                <label htmlFor="hj-hint" className={label}>
                  Hint <span className="font-normal text-muted-foreground">(optional, keep the gift a secret)</span>
                </label>
                <input id="hj-hint" name="hint" maxLength={120} placeholder="Heavy. Possibly cursed." className={field} />
                </div>
              </div>
            )}
          </div>

          <div className={step}>
            <label htmlFor="hj-game" className={label}>
              Game you&rsquo;ll bring <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <input id="hj-game" name="game" maxLength={120} placeholder="Codenames, cornhole, Spikeball…" className={field} />
          </div>

          <div className="hidden" aria-hidden="true">
            <label>
              Company website
              <input name="company_website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              {pending ? "Saving…" : counted ? "Add it" : "Count us in"}
            </button>
            {state.status !== "idle" && !pending && (
              <p role="status" className={`text-sm font-medium ${state.status === "error" ? "text-primary" : "text-accent"}`}>
                {state.message}
              </p>
            )}
          </div>
        </form>
      </section>

      <div className="mt-14 space-y-10">
        {lists.map((list) => (
          <section key={list.title} className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="relative aspect-[16/9] sm:aspect-[5/2]">
              <Image src={list.image} alt={list.alt} fill sizes="(min-width: 768px) 720px, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[hsl(var(--card))] via-[hsl(var(--card))]/45 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 px-5 pb-4">
                <div className="min-w-0">
                  <h2 className="text-2xl font-semibold sm:text-3xl">{list.title}</h2>
                  <p className="mt-1 text-sm text-foreground/80">{list.tagline}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-4xl font-semibold leading-none text-primary">{list.total}</p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-accent">{list.unit}</p>
                </div>
              </div>
            </div>

            {list.chips && (
              <ul className="flex flex-wrap gap-2 px-5 pt-4 text-sm">
                {list.chips.map((chip) => (
                  <li
                    key={chip.label}
                    className={`rounded-full border px-3 py-1 ${
                      chip.count ? "border-accent/50 text-foreground" : "border-border text-muted-foreground"
                    }`}
                  >
                    {chip.label} <span className="font-semibold">{chip.count}</span>
                  </li>
                ))}
              </ul>
            )}

            <ul className="divide-y divide-border px-5 py-2">
              {list.rows.length === 0 && <li className="py-4 text-sm text-muted-foreground">{list.empty}</li>}
              {list.rows.map((row) => (
                <li key={row.id} className="grid grid-cols-[1fr_auto] items-center gap-3 py-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-baseline gap-x-2 font-medium text-foreground">
                      <span className="break-words">{row.main}</span>
                      {row.tag && <span className="text-xs uppercase tracking-wider text-accent">{row.tag}</span>}
                    </p>
                    <p className="break-words text-sm text-muted-foreground">{row.sub}</p>
                  </div>
                  {mine[row.id] && (
                    <button
                      type="button"
                      onClick={() => remove(row.id)}
                      disabled={removing}
                      className="rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
                    >
                      Remove
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
