"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addSignup, removeSignup, type SignupState } from "./actions";
import { FOOD_CATEGORIES, type Kind, type Signup } from "./party";

const initialState: SignupState = { status: "idle", message: "" };
const STORE = "holly-jolly-mine";

const field =
  "w-full rounded-lg border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

const copy: Record<Kind, { item: string; placeholder: string; button: string; empty: string }> = {
  rsvp: { item: "", placeholder: "", button: "Count us in", empty: "Nobody yet. Be the first." },
  food: { item: "What you're bringing", placeholder: "Smoked brisket, mac and cheese…", button: "Add my dish", empty: "No dishes yet. Be the first." },
  gift: { item: "Hint (optional)", placeholder: "Heavy. Possibly cursed.", button: "I'm in", empty: "Nobody's in yet. Be the first." },
  game: { item: "Game", placeholder: "Codenames, cornhole, Spikeball…", button: "Add my game", empty: "No games yet. Be the first." },
};

type Mine = Record<string, string>;

function readMine(): Mine {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Mine;
  } catch {
    return {};
  }
}

export function SignupSheet({
  kind,
  title,
  intro,
  entries,
  tally,
}: {
  kind: Kind;
  title: string;
  intro: string;
  entries: Signup[];
  tally?: { label: string; count: number }[];
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(addSignup.bind(null, kind), initialState);
  const [mine, setMine] = useState<Mine>({});
  const [removing, startRemoving] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const text = copy[kind];

  useEffect(() => setMine(readMine()), []);

  useEffect(() => {
    if (state.status !== "success") return;
    if (state.added) {
      const next = { ...readMine(), [state.added.id]: state.added.token };
      try {
        localStorage.setItem(STORE, JSON.stringify(next));
      } catch {}
      setMine(next);
    }
    // Keep the name so adding a second thing is quick.
    const form = formRef.current;
    if (form) {
      const name = (form.elements.namedItem("name") as HTMLInputElement).value;
      form.reset();
      (form.elements.namedItem("name") as HTMLInputElement).value = name;
    }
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

  return (
    <section className="mt-12 border-t border-border pt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-2xl font-semibold">{title}</h2>
        <p className="shrink-0 text-sm text-muted-foreground">
          {entries.length} {kind === "rsvp" ? (entries.length === 1 ? "family" : "families") : kind === "gift" ? "in" : "signed up"}
        </p>
      </div>
      <p className="mt-2 text-muted-foreground">{intro}</p>

      {tally && (
        <ul className="mt-4 flex flex-wrap gap-2 text-sm">
          {tally.map((t) => (
            <li
              key={t.label}
              className={`rounded-full border px-3 py-1 ${
                t.count ? "border-emerald-400/40 text-foreground" : "border-border text-muted-foreground"
              }`}
            >
              {t.label} <span className="font-semibold">{t.count}</span>
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-5 divide-y divide-border rounded-lg border border-border bg-card">
        {entries.length === 0 && <li className="px-4 py-4 text-sm text-muted-foreground">{text.empty}</li>}
        {entries.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="break-words font-medium text-foreground">
                {kind === "gift" || kind === "rsvp" ? e.name : e.item}
                {e.category && (
                  <span className="ml-2 align-middle text-xs uppercase tracking-wider text-emerald-400">{e.category}</span>
                )}
              </p>
              <p className="break-words text-sm text-muted-foreground">
                {kind === "rsvp"
                  ? `${e.adults} ${e.adults === 1 ? "adult" : "adults"}${e.kids ? `, ${e.kids} ${e.kids === 1 ? "kid" : "kids"}` : ""}`
                  : kind === "gift"
                    ? e.item || "Gift is a secret"
                    : e.name}
              </p>
            </div>
            {mine[e.id] && (
              <button
                type="button"
                onClick={() => remove(e.id)}
                disabled={removing}
                className="shrink-0 rounded-md border border-border px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground disabled:opacity-50"
              >
                Remove
              </button>
            )}
          </li>
        ))}
      </ul>

      <form ref={formRef} action={formAction} className="mt-4 space-y-3 rounded-lg border border-border p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${kind}-name`} className="mb-1.5 block text-sm font-medium text-foreground">
              Your name
            </label>
            <input id={`${kind}-name`} name="name" required maxLength={60} autoComplete="nickname" placeholder="F3 name or real name" className={field} />
          </div>
          {kind === "rsvp" ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rsvp-adults" className="mb-1.5 block text-sm font-medium text-foreground">
                  Adults (with you)
                </label>
                <input id="rsvp-adults" name="adults" type="number" inputMode="numeric" min={1} max={10} defaultValue={1} required className={field} />
              </div>
              <div>
                <label htmlFor="rsvp-kids" className="mb-1.5 block text-sm font-medium text-foreground">
                  Kids
                </label>
                <input id="rsvp-kids" name="kids" type="number" inputMode="numeric" min={0} max={12} defaultValue={0} required className={field} />
              </div>
            </div>
          ) : (
          <div>
            <label htmlFor={`${kind}-item`} className="mb-1.5 block text-sm font-medium text-foreground">
              {text.item}
            </label>
            <input id={`${kind}-item`} name="item" required={kind !== "gift"} maxLength={120} placeholder={text.placeholder} className={field} />
          </div>
          )}
        </div>

        {kind === "food" && (
          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-foreground">Kind of dish</legend>
            <div className="flex flex-wrap gap-2">
              {FOOD_CATEGORIES.map((c) => (
                <label
                  key={c}
                  className="cursor-pointer rounded-lg border border-border px-3.5 py-2 text-sm text-foreground transition-colors hover:bg-muted has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-accent"
                >
                  <input type="radio" name="category" value={c} required className="sr-only" />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
        )}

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
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Adding…" : text.button}
          </button>
          {state.status !== "idle" && !pending && (
            <p role="status" className={`text-sm ${state.status === "error" ? "text-red-400" : "text-emerald-400"}`}>
              {state.message}
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
