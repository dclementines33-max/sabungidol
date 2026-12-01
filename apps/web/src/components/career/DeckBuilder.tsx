// Deck builder (spec §6.2, §7, mockup Deck): a tab per faction, the faction's and neutral cards to add or take out, the
// leader, and the deck rules checked live (1 leader, ≥ 22 units, ≤ 10 specials, faction + neutral). A faction without a
// saved deck starts from the auto deck. Save stays off until the deck is legal.
import { buildAiDeck, type CardPool, FACTION_NAMES, FACTIONS, type Faction, type Row, validateDeck } from "@sabung/gwent";
import { Button } from "@sabung/ui";
import { useMemo, useState } from "react";
import { ROW_NAMES } from "../../gwent/cardText";
import { Choice } from "../Choice";
import { CardView } from "../gwent/CardView";

type Deck = { leaderId: string; cardIds: string[] }; // as saved in the career row
const SIDES = FACTIONS.map((id) => ({ id, label: FACTION_NAMES[id] }));
const ROWS = [{ id: "all", label: "All" }, ...(["vocal", "dance", "rap"] as const).map((id) => ({ id, label: ROW_NAMES[id] }))] as const;
const SELECT = "rounded-control border border-border-subtle bg-bg-base px-2 py-1.5";

export function DeckBuilder({ pool, saved, onSave }: { pool: CardPool; saved: Record<string, Deck>; onSave: (faction: Faction, deck: Deck) => void }) {
  const [faction, setFaction] = useState<Faction>(FACTIONS.find((f) => saved[f]) ?? "hybe");
  const [drafts, setDrafts] = useState<Record<string, Deck>>(saved);
  const [row, setRow] = useState<"all" | Row>("all");
  const byId = useMemo(() => new Map([...pool.units, ...pool.specials].map((c) => [c.id, c])), [pool]);
  const auto = (f: Faction): Deck => { const d = buildAiDeck(pool, f, "expert", "deck-builder"); return { leaderId: d.leader?.id ?? "", cardIds: d.cards.map((c) => c.id) }; };
  const draft = drafts[faction] ?? auto(faction);
  const set = (d: Deck) => setDrafts({ ...drafts, [faction]: d });
  const inDeck = new Set(draft.cardIds);
  const cards = draft.cardIds.flatMap((id) => byId.get(id) ?? []);
  const leaders = pool.leaders.filter((l) => l.faction === faction);
  const { problems } = validateDeck(cards, leaders.find((l) => l.id === draft.leaderId) ?? null, faction);
  const units = cards.filter((c) => c.kind === "unit").length;
  const available = [...pool.units.filter((u) => (u.faction === faction || u.faction === "neutral") && (row === "all" || u.rows.includes(row))), ...pool.specials];
  const toggle = (id: string) => set({ ...draft, cardIds: inDeck.has(id) ? draft.cardIds.filter((x) => x !== id) : [...draft.cardIds, id] });

  return (
    <div className="space-y-6">
      <Choice label="Faction" value={faction} options={SIDES} onChange={setFaction} />
      <section aria-label="Your deck" className="flex flex-wrap items-start gap-6">
        <label className="flex items-center gap-2 text-sm">
          <span className="kicker text-text-secondary">Leader</span>
          <select value={draft.leaderId} onChange={(e) => set({ ...draft, leaderId: e.target.value })} className={SELECT}>
            <option value="">Pick a leader…</option>
            {leaders.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </label>
        <p className="m-0"><span className="score text-2xl">{units}</span> <span className="text-sm text-text-secondary">units (22+)</span> · <span className="score text-2xl">{cards.length - units}</span> <span className="text-sm text-text-secondary">specials (10 max)</span></p>
        <ul aria-label="Deck problems" className="m-0 list-none space-y-1 p-0 text-sm">
          {problems.length ? problems.map((p) => <li key={p} className="text-danger">{p}</li>) : <li className="text-cool">Ready to save</li>}
        </ul>
        <Button variant="primary" disabled={problems.length > 0} onClick={() => onSave(faction, draft)}>Save deck</Button>
      </section>
      <Choice label="Row" value={row} options={ROWS} onChange={setRow} />
      <div role="group" aria-label="Cards you can add" className="flex flex-wrap gap-2">
        {available.map((c) => <CardView key={c.id} card={c} selected={inDeck.has(c.id)} onClick={() => toggle(c.id)} />)}
      </div>
    </div>
  );
}
