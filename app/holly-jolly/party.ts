export const EVENT = "holly-jolly-2026";

export const KINDS = ["rsvp", "food", "gift", "game"] as const;
export type Kind = (typeof KINDS)[number];

export const FOOD_CATEGORIES = ["Main", "Side", "Appetizer", "Dessert", "Drinks"];

export type Signup = {
  id: number;
  kind: Kind;
  name: string;
  category: string;
  item: string;
  adults: number;
  kids: number;
  players: number;
};

export const ADDRESS = "3600 136th Pl SE, Bellevue, WA 98006";
export const MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("3600 136th Pl SE, Bellevue, WA 98006");
