import { type Tier, tierOf } from "@sabung/shared";
import type { AiLevel } from "../types";

// AI tier from the opponent idol's rating tier (part C): F and D → Jelata … S+ → Dewi Pertiwi.
const BY_TIER: Record<Tier, AiLevel> = { F: "jelata", D: "jelata", C: "standard", B: "fineShyt", A: "biniable", S: "majestic", "S+": "dewi" };
export const levelForRating = (rating: number): AiLevel => BY_TIER[tierOf(rating)];
