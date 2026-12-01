// One Sabung Deck card: the idol photo, her strength in her tier's fill (with a raise/drop mark when effects change it),
// HERO and ability marks; a special card shows the idol photo spec §6.2 picks, washed, with its name. A card you can
// pick is a button (pressed while selected); a card on the board is a list item for reading.
import { type Card, SPECIAL_NAMES } from "@sabung/gwent";
import type { Tier } from "@sabung/shared";
import { IdolPhoto, TIER_FILL } from "@sabung/ui";
import { ABILITY_TEXT, SPECIAL_TEXT } from "../../gwent/cardText";

const TIER_OF = (s: number): Tier => (s >= 11 ? "S+" : s >= 10 ? "S" : s >= 8 ? "A" : s >= 6 ? "B" : s >= 4 ? "C" : s >= 2 ? "D" : "F");
const SIZE = { sm: "w-14", md: "w-20", lg: "w-40" } as const;

export function cardName(card: Card): string {
  return card.kind === "unit" ? card.name : SPECIAL_NAMES[card.special];
}

export function cardHelp(card: Card): string {
  if (card.kind === "special") return SPECIAL_TEXT[card.special];
  const parts = [card.hero ? "Hero: no effect touches her" : "", ...card.abilities.map((a) => ABILITY_TEXT[a]), card.rows.length > 1 ? "All-rounder: Vocal or Dance" : ""];
  return parts.filter(Boolean).join(" · ");
}

export function CardView({ card, strength, photo, size = "md", selected, onClick, disabled }: {
  card: Card; strength?: number; photo?: string | null; size?: keyof typeof SIZE; selected?: boolean; onClick?: () => void; disabled?: boolean;
}) {
  const base = card.kind === "unit" ? card.strength : null;
  const now = strength ?? base;
  const change = base !== null && now !== null && !(card.kind === "unit" && card.hero) ? Math.sign(now - base) : 0;
  const face = card.kind === "unit" ? (card.standIn ? null : card.idolId) : photo ?? null;
  const name = cardName(card);
  const label = `${name}${now !== null ? `, strength ${now}` : ""}${card.kind === "unit" && card.hero ? ", hero" : ""}`;
  // DOM order = what a screen reader says for a button: "Lily, strength 10, Hero" (the marks are placed by CSS).
  const body = (
    <>
      <span aria-hidden="true" className="block">{face ? <IdolPhoto idolId={face} size={256} className="aspect-[5/7] w-full object-cover" /> : <span className="block aspect-[5/7] w-full bg-stage-hi" />}</span>
      {card.kind === "special" && <span aria-hidden="true" className="absolute inset-0 bg-accent/45 mix-blend-multiply" />}
      <span className="absolute inset-x-0 bottom-0 truncate bg-bg-base/85 px-1 text-xs font-extrabold tracking-wide uppercase">{name}</span>
      {now !== null && (
        <>
          <span className="sr-only">, strength</span>{" "}
          <span className={`score absolute top-1 left-1 grid min-w-6 place-items-center px-1 text-sm ${TIER_FILL[TIER_OF(now)]} ${change > 0 ? "ring-2 ring-cool" : change < 0 ? "ring-2 ring-danger" : ""}`}>{now}</span>
        </>
      )}
      {card.kind === "unit" && card.hero && <><span className="sr-only">,</span>{" "}<span className="chip absolute bottom-5 left-0 bg-brand-gold px-1 text-on-fill"><span>Hero</span></span></>}
    </>
  );
  const frame = `relative block shrink-0 overflow-hidden rounded-card ${SIZE[size]} ${selected ? "-translate-y-3 ring-2 ring-brand-gold" : ""}`;
  if (!onClick) return <span role="img" aria-label={label} title={cardHelp(card)} className={frame}>{body}</span>;
  return (
    <button type="button" aria-pressed={!!selected} title={cardHelp(card)} disabled={disabled} onClick={onClick}
      className={`${frame} cursor-pointer transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-bright disabled:cursor-default`}>
      {body}
    </button>
  );
}
