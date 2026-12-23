"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { getSql } from "@/lib/db";
import { EVENT, FOOD_CATEGORIES } from "./party";

export type SignupState = {
  status: "idle" | "success" | "error";
  message: string;
  /** Returned once, so the browser that signed up can remove its entries later. */
  added?: { ids: number[]; token: string };
};

const MAX_PER_EVENT = 600;

/**
 * One form, one name: the head count plus whichever of dish, gift and game
 * the guest filled in. Each becomes its own row so the lists stay simple.
 */
export async function signUp(_prev: SignupState, formData: FormData): Promise<SignupState> {
  // Honeypot: real people never see or fill this field.
  if (String(formData.get("company_website") ?? "").trim()) {
    return { status: "success", message: "You're on the list." };
  }

  const text = (field: string, max: number) => String(formData.get(field) ?? "").trim().slice(0, max);
  const count = (field: string, min: number, max: number) => {
    const n = Number(formData.get(field));
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
  };

  const name = text("name", 60);
  if (!name) return { status: "error", message: "Add your name (F3 name is fine)." };

  type Row = { kind: string; category: string; item: string; adults: number; kids: number; players?: number };
  const rows: Row[] = [];

  // Someone coming back to add a dish or a game has already been counted.
  if (formData.get("counted") !== "1") {
    const adults = count("adults", 1, 10);
    const kids = count("kids", 0, 12);
    if (adults === null || kids === null) {
      return { status: "error", message: "Enter the total adults and total kids coming." };
    }
    rows.push({ kind: "rsvp", category: "", item: "", adults, kids });
  }

  const dish = text("dish", 120);
  if (dish) {
    const category = String(formData.get("category") ?? "");
    if (!FOOD_CATEGORIES.includes(category)) {
      return { status: "error", message: "Pick what kind of dish you're bringing." };
    }
    rows.push({ kind: "food", category, item: dish, adults: 0, kids: 0 });
  }
  if (formData.get("gift") === "on") {
    const players = count("players", 1, 15);
    if (players === null) return { status: "error", message: "Pick how many of you are playing the white elephant." };
    rows.push({ kind: "gift", category: "", item: text("hint", 120), adults: 0, kids: 0, players });
  }
  const game = text("game", 120);
  if (game) rows.push({ kind: "game", category: "", item: game, adults: 0, kids: 0 });

  if (!rows.length) return { status: "error", message: "Add a dish, a gift or a game first." };

  try {
    const sql = getSql();
    const [{ n }] = (await sql`SELECT count(*)::int AS n FROM party_signups WHERE event = ${EVENT}`) as { n: number }[];
    if (n >= MAX_PER_EVENT) return { status: "error", message: "The list is full. Tell the Qs in Slack." };

    const token = randomBytes(16).toString("hex");
    const ids: number[] = [];
    for (const row of rows) {
      const inserted = (await sql`
        INSERT INTO party_signups (event, kind, name, category, item, adults, kids, players, token)
        VALUES (${EVENT}, ${row.kind}, ${name}, ${row.category}, ${row.item}, ${row.adults}, ${row.kids}, ${row.players ?? 0}, ${token})
        RETURNING id`) as { id: number }[];
      ids.push(inserted[0].id);
    }
    revalidatePath("/holly-jolly");
    return { status: "success", message: "You're on the list. See you Sunday!", added: { ids, token } };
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
