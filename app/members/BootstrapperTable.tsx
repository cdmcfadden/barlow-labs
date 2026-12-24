"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Bootstrapper } from "@/lib/db";

const isUrl = (value: string) => /^https?:\/\//i.test(value);

/** Accepts a profile link, "in/handle" or a bare handle. */
function linkedinUrl(value: string): string {
  const v = value.trim();
  if (isUrl(v)) return v;
  if (/linkedin\.com/i.test(v)) return `https://${v.replace(/^\/+/, "")}`;
  return `https://www.linkedin.com/in/${encodeURIComponent(v.replace(/^@/, "").replace(/^\/?in\//i, "").replace(/\/+$/, ""))}`;
}

/** Accepts a profile link, "@handle" or a bare handle. */
function xUrl(value: string): string {
  const v = value.trim();
  if (isUrl(v)) return v;
  if (/^(www\.)?(x|twitter)\.com\//i.test(v)) return `https://${v}`;
  return `https://x.com/${encodeURIComponent(v.replace(/^@/, ""))}`;
}

function hrefFor(link: true | ((value: string) => string), value: string): string {
  if (typeof link === "function") return link(value);
  return value.startsWith("http") ? value : `https://${value}`;
}

const COLUMNS: {
  key: keyof Omit<Bootstrapper, "id">;
  label: string;
  width?: string;
  options?: string[];
  readonly?: boolean;
  /** Shows an open-link icon. A function turns a bare handle into a profile URL. */
  link?: boolean | ((value: string) => string);
  placeholder?: string;
}[] = [
  { key: "karma", label: "Karma", width: "w-20", readonly: true },
  { key: "bootstrapper", label: "Name", width: "w-44" },
  { key: "product", label: "Product", width: "w-40" },
  { key: "website", label: "Website", width: "w-44", link: true },
  { key: "linkedin", label: "LinkedIn", width: "w-36", link: linkedinUrl, placeholder: "handle or link" },
  { key: "x_handle", label: "X", width: "w-32", link: xUrl, placeholder: "@handle" },
  {
    key: "stage",
    label: "Stage",
    width: "w-40",
    options: [
      "Ideation",
      "POC",
      "Development",
      "MVP",
      "Early Distribution",
      "Active Sales",
      "Launched",
      "On Hold",
      "TBD",
    ],
  },
  {
    key: "ask",
    label: "Ask",
    width: "w-32",
    options: ["Testing", "Advice / Input", "Co-founder", "TBD", "N/A"],
  },
  {
    key: "category",
    label: "Bootstrap",
    width: "w-36",
    options: ["Founder", "Founder-Curious", "Side Projects"],
  },
  { key: "hrs_wk", label: "Hrs / Wk", width: "w-24", options: ["<10", "10-40", ">40"] },
  { key: "notes", label: "Notes" },
];

export default function BootstrapperTable() {
  const [rows, setRows] = useState<Bootstrapper[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(0);
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/bootstrappers");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRows(data.rows);
      setError(null);
    } catch {
      // Only surface load errors when we have nothing to show; a failed
      // background poll shouldn't wipe out a table that's already rendered.
      setRows((r) => {
        if (!r) setError("Couldn't load the table. Refresh to try again.");
        return r;
      });
    }
  }, []);

  useEffect(() => {
    load();
    // Light polling so everyone sees each other's edits without a manual refresh.
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [load]);

  const flashSaved = () => {
    setJustSaved(true);
    if (savedTimer.current) clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setJustSaved(false), 1500);
  };

  const saveCell = async (id: number, field: string, value: string) => {
    setSaving((n) => n + 1);
    try {
      const res = await fetch(`/api/bootstrappers/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field, value }),
      });
      if (!res.ok) throw new Error();
      flashSaved();
    } catch {
      setError("A change failed to save. Refresh to see the current data.");
    } finally {
      setSaving((n) => n - 1);
    }
  };

  const addRow = async () => {
    const res = await fetch("/api/bootstrappers", { method: "POST" });
    if (res.ok) {
      const { row } = await res.json();
      setRows((r) => (r ? [...r, row] : [row]));
    }
  };

  const deleteRow = async (id: number) => {
    if (!confirm("Delete this row for everyone?")) return;
    const res = await fetch(`/api/bootstrappers/${id}`, { method: "DELETE" });
    if (res.ok) setRows((r) => (r ? r.filter((row) => row.id !== id) : r));
  };

  if (error) return <p className="mt-8 text-sm text-red-500">{error}</p>;
  if (!rows) return <p className="mt-8 text-sm text-muted-foreground">Loading table…</p>;

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight">Bootstrapper Details</h2>
        <span className="text-xs text-muted-foreground">
          {saving > 0 ? "Saving…" : justSaved ? "Saved" : "Click any cell to edit"}
        </span>
      </div>
      <div className="mt-4 overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[1180px] text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50 text-left">
              {COLUMNS.map((c) => (
                <th key={c.key} className={`px-3 py-2 font-medium ${c.width ?? ""}`}>
                  {c.label}
                </th>
              ))}
              <th className="w-10 px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                {COLUMNS.map((c) => (
                  <td key={c.key} className="px-1 py-0.5">
                    {c.readonly ? (
                      <span className="block px-2 py-1.5 font-medium tabular-nums">
                        {row[c.key]}
                      </span>
                    ) : c.options ? (() => {
                      const cell = String(row[c.key]);
                      return (
                      <select
                        className="w-full appearance-none rounded bg-transparent px-2 py-1.5 outline-none focus:bg-background focus:ring-1 focus:ring-foreground/30 [&>option]:bg-background [&>option]:text-foreground"
                        value={cell}
                        onChange={(e) => {
                          const value = e.target.value;
                          setRows((r) =>
                            r ? r.map((x) => (x.id === row.id ? { ...x, [c.key]: value } : x)) : r
                          );
                          saveCell(row.id, c.key, value);
                        }}
                      >
                        {cell === "" && <option value="" />}
                        {!c.options!.includes(cell) && cell !== "" && (
                          <option value={cell}>{cell}</option>
                        )}
                        {c.options!.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </select>
                      );
                    })() : (
                      <span className="flex items-center gap-1">
                        <input
                          className={`w-full rounded bg-transparent px-2 py-1.5 outline-none focus:bg-background focus:ring-1 focus:ring-foreground/30 placeholder:text-muted-foreground/40 ${
                            c.link && row[c.key] ? "text-accent underline underline-offset-2" : ""
                          }`}
                          defaultValue={String(row[c.key])}
                          placeholder={c.placeholder}
                          onBlur={(e) => {
                            const value = e.target.value;
                            if (value !== String(row[c.key])) {
                              setRows((r) =>
                                r ? r.map((x) => (x.id === row.id ? { ...x, [c.key]: value } : x)) : r
                              );
                              saveCell(row.id, c.key, value);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                          }}
                        />
                        {c.link && row[c.key] && (
                          <a
                            href={hrefFor(c.link, String(row[c.key]))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 pr-1 text-muted-foreground hover:text-accent transition-colors"
                            title={`Open ${row[c.key]}`}
                            aria-label={`Open ${row[c.key]}`}
                          >
                            <svg
                              viewBox="0 0 14 14"
                              className="h-3.5 w-3.5"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M5.5 3H3.2A1.2 1.2 0 0 0 2 4.2v6.6A1.2 1.2 0 0 0 3.2 12h6.6A1.2 1.2 0 0 0 11 10.8V8.5" />
                              <path d="M8.5 2H12v3.5M12 2 6.5 7.5" />
                            </svg>
                          </a>
                        )}
                      </span>
                    )}
                  </td>
                ))}
                <td className="px-2 py-0.5 text-center">
                  <button
                    onClick={() => deleteRow(row.id)}
                    className="text-muted-foreground/50 hover:text-red-500 transition-colors"
                    aria-label="Delete row"
                    title="Delete row"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={addRow}
        className="mt-3 rounded border border-border px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
      >
        + Add row
      </button>
    </div>
  );
}
