// Before the match (spec §5.1, mockup PreMatch): your idol vs the opponent, your faction (any; your saved deck or an auto
// deck), the AI's faction and level, the series rules — then Play (Sabung Deck) or Simulate (the normal engine). Every
// action of a game in progress is saved (Resume after a reload); the finished series is saved as the match result.
import { FACTION_NAMES, FACTIONS, type Faction, factionOfLeague, type GameState, HAND_SIZE } from "@sabung/gwent";
import { Button, IdolPhoto, Modal } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine, onProgress } from "../../data/engineClient";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { notify } from "../../data/notices";
import { queryClient } from "../../data/queryClient";
import { useCurrentSeason, useLeagueRosters } from "../../data/seasonQuery";
import { careerSeries } from "../../gwent/careerSeries";
import { roundsForMatch } from "../../gwent/matchRounds";
import { Choice } from "../Choice";
import { GwentDialog } from "../gwent/GwentDialog";

const SIDES = FACTIONS.map((id) => ({ id, label: FACTION_NAMES[id] }));
type Match = { id: string; comp: string; round: string; idolA: string; idolB: string; bestOf: 3 | 4 | 5 | 7 };

export function BeforeMatch({ match, onClose }: { match: Match; onClose: () => void }) {
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) });
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() });
  const season = useCurrentSeason();
  const rosters = useLeagueRosters(season?.id);
  const me = state?.player;
  const own = factionOfLeague(me?.league ?? null);
  const [faction, setFaction] = useState<Faction>(own === "neutral" ? "hybe" : own);
  const [run, setRun] = useState(0);
  const saved = useRef(false);
  const series = useMemo(() => (state?.started && idols && rosters && season
    ? careerSeries({ idols, rosters, seasonSeed: season.seed, match, playerFaction: faction,
      career: { playerIdolId: state.player!.id, custom: state.player!.custom, decks: state.decks } })
    : null), [state, idols, rosters, season, match, faction]);
  if (!me || !series) return <Modal open onOpenChange={(o) => !o && onClose()} title="Before the match"><p className="text-text-secondary">Setting up…</p></Modal>;

  const live = state.live?.matchId === match.id ? (state.live.state as GameState) : null;
  const opponent = match.idolA === me.id ? match.idolB : match.idolA;
  const refresh = () => queryClient.invalidateQueries();
  const onAction = (s: GameState) => {
    if (s.phase !== "over") { void career({ kind: "saveLive", live: { matchId: match.id, state: s } }); return; }
    if (saved.current) return;
    saved.current = true;
    career({ kind: "acceptGwent", matchId: match.id, rounds: roundsForMatch(s, "A", match.idolA === me.id) })
      .then((r) => notify({ level: "success", message: `Result saved: ${r.scoreA}–${r.scoreB}` }))
      .catch((e: unknown) => notify({ level: "error", code: "E-PLAY-002", message: "The match result wasn't saved.", context: e instanceof Error ? e.message : String(e) }))
      .finally(refresh);
  };
  const simulate = async () => {
    try {
      await engine().playSeason({ kind: "ids", ids: [match.id] }, onProgress(() => {}));
      notify({ level: "success", message: "Match simulated" });
    } catch (e) {
      notify({ level: "error", code: "E-PLAY-002", message: "The match wasn't simulated.", context: e instanceof Error ? e.message : String(e) });
    }
    await refresh();
    onClose();
  };
  const ai = series.start.sides.B;
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Before the match" className="max-w-2xl"
      footer={<><Button onClick={simulate}>Simulate</Button><Button variant="primary" onClick={() => { saved.current = false; setRun((n) => n + 1); }}>{live ? "Resume" : "Play"}</Button></>}>
      <div className="space-y-5">
        <div className="flex items-center justify-center gap-6">
          <figure className="m-0 text-center"><IdolPhoto idolId={me.id} size={256} className="w-28 rounded-card" /><figcaption className="mt-1 font-display uppercase">{me.name}</figcaption></figure>
          <p className="vs m-0 text-3xl">vs</p>
          <figure className="m-0 text-center"><IdolPhoto idolId={opponent} size={256} className="w-28 rounded-card" /><figcaption className="mt-1 font-display uppercase">{series.aiName}</figcaption></figure>
        </div>
        <Choice label="Your faction" value={faction} options={SIDES} onChange={setFaction} />
        {live && <p className="m-0 text-sm text-accent-bright">A series of this match is in progress: Resume carries on where you left it.</p>}
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-text-secondary">Your deck</dt><dd className="m-0">{state.decks[faction] ? "Your saved deck (if legal)" : "Auto deck: the strongest cards of the faction + neutral"}</dd>
          <dt className="text-text-secondary">AI</dt><dd className="m-0">{FACTION_NAMES[series.aiFaction]} · {series.level} · leader {ai.leader.name}</dd>
          <dt className="text-text-secondary">Series</dt><dd className="m-0">Best of {match.bestOf} · {HAND_SIZE[match.bestOf]} cards · each new game both draw 1</dd>
          <dt className="text-text-secondary">Tied game</dt><dd className="m-0">SM wins its ties, otherwise the spotlight picks 50:50</dd>
        </dl>
      </div>
      <GwentDialog open={run > 0} onOpenChange={(o) => { if (!o) { setRun(0); void refresh(); } }} label={`Sabung Deck · ${match.comp} ${match.round}`} run={run}
        stage={{ start: live ?? series.start, you: "A", level: series.level, names: { you: me.name, ai: series.aiName }, onAction,
          endActions: () => <Button variant="primary" onClick={() => { setRun(0); onClose(); }}>Back to the season</Button> }} />
    </Modal>
  );
}
