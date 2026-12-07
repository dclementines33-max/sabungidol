// What each Sabung Deck card, leader and faction does, in the board's words (spec §6.2–§6.5).
import type { Ability, Faction, LeaderAbility, Row, SpecialKind } from "@sabung/gwent";

export const ROW_NAMES: Record<Row, string> = { vocal: "Vocal", dance: "Dance", rap: "Rap" };

// part D: the one word a card stamp shows
export const ABILITY_SHORT: Record<Ability, string> = { leaderAura: "Aura", fullUnit: "Full unit", chemistry: "Chemistry", collab: "Collab", comeback: "Comeback", savage: "Savage" };

export const ABILITY_TEXT: Record<Ability, string> = {
  leaderAura: "Leader aura: +1 to every other idol in her row",
  fullUnit: "Full unit: her group mates in your deck come on stage too",
  chemistry: "Chemistry: same-group idols in a row multiply each other",
  collab: "Collab feature: goes to the rival's stage, you draw 2",
  comeback: "Comeback: bring an idol back from your discard",
  savage: "Savage: if the rival's row here totals 10+, its strongest idols are knocked out",
};

export const SPECIAL_TEXT: Record<SpecialKind, string> = {
  fanchant: "Fanchant: doubles one of your rows",
  dispatch: "Dispatch: knocks out the strongest idols on the whole stage (heroes are safe)",
  standIn: "Stand-in: swap one of your idols back to your hand",
  micFeedback: "Mic feedback: every Vocal row drops to 1",
  smokeMachine: "Smoke machine: every Dance row drops to 1",
  powerCut: "Power cut: every Rap row drops to 1",
  soundCheck: "Sound check: clears every stage incident",
};

export const LEADER_TEXT: Record<LeaderAbility, string> = {
  playSmoke: "Play a Smoke machine from your deck", soundCheck: "Clear every stage incident",
  doubleRap: "Double your Rap row", scorchRap: "Knock out the rival's strongest Rap idols (row 10+)",
  playPowerCut: "Play a Power cut from your deck", peek3: "Look at 3 of the rival's cards",
  cancelLeader: "The rival's leader is cancelled (always on)", stealDiscard: "Take a card from the rival's discard",
  playMicFeedback: "Play a Mic feedback from your deck", extraCard: "One extra card at the start (always on)",
  doubleDance: "Double your Dance row", scorchVocal: "Knock out the rival's strongest Vocal idols (row 10+)",
  playAnyIncident: "Play any incident from your deck", doubleVocal: "Double your Vocal row",
  discard2draw1: "Discard 2 cards, take 1 of your choice from your deck", recallDiscard: "Take a card back from your discard",
  halfIncidents: "Incidents only halve your idols (always on)", reshuffleDiscards: "Shuffle both discards back into the decks",
};

export const LEADER_PASSIVE: ReadonlySet<LeaderAbility> = new Set<LeaderAbility>(["cancelLeader", "extraCard", "halfIncidents"]);

export const FACTION_TEXT: Record<Faction, string> = {
  idols: "The deciding game: 2 idols come back from the discard",
  hybe: "Draws a card after every game it wins",
  sm: "Wins its tied games",
  jyp: "Chooses who starts the series",
  yg: "One idol stays on stage after a game (twice a series)",
};
