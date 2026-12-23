"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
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

  const lists: { title: string; total: string; empty: string; rows: { id: number; main: string; sub: string; tag?: string }[] }[] = [
    {
      title: "Who's coming",
      total: `${plural(adults, "adult", "adults")}, ${plural(kids, "kid", "kids")}`,
      empty: "Nobody yet. Be the first.",
      rows: rsvps.map((s) => ({
        id: s.id,
        main: s.name,
        sub: plural(s.adults, "adult", "adults") + (s.kids ? `, ${plural(s.kids, "kid", "kids")}` : ""),
      })),
    },
    {
      title: "Potluck",
      total: plural(food.length, "dish", "dishes"),
      empty: "No dishes yet.",
      rows: food.map((s) => ({ id: s.id, main: s.item, sub: s.name, tag: s.category })),
    },
    {
      title: "White elephant",
      total: `${gifts.length} in`,
      empty: "Nobody's in yet.",
      rows: gifts.map((s) => ({ id: s.id, main: s.name, sub: s.item || "Gift is a secret" })),
    },
    {
      title: "Games",
      total: plural(games.length, "game", "games"),
      empty: "No games yet.",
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
                    Adults (with you)
                  </label>
                  <input id="hj-adults" name="adults" type="number" inputMode="numeric" min={1} max={10} defaultValue={1} required className={field} />
                </div>
                <div>
                  <label htmlFor="hj-kids" className={label}>
                    Kids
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
                <span className="block text-sm text-muted-foreground">One wrapped item to re-gift per person playing.</span>
              </span>
            </label>
            {gift && (
              <div className="mt-3">
                <label htmlFor="hj-hint" className={label}>
                  Hint <span className="font-normal text-muted-foreground">(optional, keep the gift a secret)</span>
                </label>
                <input id="hj-hint" name="hint" maxLength={120} placeholder="Heavy. Possibly cursed." className={field} />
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

      <div className="mt-12 grid gap-8 sm:grid-cols-2">
        {lists.map((list) => (
          <section key={list.title}>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-xl font-semibold">{list.title}</h2>
              <p className="shrink-0 text-sm text-accent">{list.total}</p>
            </div>
            {list.title === "Potluck" && (
              <p className="mt-2 text-sm text-muted-foreground">
                {FOOD_CATEGORIES.map((c) => `${c} ${food.filter((s) => s.category === c).length}`).join(" · ")}
              </p>
            )}
            <ul className="mt-3 divide-y divide-border rounded-lg border border-border bg-card">
              {list.rows.length === 0 && <li className="px-4 py-4 text-sm text-muted-foreground">{list.empty}</li>}
              {list.rows.map((row) => (
                <li key={row.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="break-words font-medium text-foreground">
                      {row.main}
                      {row.tag && <span className="ml-2 align-middle text-xs uppercase tracking-wider text-accent">{row.tag}</span>}
                    </p>
                    <p className="break-words text-sm text-muted-foreground">{row.sub}</p>
                  </div>
                  {mine[row.id] && (
                    <button
                      type="button"
                      onClick={() => remove(row.id)}
                      disabled={removing}
                      className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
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
