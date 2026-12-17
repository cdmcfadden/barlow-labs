"use client";

import { useActionState } from "react";
import { joinCommunityWaitlist, type CommunityWaitlistState } from "./actions";
import { SESSION_PREFS } from "@/lib/waitlist";

const initialState: CommunityWaitlistState = { status: "idle", message: "" };

const field =
  "w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent";

export function CommunityWaitlistForm() {
  const [state, formAction, pending] = useActionState(joinCommunityWaitlist, initialState);

  if (state.status === "success") {
    return (
      <div className="rounded-lg border border-accent/40 bg-accent/5 p-6" role="status">
        <p className="text-base font-medium text-foreground">{state.message}</p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="waitlist-name" className="mb-1.5 block text-sm font-medium text-foreground">
            Name
          </label>
          <input
            id="waitlist-name"
            name="name"
            type="text"
            required
            maxLength={200}
            autoComplete="name"
            placeholder="Your name"
            className={field}
          />
        </div>
        <div>
          <label htmlFor="waitlist-email" className="mb-1.5 block text-sm font-medium text-foreground">
            Email address
          </label>
          <input
            id="waitlist-email"
            name="email"
            type="email"
            required
            maxLength={320}
            autoComplete="email"
            placeholder="you@example.com"
            className={field}
          />
        </div>
      </div>

      <fieldset>
        <legend className="mb-1.5 block text-sm font-medium text-foreground">
          How would you like to join your first session?
        </legend>
        <div className="flex flex-wrap gap-2">
          {SESSION_PREFS.map((p, i) => (
            <label
              key={p.value}
              className="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm text-foreground transition-colors hover:bg-muted has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-accent"
            >
              <input
                type="radio"
                name="session_pref"
                value={p.value}
                required
                defaultChecked={i === SESSION_PREFS.length - 1}
                className="sr-only"
              />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="waitlist-note" className="mb-1.5 block text-sm font-medium text-foreground">
          What are you building? <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <textarea
          id="waitlist-note"
          name="note"
          rows={3}
          maxLength={2000}
          placeholder="A sentence or two about you and what you're working on"
          className={field}
        />
      </div>

      {/* Honeypot: hidden from people, tempting to bots. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Joining…" : "Join the waitlist"}
      </button>
      {state.status === "error" && state.message && (
        <p className="text-sm text-red-600" role="alert">
          {state.message}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        We&rsquo;ll only use your email to arrange a session and follow up on your request.
      </p>
    </form>
  );
}
