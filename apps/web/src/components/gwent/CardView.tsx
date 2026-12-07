// One Sabung Deck card, card v3 (part D, mockup design/mockups/sabung-deck/CardsD.html): a torn poster with no frame, the
// strength on a torn tab in the tier colour (prism for a hero; gold when effects raise it, red when they lower it), the
// faction ink on the row seals, skill stamps, group and foot strip. How much shows depends on the card width (container
// queries in cardV3.css), so the board CSS can still resize it. A special shows its photo washed in the effect colour
// with the effect icon. A card you can pick is a button (pressed while selected); a card on the board reads as an image.
import { type Card, SPECIAL_NAMES } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { CSSProperties } from "react";
import { ABILITY_SHORT, ABILITY_TEXT, SPECIAL_TEXT } from "../../gwent/cardText";
import "./cardV3.css";
import { abilityIcon, FX, rowIcon, specialIcon } from "./deckIcons";

const TIER = (s: number) => (s >= 11 ? "t-sp" : s >= 10 ? "t-s" : s >= 8 ? "t-a" : s >= 6 ? "t-b" : "t-c");
export const tierOf = (s: number) => TIER(s).slice(2).toUpperCase();
const INCIDENT_ROW: Record<string, string> = { micFeedback: "Vocal", smokeMachine: "Dance", powerCut: "Rap" };

export function cardName(card: Card): string {
  return card.kind === "unit" ? card.name : SPECIAL_NAMES[card.special];
}

export function cardHelp(card: Card): string {
  if (card.kind === "special") return SPECIAL_TEXT[card.special];
  const parts = [card.hero && !card.standIn ? "Hero: no effect touches her" : "", ...card.abilities.map((a) => ABILITY_TEXT[a]), card.rows.length > 1 ? "All-rounder: Vocal or Dance" : ""];
  return parts.filter(Boolean).join(" · ");
}

// rowMark: kept for callers; card v3 always shows its row seals
export function CardView({ card, strength, photo, w = 104, sub, selected, onClick, disabled }: {
  card: Card; strength?: number; photo?: string | null; w?: number; sub?: string; rowMark?: boolean;
  selected?: boolean; onClick?: () => void; disabled?: boolean;
}) {
  const unit = card.kind === "unit" ? card : null;
  const special = card.kind === "special" ? card : null;
  const standIn = !!unit?.standIn;
  const hero = !!unit?.hero && !standIn; // a Stand-in is immune (hero in the engine) but no Hero card
  const base = unit ? unit.strength : null;
  const now = strength ?? base;
  const change = unit && !hero && base !== null && now !== null ? Math.sign(now - base) : 0;
  const face = unit ? (standIn ? null : unit.idolId) : photo ?? null;
  const name = standIn ? "Stand-in" : cardName(card);
  const label = `${name}${now !== null ? `, strength ${now}` : ""}${hero ? ", hero" : ""}`;
  const kind = special ? `special ${special.special in INCIDENT_ROW || special.special === "soundCheck" ? "incident" : ""}` : standIn ? "standin" : `${TIER(now ?? 0)} ${hero ? "hero" : ""}`;
  const style = { "--w": `${w}px`, ...(special ? { "--fx": FX[special.special] } : {}) } as CSSProperties;
  const group = special ? sub ?? (INCIDENT_ROW[special.special] ? `Incident · ${INCIDENT_ROW[special.special]}` : special.special === "soundCheck" ? "Incident" : "Special") : sub ?? unit?.group;
  const body = (
    <>
      <span aria-hidden="true" className="art">{face && <IdolPhoto idolId={face} size={w >= 180 ? 1024 : 256} className="" />}{special && specialIcon(special.special)}<span className="foot" /></span>
      {unit && !standIn && <span aria-hidden="true" className="seals">{unit.rows.map((r) => <i key={r}>{rowIcon(r)}</i>)}</span>}
      {group && <span aria-hidden="true" className="grp">{group}</span>}
      <span className="plate">
        {unit && !standIn && unit.abilities.length > 0 && <span aria-hidden="true" className="stamps">{unit.abilities.map((a) => <span key={a} className="stamp"><b>{abilityIcon(a)}</b><em>{ABILITY_SHORT[a]}</em></span>)}</span>}
        <span className="nm">{name}</span>
      </span>
      {now !== null && !special && (
        <><span className="sr-only">, strength</span>{" "}<span className={`pw ${change > 0 ? "up" : change < 0 ? "down" : ""}`}>{now}{hero && <small aria-hidden="true">HERO</small>}</span></>
      )}
      {hero && <span className="sr-only">, hero</span>}
      {disabled && <span className="sr-only">, can't be played yet</span>}
    </>
  );
  const ink = unit ? `f-${standIn ? "standin" : unit.faction}` : "";
  const cls = `sd-card ${kind} ${ink} ${selected ? "picked" : ""}`;
  if (!onClick) return <span role="img" aria-label={label} title={cardHelp(card)} className={cls} style={style}>{body}</span>;
  return <button type="button" aria-pressed={!!selected} title={cardHelp(card)} data-unplayable={disabled || undefined} onClick={onClick} className={cls} style={style}>{body}</button>;
}
