import type { AiLevel } from "../types";

// AI level from the opponent idol's rating (spec §6.6).
export const levelForRating = (rating: number): AiLevel => (rating < 75 ? "easy" : rating < 85 ? "normal" : rating < 92 ? "hard" : "expert");
