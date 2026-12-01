import { tierOf } from "@sabung/shared";

// Spec §6.2: S+ 11–15 · S 10 · A 8–9 · B 6–7 · C 4–5 · D 2–3 · F 1; the upper half of a tier gets the higher number.
export function strengthOf(rating: number, hero: boolean): number {
  const r = Math.floor(rating);
  const byTier = { "S+": Math.min(15, r - 85), S: 10, A: r >= 87 ? 9 : 8, B: r >= 79 ? 7 : 6, C: r >= 70 ? 5 : 4, D: r >= 60 ? 3 : 2, F: 1 };
  const s = byTier[tierOf(rating)];
  return hero ? Math.max(10, s) : s;
}
