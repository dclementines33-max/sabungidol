// Every shared Sabung Deck type (plan "Shared types"). Cards are never mutated: effects copy the arrays around them.
import type { Side } from "@sabung/engine";
export type { Side };

export type Row = "vocal" | "dance" | "rap";
export type Faction = "idols" | "hybe" | "sm" | "jyp" | "yg";
export type CardFaction = Faction | "neutral";
export type Ability = "leaderAura" | "fullUnit" | "chemistry" | "collab" | "comeback" | "savage";
export type UnitCard = {
  kind: "unit"; id: string; idolId: string; name: string; group: string | null; faction: CardFaction;
  strength: number; rows: Row[]; hero: boolean; abilities: Ability[]; // rows.length 2 = All-rounder
  standIn?: true; // a Stand-in special while it sits on the board (0, immune, back to a special at round end)
};
export type SpecialKind = "fanchant" | "dispatch" | "standIn" | "micFeedback" | "smokeMachine" | "powerCut" | "soundCheck";
export type SpecialCard = { kind: "special"; id: string; special: SpecialKind };
export type Card = UnitCard | SpecialCard;
export type LeaderAbility =
  | "playSmoke" | "soundCheck" | "doubleRap" | "scorchRap" // hybe (Northern Realms)
  | "playPowerCut" | "peek3" | "cancelLeader" | "stealDiscard" // sm (Nilfgaard)
  | "playMicFeedback" | "extraCard" | "doubleDance" | "scorchVocal" // jyp (Scoia'tael)
  | "playAnyIncident" | "doubleVocal" | "discard2draw1" | "recallDiscard" // yg (Monsters)
  | "halfIncidents" | "reshuffleDiscards"; // idols (Skellige)
export type LeaderCard = { kind: "leader"; id: string; idolId: string; name: string; faction: Faction; ability: LeaderAbility };
export type IdolIn = { id: string; name: string; group: string | null; rating: number; role: string | null; league: string | null };
export type BestOf = 3 | 4 | 5 | 7;
// The 6 AI tiers, easiest → hardest, picked by the opponent idol's rating tier (part C).
export const AI_LEVELS = ["jelata", "standard", "fineShyt", "biniable", "majestic", "dewi"] as const;
export type AiLevel = (typeof AI_LEVELS)[number];
export const AI_NAMES: Record<AiLevel, string> = { jelata: "Jelata", standard: "Standard", fineShyt: "Fine shyt", biniable: "Biniable", majestic: "Majestic asf", dewi: "Dewi Pertiwi" };
export type Action =
  | { type: "chooseStarter"; side: Side; starter: Side }
  | { type: "mulligan"; side: Side; cardIds: string[] } // 0–2 ids
  | { type: "play"; side: Side; cardId: string; row?: Row; targetId?: string }
  | { type: "leader"; side: Side; row?: Row; targetId?: string; cardIds?: string[] }
  | { type: "pass"; side: Side };
export type GameEvent = { kind: string; side?: Side; cardId?: string; detail?: Record<string, unknown> }; // play-by-play + animations
export type SideState = {
  faction: Faction; leader: LeaderCard; leaderUsed: boolean; deck: Card[]; hand: Card[]; discard: Card[];
  board: Record<Row, UnitCard[]>; horns: Record<Row, boolean>; passed: boolean; mulliganDone: boolean;
  field: SpecialCard[]; // Fanchants and incidents this side played, on stage until the round ends
};
export type GameState = {
  seed: string; bestOf: BestOf; allowDraw: boolean; rngCounter: number;
  phase: "chooseStarter" | "mulligan" | "turn" | "over"; turn: Side; round: number;
  incidents: Row[]; // JSON-serialisable: Phase 2 saves the live state
  sides: Record<Side, SideState>; games: Side[]; roundScores: { A: number; B: number }[]; idolsFired: Record<Side, boolean>;
  result: Side | "D" | null; log: GameEvent[];
};
