// The board's right panel (mockup Main): stage incidents, the selected card with what it would do (a preview from
// applying it to a copy) and its Play choices, the leader's choices, and the play-by-play, newest first.
// A card with one way to play shows Play; one with several (an All-rounder's row, a Comeback or Stand-in target, a
// leader's pick) shows one button per way — nothing is spent until one is clicked; Cancel puts it back (Review Focus 2).
import { type Action, type Card, type GameState, type Side } from "@sabung/gwent";
import { Button } from "@sabung/ui";
import { ROW_NAMES } from "../../gwent/cardText";
import { eventLine } from "../../gwent/gwentText";
import { previewOf } from "../../gwent/preview";
import { specialPhoto } from "../../gwent/specialPhoto";
import { CardView, cardHelp } from "./CardView";

function choiceLabel(a: Action, card: Card | undefined, names: (id: string) => string): string {
  if (a.type === "leader") {
    if (a.cardIds?.length) return `Discard ${a.cardIds.map(names).join(", ")} · take ${names(a.targetId!)}`;
    return a.targetId ? `Take ${names(a.targetId)}` : "Use the leader";
  }
  if (a.type !== "play") return "Play";
  const verb = card?.kind === "special" && card.special === "standIn" ? "Swap" : "Bring back";
  const parts = [a.row && card?.kind === "unit" && card.rows.length > 1 ? `${ROW_NAMES[a.row]} row` : "", a.row && card?.kind === "special" ? `${ROW_NAMES[a.row]} row` : "", a.targetId ? `${verb} ${names(a.targetId)}` : ""];
  return parts.filter(Boolean).join(" · ") || "Play";
}

export function PlayPanel({ state, you, rival, card, choices, names, onAct, onCancel }: {
  state: GameState; you: Side; rival: string; card?: Card; choices: Action[]; names: (id: string) => string; onAct: (a: Action) => void; onCancel: () => void;
}) {
  const who = (side?: string) => (side === you ? "You" : rival);
  const lines = state.log.map((e) => eventLine(e, names, who)).filter((l): l is string => !!l).reverse().slice(0, 14);
  const leader = choices[0]?.type === "leader";
  return (
    <aside aria-label="Selected card and play-by-play" className="flex flex-col gap-6 p-4">
      <section aria-label="Stage incidents">
        <p className="kicker m-0">Stage incident · both sides</p>
        <p className="m-0 mt-1 text-sm text-text-secondary">{state.incidents.length ? state.incidents.map((r) => ROW_NAMES[r]).join(", ") + " rows hit" : "None"}</p>
      </section>
      {(card || leader) && (
        <section aria-label={leader ? "Your leader" : "Selected card"} className="space-y-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:max-h-[70vh] max-md:overflow-auto max-md:bg-bg-raised max-md:p-4">
          <p className="kicker m-0">{leader ? "Your leader" : "Selected card"}</p>
          {card && <CardView card={card} size={"lg"} photo={card.kind === "special" ? specialPhoto(state, you, card, "hand") : undefined} />}
          <p className="m-0 text-sm">{leader ? state.sides[you].leader.name : card && cardHelp(card)}</p>
          <ul aria-label="Ways to play it" className="m-0 list-none space-y-2 p-0">
            {choices.map((a, i) => (
              <li key={i} className="space-y-1">
                <p className="m-0 text-xs text-text-secondary">Preview: {previewOf(state, a, you, names, rival)}</p>
                <Button variant="primary" onClick={() => onAct(a)}>{choices.length === 1 && !leader ? "Play" : choiceLabel(a, card, names)}</Button>
              </li>
            ))}
          </ul>
          <Button onClick={onCancel}>Cancel</Button>
        </section>
      )}
      <section aria-label="Play by play" className="min-h-0 flex-1">
        <p className="kicker m-0">Play by play</p>
        <ol className="m-0 mt-2 list-none space-y-1 p-0 text-sm">{lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
      </section>
    </aside>
  );
}
