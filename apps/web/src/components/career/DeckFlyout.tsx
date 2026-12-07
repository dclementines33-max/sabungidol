// Deck builder card info (part D, mockup DeckD.html): the big card, where she plays, what she does, and the one action —
// Put on tour / Take off tour. Esc or Close shuts it.
import { type Card, SPECIAL_NAMES } from "@sabung/gwent";
import { useEffect, useRef } from "react";
import { ABILITY_SHORT, ABILITY_TEXT, ROW_NAMES, SPECIAL_TEXT } from "../../gwent/cardText";
import { cardTier } from "../../gwent/deckFilter";
import { CardView, cardName } from "../gwent/CardView";
import { abilityIcon, rowIcon, specialIcon } from "../gwent/deckIcons";

export function DeckFlyout({ card, onTour, groupOnTour, onToggle, onClose }: {
  card: Card; onTour: boolean; groupOnTour: number; onToggle: () => void; onClose: () => void;
}) {
  const back = useRef(document.activeElement as HTMLElement | null); // the card that opened it gets focus back on close
  const close = () => { onClose(); back.current?.focus(); };
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !(e.target instanceof HTMLInputElement)) close(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });
  const unit = card.kind === "unit" ? card : null;
  const name = cardName(card);
  const lines: [React.ReactNode, string, string][] = unit
    ? [
        ...unit.rows.map((r): [React.ReactNode, string, string] => [rowIcon(r), `${ROW_NAMES[r]} row`, unit.rows.length > 1 ? "Plays here; you pick the row." : "Plays here."]),
        ...unit.abilities.map((a): [React.ReactNode, string, string] => [abilityIcon(a), ABILITY_SHORT[a], `${ABILITY_TEXT[a].split(": ")[1]}.`]),
        ...(unit.hero ? [[abilityIcon("hero"), "Hero", "No skill or incident touches her."] as [React.ReactNode, string, string]] : []),
      ]
    : card.kind === "special" ? [[specialIcon(card.special), SPECIAL_NAMES[card.special], `${SPECIAL_TEXT[card.special].split(": ")[1]}.`]] : [];

  return (
    <div role="dialog" aria-label={`Card: ${name}`} className="db-fly">
      <CardView card={card} w={230} />
      <div className="db-fly-txt">
        <h3>{name}</h3>
        {unit && <span className="sd-cap">{[unit.group, `${cardTier(card)} tier`, `strength ${unit.strength}`].filter(Boolean).join(" · ")}</span>}
        {lines.map(([icon, title, text]) => <p key={title} className="db-line"><i aria-hidden="true">{icon}</i><span><b>{title}</b>{text}</span></p>)}
        <button type="button" className="sd-btn" autoFocus onClick={onToggle}><span>{onTour ? "Take off tour" : "Put on tour"}</span></button>
        {unit?.group && <span className="sd-cap">{groupOnTour} of {unit.group} on tour</span>}
        <button type="button" className="db-x" onClick={close}>Close ✕ · Esc</button>
      </div>
    </div>
  );
}
