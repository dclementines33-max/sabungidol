// One Sabung Deck card, built like the mockups (design/mockups/sabung-deck, .card): tier frame, the idol photo, the
// strength badge (gold when effects raise it, red when they lower it), name plate with group and ability, HERO tag; a
// special card shows its idol photo (spec §6.2) washed in the effect colour with the effect icon. A card you can pick is a
// button (pressed while selected); a card on the board reads as an image with its label.
import { type Card, SPECIAL_NAMES } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import type { CSSProperties } from "react";
import { ABILITY_TEXT, ROW_NAMES, SPECIAL_TEXT } from "./cardText";
import { FX, rowIcon, specialIcon } from "./deckIcons";

const TIER = (s: number) => (s >= 11 ? "t-sp" : s >= 10 ? "t-s" : s >= 8 ? "t-a" : s >= 6 ? "t-b" : "t-c");
export const tierOf = (s: number) => TIER(s).slice(2).toUpperCase();
const ABILITY_LABEL: Record<string, string> = { leaderAura: "Aura leader", fullUnit: "Full unit", chemistry: "Chemistry", collab: "Collab", comeback: "Comeback", savage: "Savage" };
const INCIDENT_ROW: Record<string, string> = { micFeedback: "Vocal", smokeMachine: "Dance", powerCut: "Rap" };

export function cardName(card: Card): string {
  return card.kind === "unit" ? card.name : SPECIAL_NAMES[card.special];
}

export function cardHelp(card: Card): string {
  if (card.kind === "special") return SPECIAL_TEXT[card.special];
  const parts = [card.hero && !card.standIn ? "Hero: kebal semua efek (insiden, Fanchant, Dispatch)" : "", ...card.abilities.map((a) => ABILITY_TEXT[a]), card.rows.length > 1 ? "All-rounder: bisa di Vocal atau Dance" : ""];
  return parts.filter(Boolean).join(" · ");
}

export function CardView({ card, strength, photo, w = 104, sub, rowMark, selected, onClick, disabled }: {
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
  const label = `${name}${now !== null ? `, kekuatan ${now}` : ""}${hero ? ", hero" : ""}`;
  const kind = special ? `special ${special.special in INCIDENT_ROW || special.special === "soundCheck" ? "incident" : ""}` : standIn ? "standin" : `${TIER(now ?? 0)} ${hero ? "hero" : ""}`;
  const style = { "--w": `${w}px`, ...(special ? { "--fx": FX[special.special] } : {}) } as CSSProperties;
  const group = special ? sub ?? (INCIDENT_ROW[special.special] ? `Insiden · ${INCIDENT_ROW[special.special]}` : special.special === "soundCheck" ? "Insiden" : "Spesial") : sub ?? unit?.group;
  const body = (
    <>
      {hero && <span aria-hidden="true" className="herotag">HERO</span>}
      <span aria-hidden="true" className="art">{face && <IdolPhoto idolId={face} size={256} className="" />}{special && specialIcon(special.special)}</span>
      {rowMark && unit && !standIn && <span aria-hidden="true" className="ric">{rowIcon(unit.rows[0]!)}</span>}
      <span className="plate">
        {group && w >= 80 && <span aria-hidden="true" className="grp">{group}</span>}
        <span className="nm">{name}</span>
        {unit && !hero && unit.abilities[0] && w >= 80 && <span aria-hidden="true" className="abl">{ABILITY_LABEL[unit.abilities[0]]}</span>}
        {unit && unit.rows.length > 1 && w >= 80 && <span aria-hidden="true" className="abl">{`${ROW_NAMES.vocal} / ${ROW_NAMES.dance}`}</span>}
      </span>
      {now !== null && !special && (
        <><span className="sr-only">, kekuatan</span>{" "}<span className={`pw ${change > 0 ? "up" : change < 0 ? "down" : ""}`}>{now}</span></>
      )}
      {hero && <span className="sr-only">, hero</span>}
    </>
  );
  const cls = `sd-card ${kind} ${selected ? "picked" : ""}`;
  if (!onClick) return <span role="img" aria-label={label} title={cardHelp(card)} className={cls} style={style}>{body}</span>;
  return <button type="button" aria-pressed={selected} aria-label={disabled ? `${label}, belum bisa dimainkan` : label} title={cardHelp(card)} data-unplayable={disabled || undefined} onClick={onClick} className={cls} style={style}>{body}</button>;
}
