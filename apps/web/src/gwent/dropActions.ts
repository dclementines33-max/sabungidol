// What dropping a hand card on the stage plays (spec goal 5). Drop targets: "<side>:<row>" a lane, "card:<id>" an idol
// on the stage (counts as her lane, or the Stand-in's target), "stage" the pit. Units and Fanchant need a lane of the right
// side (a Collab idol goes to the rival's), a Stand-in an idol, incidents / Dispatch / Sound check anywhere. More than one
// result = the player still picks (Comeback's target); none = the card goes back to the hand.
import type { Action, GameState, Row, Side } from "@sabung/gwent";

const ROWS: Row[] = ["vocal", "dance", "rap"];

function laneOf(s: GameState, id: string): [Side, Row] | null {
  for (const side of ["A", "B"] as Side[]) for (const row of ROWS) if (s.sides[side].board[row].some((c) => c.id === id)) return [side, row];
  return null;
}

export function dropActions(s: GameState, legal: Action[], cardId: string, target: string, you: Side): Action[] {
  const plays = legal.filter((a): a is Extract<Action, { type: "play" }> => a.type === "play" && a.cardId === cardId);
  const card = s.sides[you].hand.find((c) => c.id === cardId);
  if (!card || !plays.length) return [];
  const onCard = target.startsWith("card:") ? target.slice(5) : null;
  if (card.kind === "special" && card.special === "standIn") return onCard ? plays.filter((a) => a.targetId === onCard) : [];
  if (card.kind === "special" && card.special !== "fanchant") return target === "stage" || laneOf(s, onCard ?? "") || /^[AB]:/.test(target) ? plays : [];
  const lane = onCard ? laneOf(s, onCard) : (/^([AB]):(vocal|dance|rap)$/.exec(target)?.slice(1) as [Side, Row] | undefined) ?? null;
  if (!lane) return [];
  const side = card.kind === "unit" && card.abilities.includes("collab") ? (you === "A" ? "B" : "A") : you;
  return lane[0] === side ? plays.filter((a) => a.row === lane[1]) : [];
}
