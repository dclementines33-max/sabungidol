// Deck builder (part D, mockup design/mockups/sabung-deck/DeckD.html): the picked faction as a huge word in its ink, the
// collection (cards left home) beside the deck "On tour", the leader + rules in between, card info on click, double-click
// or drag to move a card. One "Save all decks" saves every faction you changed, once each changed deck is legal.
// A faction without a saved deck starts from the auto deck; a saved card that is gone or moved faction is dropped on load.
import { buildAiDeck, type Card, type CardPool, FACTION_NAMES, FACTIONS, type Faction, validateDeck } from "@sabung/gwent";
import { useMemo, useState } from "react";
import { FACTION_TEXT } from "../../gwent/cardText";
import type { DeckFilter } from "../../gwent/deckFilter";
import { usePointerDrag } from "../dnd/usePointerDrag";
import { CardView } from "../gwent/CardView";
import "../gwent/cardV3.css";
import "../gwent/sabungDeck.css";
import { DeckCollection, NO_FILTER } from "./DeckCollection";
import { DeckFlyout } from "./DeckFlyout";
import { DeckSpine } from "./DeckSpine";
import { DeckTour } from "./DeckTour";
import "./deckBuilder.css";

type Deck = { leaderId: string; cardIds: string[] }; // as saved in the career row

export function DeckBuilder({ pool, saved, onSave }: { pool: CardPool; saved: Record<string, Deck>; onSave: (decks: Record<string, Deck>) => Promise<boolean> | void }) {
  const [faction, setFaction] = useState<Faction>(FACTIONS.find((f) => saved[f]) ?? "hybe");
  const byId = useMemo(() => new Map<string, Card>([...pool.units, ...pool.specials].map((c) => [c.id, c])), [pool]);
  const fits = (f: string) => (id: string) => { const c = byId.get(id); return !!c && (c.kind === "special" || c.faction === f || c.faction === "neutral"); };
  const [base, setBase] = useState<Record<string, Deck>>(() => Object.fromEntries(Object.entries(saved).map(([f, d]) => [f, { ...d, cardIds: d.cardIds.filter(fits(f)) }])));
  const [drafts, setDrafts] = useState(base);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<DeckFilter>(NO_FILTER);
  const [open, setOpen] = useState<string | null>(null);

  const autos = useMemo(() => Object.fromEntries(FACTIONS.map((f) => { const d = buildAiDeck(pool, f, "dewi", "deck-builder"); return [f, { leaderId: d.leader?.id ?? "", cardIds: d.cards.map((c) => c.id) }]; })) as Record<Faction, Deck>, [pool]);
  const deckOf = (f: Faction) => drafts[f] ?? autos[f];
  const key = (d: Deck) => `${d.leaderId}|${[...d.cardIds].sort().join()}`;
  // changed = differs from what was last saved (or from the auto deck), so an edit made while a save runs stays marked
  const changed = FACTIONS.filter((f) => drafts[f] && key(drafts[f]) !== key(base[f] ?? autos[f]));
  const set = (d: Deck) => setDrafts({ ...drafts, [faction]: d });
  const check = (f: Faction) => {
    const d = deckOf(f);
    return validateDeck(d.cardIds.flatMap((id) => byId.get(id) ?? []), pool.leaders.find((l) => l.id === d.leaderId && l.faction === f) ?? null, f).problems;
  };

  const draft = deckOf(faction);
  const onTour = new Set(draft.cardIds);
  const cards = draft.cardIds.flatMap((id) => byId.get(id) ?? []);
  const units = cards.flatMap((c) => (c.kind === "unit" ? [c] : []));
  const leaders = pool.leaders.filter((l) => l.faction === faction);
  const leader = leaders.find((l) => l.id === draft.leaderId) ?? null;
  const collection = [...pool.units.filter((u) => u.faction === faction || u.faction === "neutral"), ...pool.specials].filter((c) => !onTour.has(c.id));
  const move = (id: string, to?: "tour" | "collection") => {
    const isOn = onTour.has(id);
    if ((to === "tour" && isOn) || (to === "collection" && !isOn)) return;
    set({ ...draft, cardIds: isOn ? draft.cardIds.filter((x) => x !== id) : [...draft.cardIds, id] });
  };
  const { drag, bind } = usePointerDrag((id, target) => move(id, target === "tour" ? "tour" : "collection"));
  const blocked = changed.map((f) => [f, check(f)] as const).filter(([, p]) => p.length);
  const openCard = open ? byId.get(open) : undefined;
  const switchTo = (f: Faction) => { setFaction(f); setOpen(null); setFilter(NO_FILTER); };

  return (
    <div className={`sd sd-stage sd-grain db f-${faction}`} data-over={drag?.over ?? undefined}>
      <header className="db-head">
        <h2 className="db-faction">{FACTION_NAMES[faction]}<small>{FACTION_TEXT[faction]}.</small></h2>
        <div role="group" aria-label="Other factions" className="db-others">
          {FACTIONS.filter((f) => f !== faction).map((f) => (
            <button key={f} type="button" className={`f-${f}`} onClick={() => switchTo(f)}>{FACTION_NAMES[f]}{changed.includes(f) && <i title="Unsaved changes" />}</button>
          ))}
        </div>
        <div className="db-save">
          <button type="button" className="sd-btn" disabled={saving || !changed.length || blocked.length > 0}
            onClick={() => {
              const decks = Object.fromEntries(changed.map((f) => [f, deckOf(f)]));
              setSaving(true);
              void Promise.resolve(onSave(decks)).then((ok) => { if (ok !== false) setBase((b) => ({ ...b, ...decks })); }).finally(() => setSaving(false));
            }}><span>Save all decks</span></button>
          <p role="status">
            {blocked.length ? blocked.map(([f, p]) => `${FACTION_NAMES[f as Faction]}: ${p[0]}`).join(" · ")
              : changed.length ? `${changed.map((f) => FACTION_NAMES[f as Faction]).join(", ")} changed · one save keeps them all` : "Every deck is saved"}
          </p>
        </div>
      </header>
      <div className="db-body">
        <span aria-hidden="true" className="db-ghost">{FACTION_NAMES[faction]}</span>
        <div className="db-left">
          <DeckCollection cards={collection} filter={filter} setFilter={setFilter} open={open} onOpen={setOpen} onMove={(id) => { move(id); setOpen(null); }} bind={bind} />
          {openCard && <DeckFlyout key={openCard.id} card={openCard} onTour={onTour.has(openCard.id)} onToggle={() => move(openCard.id)} onClose={() => setOpen(null)}
            groupOnTour={openCard.kind === "unit" && openCard.group ? units.filter((u) => u.group === openCard.group).length : 0} />}
        </div>
        <DeckSpine key={faction} leader={leader} leaders={leaders} setLeader={(id) => set({ ...draft, leaderId: id })} units={units}
          specials={cards.length - units.length} problems={check(faction)} />
        <DeckTour cards={cards} open={open} onOpen={setOpen} onMove={(id) => { move(id); setOpen(null); }} bind={bind} />
      </div>
      {drag && byId.get(drag.id) && <div aria-hidden="true" className="sd-dragghost" style={{ left: drag.x, top: drag.y }}><CardView card={byId.get(drag.id)!} w={112} /></div>}
    </div>
  );
}
