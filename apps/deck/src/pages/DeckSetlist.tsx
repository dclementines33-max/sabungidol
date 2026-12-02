// The deck as a setlist (mockup OnlineDeck.html, right column / the phone's Deck tab): idols by row, strongest first,
// then the specials with their copies; − takes a card (or one copy) out.
import { type Row, SPECIAL_NAMES, type SpecialKind, type UnitCard } from "@sabung/gwent";
import { IdolPhoto } from "@sabung/ui";
import { FX } from "../board/deckIcons";
import { cardOf } from "../client/deckRules";

const ROWS: Row[] = ["vocal", "dance", "rap"];
const ABILITY: Record<string, string> = { leaderAura: "Aura leader", fullUnit: "Full unit", chemistry: "Chemistry", collab: "Collab", comeback: "Comeback", savage: "Savage" };

export function DeckSetlist({ ids, onRemove }: { ids: string[]; onRemove: (id: string) => void }) {
  const units = ids.map(cardOf).filter((c): c is UnitCard => c?.kind === "unit");
  const specials = ids.filter((id) => cardOf(id)?.kind === "special");
  const kinds = [...new Set(specials.map((id) => id.replace(/-\d$/, "") as SpecialKind))];
  return (
    <section className="on-deck-set" aria-label={`Deck kamu, ${ids.length} kartu`}>
      <span className="sd-kick">Setlist · {ids.length} kartu</span>
      {ROWS.map((r) => {
        const row = units.filter((u) => u.rows[0] === r).sort((a, b) => b.strength - a.strength);
        return (
          <div key={r}>
            <h4><span>{r}</span><span>{row.length} · {row.reduce((t, u) => t + u.strength, 0)}</span></h4>
            {row.map((u) => (
              <p key={u.id} className={`on-strip ${u.hero ? "hero" : ""}`}>
                <span className="on-th"><IdolPhoto idolId={u.idolId} size={256} className="" /></span>
                <span><b>{u.name}</b><em>{u.group ?? "Solo"}{u.abilities[0] ? ` · ${ABILITY[u.abilities[0]]}` : ""}{u.rows.length > 1 ? " · Vocal/Dance" : ""}</em></span>
                <b className="sd-score">{u.strength}</b>
                <button type="button" aria-label={`Keluarkan ${u.name}`} onClick={() => onRemove(u.id)}>−</button>
              </p>
            ))}
          </div>
        );
      })}
      <h4><span>Spesial</span><span>{specials.length}</span></h4>
      {kinds.map((k) => {
        const copies = specials.filter((id) => id.startsWith(`${k}-`));
        return (
          <p key={k} className="on-strip">
            <span className="on-th" style={{ background: FX[k] }} />
            <span><b>{SPECIAL_NAMES[k]}</b><em>×{copies.length}</em></span>
            <b className="sd-score">{copies.length}</b>
            <button type="button" aria-label={`Kurangi ${SPECIAL_NAMES[k]}`} onClick={() => onRemove(copies.at(-1)!)}>−</button>
          </p>
        );
      })}
    </section>
  );
}
