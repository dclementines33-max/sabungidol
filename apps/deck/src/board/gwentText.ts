// The play-by-play line for one game event (the board's right panel), in Bahasa Indonesia. null = not shown.
import type { GameEvent, Row } from "@sabung/gwent";
import { ROW_NAMES } from "./cardText";

const list = (ids: unknown, names: (id: string) => string) => ((ids as string[] | undefined) ?? []).map(names).join(", ");
const hits = (label: string, ids: unknown, names: (id: string) => string) =>
  ((ids as string[] | undefined)?.length ? `${label}: ${list(ids, names)} tersingkir` : `${label}: tidak ada yang kena`);

export function eventLine(e: GameEvent, names: (cardId: string) => string, who: (side?: string) => string): string | null {
  const d = e.detail ?? {};
  const card = e.cardId ? names(e.cardId) : "";
  const row = ROW_NAMES[d.row as Row] ?? d.row;
  switch (e.kind) {
    case "play": return `${who(e.side)} main ${card}`;
    case "pass": return `${who(e.side)} pass`;
    case "coin": return `Lempar koin: ${who(e.side)} mulai`;
    case "collab": return `${card} masuk ke panggung lawan · ${who(e.side)} ambil ${(d.gained as unknown[]).length} kartu`;
    case "fullUnit": return (d.pulled as unknown[]).length ? `Full unit: ${list(d.pulled, names)} ikut ${card}` : null;
    case "comeback": return `Comeback: ${names(d.revived as string)} kembali`;
    case "savage": return hits("Savage", d.knockedOut, names);
    case "leaderScorch": return hits("Leader", d.knockedOut, names);
    case "dispatch": return hits("Dispatch", d.knockedOut, names);
    case "incident": return `${card} mengenai semua row ${row}`;
    case "soundCheck": return "Sound check: panggung bersih";
    case "fanchant": return `${who(e.side)}: Fanchant di ${row}`;
    case "standIn": return `${who(e.side)} menukar ${names(d.swapped as string)} dengan Stand-in`;
    case "leaderUsed": return `${who(e.side)} memakai leader`;
    case "peek": return `${who(e.side)} mengintip 3 kartu lawan`;
    case "cancelLeader": return `${who(e.side)}: leader lawan tidak berlaku`;
    case "tieSM": return `Game seri: SM menang kalau seri · ${who(e.side)} dapat game ini`;
    case "tieFlip": return `Game seri: spotlight memilih ${who(e.side)}`;
    case "gameWon": {
      const [w, l] = e.side === "A" ? [d.A, d.B] : [d.B, d.A];
      return `${who(e.side)} menang game ${w}–${l}`;
    }
    case "hybeDraw": return `HYBE: ${who(e.side)} ambil 1 kartu`;
    case "ygKeep": return `YG: ${card} tetap di panggung`;
    case "idolsReturn": return `The Idols: ${list(d.revived, names)} kembali`;
    default: return null; // mulligan, chooseStarter, leader, gameDraw, seriesOver: shown elsewhere
  }
}
