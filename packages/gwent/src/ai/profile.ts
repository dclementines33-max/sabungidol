// Part C: every tier plays with the same skills; a tier's profile says how often it slips (chances per AI move).
// blunder = a random legal move; slip = the 2nd/3rd best play; timing = skips the pass/concede rules this turn;
// forget = skips its skill bonuses this turn; mulligan = keeps a weak hand. cardWorth = how much a card in hand is worth.
import type { AiLevel } from "../types";

export type Profile = { blunder: number; slip: number; timing: number; forget: number; mulligan: number; cardWorth: number };

export const PROFILES: Record<AiLevel, Profile> = {
  jelata: { blunder: 0.08, slip: 0.12, timing: 0.15, forget: 0.4, mulligan: 0.6, cardWorth: 2 },
  standard: { blunder: 0.04, slip: 0.08, timing: 0.1, forget: 0.25, mulligan: 0.4, cardWorth: 3 },
  fineShyt: { blunder: 0.02, slip: 0.05, timing: 0.06, forget: 0.15, mulligan: 0.25, cardWorth: 4 },
  biniable: { blunder: 0.01, slip: 0.03, timing: 0.03, forget: 0.08, mulligan: 0.1, cardWorth: 5 },
  majestic: { blunder: 0, slip: 0.01, timing: 0.01, forget: 0.03, mulligan: 0.05, cardWorth: 6 },
  dewi: { blunder: 0, slip: 0, timing: 0, forget: 0, mulligan: 0, cardWorth: 6 },
};
