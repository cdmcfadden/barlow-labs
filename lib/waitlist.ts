export const SESSION_PREFS = [
  { value: "in_person", label: "In person (monthly)" },
  { value: "virtual", label: "Virtual (weekly)" },
  { value: "either", label: "Either works" },
] as const;

export type SessionPref = (typeof SESSION_PREFS)[number]["value"];

export function sessionPrefLabel(value: string): string {
  return SESSION_PREFS.find((p) => p.value === value)?.label ?? value;
}
