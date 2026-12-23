"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { EVENT, FOOD_CATEGORIES, KINDS, type Kind } from "./party";

export type SignupState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Returned once, so the browser that signed up can remove the entry later. */
  added?: { id: number; token: string };
};

const MAX_PER_EVENT = 400;

export async function addSignup(kind: Kind, _prev: SignupState, formData: FormData): Promise<SignupState> {
  // Honeypot: real people never see or fill this field.
  if (String(formData.get("company_website") ?? "").trim()) {
    return { status: "success", message: "You're on the list." };
  }
  if (!KINDS.includes(kind)) return { status: "error", message: "Unknown list." };

  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const item = String(formData.get("item") ?? "").trim().slice(0, 120);
  const rawCategory = String(formData.get("category") ?? "");
  const category = kind === "food" && FOOD_CATEGORIES.includes(rawCategory) ? rawCategory : "";

  if (!name) return { status: "error", message: "Add your name (F3 name is fine)." };
  if (kind === "food" && !category) return { status: "error", message: "Pick what kind of dish it is." };
  const count = (field: string, min: number, max: number) => {
    const n = Number(formData.get(field));
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };
  const adults = kind === "rsvp" ? count("adults", 1, 10) : 0;
  const kids = kind === "rsvp" ? count("kids", 0, 12) : 0;
  if (adults === null || kids === null) {
    return { status: "error", message: "Enter how many adults (counting you) and kids are coming." };
  }
  if ((kind === "food" || kind === "game") && !item) {
    return { status: "error", message: kind === "food" ? "Say what you're bringing." : "Say which game you're bringing." };
  }

  try {
    const sql = getSql();
    const [{ n }] = (await sql`SELECT count(*)::int AS n FROM party_signups WHERE event = ${EVENT}`) as { n: number }[];
    if (n >= MAX_PER_EVENT) return { status: "error", message: "The list is full. Tell the Qs in Slack." };

    const token = randomBytes(16).toString("hex");
    const rows = (await sql`
      INSERT INTO party_signups (event, kind, name, category, item, adults, kids, token)
      VALUES (${EVENT}, ${kind}, ${name}, ${category}, ${kind === "rsvp" ? "" : item}, ${adults}, ${kids}, ${token})
      RETURNING id`) as { id: number }[];
    revalidatePath("/holly-jolly");
    return { status: "success", message: "You're on the list.", added: { id: rows[0].id, token } };
  } catch (err) {
    console.error("party signup failed", err);
    return { status: "error", message: "That didn't save. Try again in a moment." };
  }
}

export async function removeSignup(id: number, token: string): Promise<{ ok: boolean }> {
  if (!Number.isInteger(id) || typeof token !== "string" || token.length !== 32) return { ok: false };
  try {
    const rows = (await getSql()`
      DELETE FROM party_signups WHERE id = ${id} AND token = ${token} AND event = ${EVENT} RETURNING id`) as {
      id: number;
    }[];
    revalidatePath("/holly-jolly");
    return { ok: rows.length > 0 };
  } catch (err) {
    console.error("party signup removal failed", err);
    return { ok: false };
  }
}
