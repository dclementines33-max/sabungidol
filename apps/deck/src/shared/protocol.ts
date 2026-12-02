// Messages between a browser and its room (WebSocket, JSON).
import type { Action, BestOf, Faction, GameState } from "@sabung/gwent";

export type Seat = "A" | "B";
export type Pick = { faction: Faction; leaderId: string; cardIds?: string[] }; // no cardIds = the auto deck

export type ClientMsg =
  | { t: "hello"; token: string; name: string }
  | { t: "bestOf"; bestOf: BestOf }
  | { t: "pick"; pick: Pick }
  | { t: "act"; action: Action }
  | { t: "rematch" };

export type ServerMsg =
  | { t: "room"; seat: Seat; names: Partial<Record<Seat, string>>; bestOf: BestOf; picked: Seat[]; online: Seat[]; yourPick?: Pick; game: GameState | null }
  | { t: "error"; text: string };

// Errors the page turns into their own screens (the server sends exactly these).
export const ROOM_FULL = "Room penuh";
export const ROOM_NOT_FOUND = "Room tidak ditemukan";
