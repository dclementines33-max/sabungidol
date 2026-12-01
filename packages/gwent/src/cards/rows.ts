import type { Row } from "../types";

// Role word → row. Band roles count as Rap (Claude's call). Anything else (Center, Visual, Leader…) is no row.
const WORDS: Record<string, Row> = {
  Vocalist: "vocal", "Lead Vocalist": "vocal", "Sub-Vocalist": "vocal", "Main Vocalist": "vocal",
  Dancer: "dance", "Lead Dancer": "dance", "Main Dancer": "dance", "Dance Captain": "dance", Performer: "dance",
  Rapper: "rap", "Lead Rapper": "rap", "Sub-Rapper": "rap", "Main Rapper": "rap",
  Guitarist: "rap", Drummer: "rap", Bassist: "rap", Keyboardist: "rap",
};

// The "Main …" word wins, else the first row word; no row word = All-rounder (Vocal or Dance).
export function rowsOf(role: string | null): Row[] {
  const words = (role ?? "").split(", ").filter((w) => w in WORDS);
  const pick = words.find((w) => w.startsWith("Main ")) ?? words[0];
  return pick ? [WORDS[pick]] : ["vocal", "dance"];
}
