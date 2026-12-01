// The play-by-play line for one game event (spec §7: the board's right panel). null = not shown.
import type { GameEvent } from "@sabung/gwent";

const list = (ids: unknown, names: (id: string) => string) => ((ids as string[] | undefined) ?? []).map(names).join(", ");
const hits = (label: string, ids: unknown, names: (id: string) => string) =>
  ((ids as string[] | undefined)?.length ? `${label}: ${list(ids, names)} knocked out` : `${label}: nobody was hit`);

// "You draw" / "Karina draws"
const verb = (name: string, v: string) => (name === "You" ? v : `${v}s`);

export function eventLine(e: GameEvent, names: (cardId: string) => string, who: (side?: string) => string): string | null {
  const d = e.detail ?? {};
  const card = e.cardId ? names(e.cardId) : "";
  switch (e.kind) {
    case "play": return `${who(e.side)} played ${card}`;
    case "pass": return `${who(e.side)} passed`;
    case "coin": return `Coin toss: ${who(e.side)} ${verb(who(e.side), "start")}`;
    case "collab": return `${card} goes to the rival's stage · ${who(e.side)} ${verb(who(e.side), "draw")} ${(d.gained as unknown[]).length}`;
    case "fullUnit": return (d.pulled as unknown[]).length ? `Full unit: ${list(d.pulled, names)} join ${card}` : null;
    case "comeback": return `Comeback: ${names(d.revived as string)} is back`;
    case "savage": return hits("Savage", d.knockedOut, names);
    case "leaderScorch": return hits("Leader", d.knockedOut, names);
    case "dispatch": return hits("Dispatch", d.knockedOut, names);
    case "incident": return `${card} hits the ${d.row} rows`;
    case "soundCheck": return "Sound check: the stage is clear";
    case "fanchant": return `${who(e.side)}: Fanchant on ${d.row}`;
    case "standIn": return `${who(e.side)} swapped ${names(d.swapped as string)} for a Stand-in`;
    case "leaderUsed": return `${who(e.side)} used the leader`;
    case "peek": return `${who(e.side)} looked at 3 rival cards`;
    case "cancelLeader": return `${who(e.side)}: the rival leader is cancelled`;
    case "tieSM": return `Tied game: SM wins its ties · ${who(e.side)} takes it`;
    case "tieFlip": return `Tied game: the spotlight picks ${who(e.side)}`;
    case "gameWon": {
      const [w, l] = e.side === "A" ? [d.A, d.B] : [d.B, d.A];
      return `${who(e.side)} ${verb(who(e.side), "win")} the game ${w}–${l}`;
    }
    case "hybeDraw": return `HYBE: ${who(e.side)} ${verb(who(e.side), "draw")} a card`;
    case "ygKeep": return `YG: ${card} stays on stage`;
    case "idolsReturn": return `The Idols: ${list(d.revived, names)} return`;
    default: return null; // mulligan, chooseStarter, leader, gameDraw, seriesOver: shown elsewhere
  }
}
