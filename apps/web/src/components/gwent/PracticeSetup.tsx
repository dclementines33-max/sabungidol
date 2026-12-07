// Practice match (spec §7.1, user 2026-12-01): test Sabung Deck without a season or a set match — pick both factions and
// leaders, the AI level and the series length; decks are built from this world's idols. Nothing is saved.
import { type AiLevel, type BestOf, buildAiDeck, buildCardPool, createSeries, FACTION_NAMES, FACTIONS, type Faction, type GameState } from "@sabung/gwent";
import { Button } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { engine } from "../../data/engineClient";
import { idolsForCards } from "../../data/gwentPool";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { useCurrentSeason, useLeagueRosters } from "../../data/seasonQuery";
import { Choice } from "../Choice";
import { GwentDialog } from "./GwentDialog";

const LEVELS = (["jelata", "standard", "biniable", "dewi"] as const).map((id) => ({ id, label: id }));
const BEST_OF = ([3, 4, 5, 7] as const).map((id) => ({ id, label: `Bo${id}` }));
const SIDES = FACTIONS.map((id) => ({ id, label: FACTION_NAMES[id] }));
const SELECT = "rounded-control border border-border-subtle bg-bg-base px-2 py-1.5";

export function PracticeSetup() {
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() });
  const season = useCurrentSeason();
  const rosters = useLeagueRosters(season?.id);
  // No season yet: nobody is in a league, so every idol is neutral and the decks are built from neutral cards.
  const leagues = season === null ? {} : rosters;
  const pool = useMemo(() => (idols && leagues ? buildCardPool(idolsForCards(idols, leagues, [])) : null), [idols, leagues]);
  const [mine, setMine] = useState<Faction>("hybe");
  const [rival, setRival] = useState<Faction>("sm");
  const [myLeader, setMyLeader] = useState("");
  const [rivalLeader, setRivalLeader] = useState("");
  const [level, setLevel] = useState<AiLevel>("standard");
  const [bestOf, setBestOf] = useState<BestOf>(3);
  const [game, setGame] = useState<{ start: GameState; ai: string } | null>(null);
  const [run, setRun] = useState(0);
  if (!pool) return <p className="text-text-secondary">Loading the idols…</p>;

  const leaders = (f: Faction) => pool.leaders.filter((l) => l.faction === f);
  const start = () => {
    const seed = `practice-${Date.now()}`;
    const side = (f: Faction, lv: AiLevel, leaderId: string, tag: string) => {
      const d = buildAiDeck(pool, f, lv, `${seed}|${tag}`);
      return { faction: f, leader: leaders(f).find((l) => l.id === leaderId) ?? d.leader, deck: d.cards.map((c) => ({ ...c, id: `${tag}:${c.id}` })) }; // both decks may share a card: ids per side
    };
    const A = side(mine, "dewi", myLeader, "you");
    const B = side(rival, level, rivalLeader, "ai");
    setGame({ start: createSeries({ seed, bestOf, allowDraw: bestOf === 4, A, B }), ai: B.leader.name });
    setRun((n) => n + 1);
  };
  const leaderPick = (f: Faction, value: string, onChange: (v: string) => void, label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <span className="kicker text-text-secondary">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={SELECT}>
        <option value="">Deck's own pick</option>
        {leaders(f).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
      </select>
    </label>
  );

  return (
    <div className="space-y-4">
      <Choice label="Your faction" value={mine} options={SIDES} onChange={(f) => { setMine(f); setMyLeader(""); }} />
      {leaderPick(mine, myLeader, setMyLeader, "Your leader")}
      <Choice label="AI faction" value={rival} options={SIDES} onChange={(f) => { setRival(f); setRivalLeader(""); }} />
      {leaderPick(rival, rivalLeader, setRivalLeader, "AI leader")}
      <Choice label="AI level" value={level} options={LEVELS} onChange={setLevel} />
      <Choice label="Series" value={bestOf} options={BEST_OF} onChange={setBestOf} />
      <p className="m-0 text-sm text-text-secondary">Decks are built for you: the AI's by its level, yours from the strongest cards of your faction and neutral idols.</p>
      <Button variant="primary" onClick={start}>Start practice</Button>
      <GwentDialog open={run > 0} onOpenChange={(o) => { if (!o) setRun(0); }} label="Sabung Deck · practice" run={run}
        stage={game && { start: game.start, you: "A", level, names: { you: "You", ai: game.ai },
          endActions: () => <><button type="button" className="sd-btn gold" onClick={start}><span>Play again</span></button><button type="button" className="sd-btn ghost" onClick={() => setRun(0)}><span>Close</span></button></> }} />
    </div>
  );
}
