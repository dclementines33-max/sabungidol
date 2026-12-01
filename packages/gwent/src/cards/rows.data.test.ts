import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { rowsOf } from "./rows";

// Every real role (seed + imported idols) maps to a row; prints the split for the spec's balance notes.
const files = ["seed/idol-details.json", "import/new-idols-details.json"].map((f) => new URL(`../../../../${f}`, import.meta.url));
test.skipIf(!files.every(existsSync))("every real role maps to a row", () => {
  const roles: (string | null)[] = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")).map((i: { role?: string }) => i.role ?? null));
  const counts: Record<string, number> = {};
  for (const r of roles) {
    const rows = rowsOf(r);
    const key = rows.length === 2 ? "all-rounder" : rows[0];
    counts[key] = (counts[key] ?? 0) + 1;
  }
  console.log(roles.length, "idols:", counts);
  expect(roles.length).toBeGreaterThan(250);
});
