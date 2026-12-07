// Part C: every tier plays with the same skills; a tier's profile says how often it slips (chances per AI move).
// blunder = a random legal move; slip = the 2nd/3rd best play; timing = skips the pass/concede rules this turn;
// forget = skips its skill bonuses this turn; mulligan = keeps a weak hand. cardWorth = how much a card in hand is worth.
import type { AiLevel } from "../types";

export type Profile = { blunder: number; slip: number; timing: number; forget: number; mulligan: number; cardWorth: number };

export const PROFILES: Record<AiLevel, Profile> = {
  jelata: { blunder: 0.3, slip: 0.4, timing: 0.75, forget: 0.95, mulligan: 0.95, cardWorth: 2 },
  standard: { blunder: 0.18, slip: 0.3, timing: 0.6, forget: 0.9, mulligan: 0.92, cardWorth: 3 },
  fineShyt: { blunder: 0.12, slip: 0.22, timing: 0.5, forget: 0.85, mulligan: 0.9, cardWorth: 4 },
  biniable: { blunder: 0.06, slip: 0.12, timing: 0.35, forget: 0.7, mulligan: 0.85, cardWorth: 5 },
  majestic: { blunder: 0.02, slip: 0.05, timing: 0.15, forget: 0.3, mulligan: 0.5, cardWorth: 6 },
  dewi: { blunder: 0, slip: 0, timing: 0, forget: 0, mulligan: 0, cardWorth: 6 },
};
