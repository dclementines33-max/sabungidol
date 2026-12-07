// Sabung Deck names the user picked (spec §6.3–§6.5). Keys are "Name|Group", matched case-insensitively.
import type { Ability, Faction, LeaderAbility, Row, SpecialKind } from "../types";

export const keyOf = (name: string, group: string | null) => `${name}|${group ?? ""}`.toLowerCase();

// The user's custom idols: never cards (spec §6.2).
export const NOT_CARDS = ["Ian Augusta Maximilan", "Danica Bellasovski", "Serafina Stratovski", "Carmen Clementine", "Tamara Lynn"];

export const HEROES = [
  "Liz|IVE", "Jang Wonyoung|IVE", "Ahn Yujin|IVE", // The Idols
  "Kim Chaewon|LE SSERAFIM", "Iroha|ILLIT", "Pham Hanni|NewJeans", "Haerin|NewJeans", "Danielle|NewJeans", // HYBE
  "Carmen|Hearts2Hearts", "Ian|Hearts2Hearts", "Winter|aespa", "Karina|aespa", "Juun|Hearts2Hearts", // SM
  "Kim Jiwoo|NMIXX", "Kyujin|NMIXX", "Yeji|ITZY", "Ryujin|ITZY", "Haewon|NMIXX", // JYP
  "Ella Gross|MEOVV", "Gawon|MEOVV", "Sasha|ifeye", "Kim Yuna|KEYVEATZ", // YG
  "Umji|VIVIZ", "Chanelle Moon|FIFTY FIFTY", // neutral
];

// Heroes with an ability (§6.4): fixed strength 10 (Umji 0, the hero spy).
export const HERO_ABILITIES: Record<string, { abilities: Ability[]; strength: number; rows?: Row[] }> = {
  "Kim Chaewon|LE SSERAFIM": { abilities: ["leaderAura"], strength: 10 },
  "Carmen|Hearts2Hearts": { abilities: ["comeback"], strength: 10 },
  "Yeji|ITZY": { abilities: ["leaderAura"], strength: 10 },
  "Ella Gross|MEOVV": { abilities: ["leaderAura"], strength: 10, rows: ["vocal", "dance"] },
  "Ahn Yujin|IVE": { abilities: ["comeback"], strength: 10 }, // part B: IVE has no Full Unit mates to pull
  "Umji|VIVIZ": { abilities: ["collab"], strength: 0 },
  "Chanelle Moon|FIFTY FIFTY": { abilities: ["comeback"], strength: 10 },
};

// §6.5: leader idol → W3 leader ability.
export const LEADERS: { key: string; faction: Faction; ability: LeaderAbility }[] = [
  { key: "Kim Chaewon|LE SSERAFIM", faction: "hybe", ability: "playSmoke" },
  { key: "Danielle|NewJeans", faction: "hybe", ability: "soundCheck" },
  { key: "Pham Hanni|NewJeans", faction: "hybe", ability: "doubleRap" },
  { key: "Lee Chaeyoung|FROMIS 9", faction: "hybe", ability: "scorchRap" },
  { key: "Seulgi|Red Velvet", faction: "sm", ability: "playPowerCut" },
  { key: "Juun|Hearts2Hearts", faction: "sm", ability: "peek3" },
  { key: "Karina|aespa", faction: "sm", ability: "cancelLeader" },
  { key: "Irene|Red Velvet", faction: "sm", ability: "stealDiscard" },
  { key: "Yeji|ITZY", faction: "jyp", ability: "playMicFeedback" },
  { key: "Haewon|NMIXX", faction: "jyp", ability: "extraCard" },
  { key: "Jihyo|TWICE", faction: "jyp", ability: "doubleDance" },
  { key: "Sullyoon|NMIXX", faction: "jyp", ability: "scorchVocal" },
  { key: "Gawon|MEOVV", faction: "yg", ability: "playAnyIncident" },
  { key: "Jennie|BLACKPINK", faction: "yg", ability: "doubleVocal" },
  { key: "Asa|BABYMONSTER", faction: "yg", ability: "discard2draw1" },
  { key: "Ella Gross|MEOVV", faction: "yg", ability: "recallDiscard" },
  { key: "Liz|IVE", faction: "idols", ability: "halfIncidents" },
  { key: "Jang Wonyoung|IVE", faction: "idols", ability: "reshuffleDiscards" },
];

export const FACTION_NAMES: Record<Faction | "neutral", string> = { idols: "The Idols", hybe: "HYBE", sm: "SM", jyp: "JYP", yg: "YG", neutral: "Neutral" };
export const SPECIAL_NAMES: Record<SpecialKind, string> = {
  fanchant: "Fanchant", dispatch: "Dispatch", standIn: "Stand-in",
  micFeedback: "Mic feedback", smokeMachine: "Smoke machine", powerCut: "Power cut", soundCheck: "Sound check",
};
