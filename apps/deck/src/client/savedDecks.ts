// Each player's own deck per faction, on this device (localStorage "deck-<faction>"). Cards that are unknown or of
// another faction are dropped on load; no saved deck = null (the room deals the auto deck).
import type { Faction } from "@sabung/gwent";
import { cardOf } from "./deckRules";

const key = (f: Faction) => `deck-${f}`;

export function loadDeck(f: Faction): string[] | null {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key(f)) ?? "null");
    if (!Array.isArray(ids)) return null;
    return ids.filter((id): id is string => { const c = typeof id === "string" ? cardOf(id) : undefined; return !!c && (c.kind === "special" || c.faction === f || c.faction === "neutral"); });
  } catch { return null; }
}
export function saveDeck(f: Faction, ids: string[]) { try { localStorage.setItem(key(f), JSON.stringify(ids)); } catch { /* private mode: not kept after this visit */ } }
export function clearDeck(f: Faction) { try { localStorage.removeItem(key(f)); } catch { /* nothing saved */ } }
