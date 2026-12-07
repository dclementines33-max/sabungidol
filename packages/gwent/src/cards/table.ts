// Part B: the frozen card table (data/cardTable.json, one line per card, "name|group" lowercased) decides a card's
// faction, rows and skill; strength stays from the rating, plus an optional override of at most ±2. An idol not in
// the table keeps her league-letter faction as a plain card (spec 2026-12-07-career-gwent-part-b).
import type { Ability, CardFaction, Row } from "../types";
import table from "../data/cardTable.json";
import { factionOfLeague } from "./pool";

type RowCode = "v" | "d" | "r" | "vd" | "vr" | "dr";
export type Entry = [faction: CardFaction, rows: RowCode, skill: Ability | "", strengthDelta?: number];
export const entries = table as unknown as Record<string, Entry>;

const ROW: Record<string, Row> = { v: "vocal", d: "dance", r: "rap" };
export const rowsOfCode = (code: RowCode): Row[] => [...code].map((c) => ROW[c]);

export const entryOf = (name: string, group: string | null): Entry | null => entries[`${name}|${group ?? ""}`.toLowerCase()] ?? null;

export const factionOf = (i: { name: string; group: string | null; league: string | null }): CardFaction =>
  entryOf(i.name, i.group)?.[0] ?? factionOfLeague(i.league);
