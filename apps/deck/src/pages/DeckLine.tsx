// The Room's deck line (mockup OnlineDeck.html frame 1): a fanned stack of the deck's best idols, its counts and
// strength, whether it is your own deck (saved on this device) or the auto one, and Atur deck.
import { buildAiDeck, FACTION_NAMES, type Faction, type UnitCard } from "@sabung/gwent";
import { CardView } from "../board/CardView";
import { cardOf, deckSummary } from "../client/deckRules";
import { POOL } from "../shared/pool";

export const autoDeck = (f: Faction) => buildAiDeck(POOL, f, "expert", "preview").cards.map((c) => c.id); // what the editor starts from

export function DeckLine({ faction, deck, locked, onEdit }: { faction: Faction; deck: string[] | null; locked: boolean; onEdit: () => void }) {
  const ids = deck ?? autoDeck(faction);
  const sum = deckSummary(ids);
  const best = ids.map(cardOf).filter((c): c is UnitCard => c?.kind === "unit").sort((a, b) => b.strength - a.strength).slice(0, 6);
  return (
    <div className="on-deckline">
      <div className="on-fan" aria-hidden="true">{best.map((u, i) => <span key={u.id} style={{ left: i * 26, top: [14, 4, 0, 6, 16, 28][i], rotate: `${(i - 2.5) * 5}deg` }}><CardView card={u} w={76} /></span>)}</div>
      <div className="flex flex-col gap-2">
        <span className="sd-kick">{deck ? "Deck kamu" : "Deck otomatis"} · {FACTION_NAMES[faction]}</span>
        {deck ? (
          <p className="on-deckstats"><span><b className="sd-score">{sum.units}</b>idol</span><span><b className="sd-score">{sum.specials}</b>spesial</span><span><b className="sd-score on-gold">{sum.total}</b>kekuatan</span></p>
        ) : <p className="on-say">22 idol terkuat {FACTION_NAMES[faction]} + spesial acak, dibuat saat seri mulai.</p>}
        <span className="sd-cap">{deck ? "Deck buatanmu, tersimpan di perangkat ini." : "Atur sendiri kalau mau pilih idol dan spesialnya."}</span>
        <button type="button" className="sd-btn gold self-start" disabled={locked} onClick={onEdit}><span>Atur deck</span></button>
      </div>
    </div>
  );
}
