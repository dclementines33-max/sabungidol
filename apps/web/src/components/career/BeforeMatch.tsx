// Before the match (spec §5.1), built like the mockup (design/mockups/sabung-deck/PreMatch.html): your idol in the red
// corner vs the opponent in the blue, then your deck (any faction; your saved deck or an auto deck), the AI's level and
// faction, the series rules, Play (Sabung Deck) or Simulate (the normal engine). Every action of a game in progress is saved
// (Resume after a reload); the finished series is saved as the match result.
import * as Dialog from "@radix-ui/react-dialog";
import { type AiLevel, FACTION_NAMES, FACTIONS, type Faction, factionOfLeague, type GameState, HAND_SIZE } from "@sabung/gwent";
import { seriesTarget } from "@sabung/engine";
import { IdolPhoto } from "@sabung/ui";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine, onProgress } from "../../data/engineClient";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { notify } from "../../data/notices";
import { queryClient } from "../../data/queryClient";
import { useCurrentSeason, useLeagueRosters } from "../../data/seasonQuery";
import { careerSeries } from "../../gwent/careerSeries";
import { FACTION_TEXT, LEADER_TEXT } from "../../gwent/cardText";
import { roundsForMatch } from "../../gwent/matchRounds";
import { Choice } from "../Choice";
import { silhouette } from "../gwent/deckIcons";
import { GwentDialog } from "../gwent/GwentDialog";
import "../gwent/sabungDeck.css";

const SIDES = FACTIONS.map((id) => ({ id, label: FACTION_NAMES[id] }));
const LEVELS: AiLevel[] = ["easy", "normal", "hard", "expert"];
const NAME = "m-0 font-[family-name:var(--display)] text-[clamp(36px,5vw,64px)] leading-[.9] font-black uppercase [font-stretch:122%]";
type Match = { id: string; comp: string; round: string; idolA: string; idolB: string; bestOf: 3 | 4 | 5 | 7 };

function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="sd-cap">{k}</dt><dd className="m-0 text-right font-bold">{v}</dd></div>;
}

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

  const live = me && state?.live?.matchId === match.id ? (state.live.state as GameState) : null;
  const opponent = me && (match.idolA === me.id ? match.idolB : match.idolA);
  const refresh = () => queryClient.invalidateQueries();
  const onAction = (s: GameState) => {
    if (!me) return;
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
  const rival = idols?.find((i) => i.id === opponent);
  const mine = idols?.find((i) => i.id === me?.id);
  const deck = series?.start.sides.A;
  const ai = series?.start.sides.B;
  const units = deck ? [...deck.hand, ...deck.deck].filter((c) => c.kind === "unit") : [];
  const lvl = series ? LEVELS.indexOf(series.level) : -1;

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="sd sd-grain fixed inset-0 z-40 overflow-auto">
          <Dialog.Title className="sr-only">Before the match</Dialog.Title>
          {!me || !series || !deck || !ai ? <p className="sd-cap m-0 grid h-full place-items-center">Setting up…</p> : (<>
            <div className="relative grid min-h-[560px] grid-cols-2 max-md:min-h-[360px]">
              <div className="relative overflow-hidden" style={{ clipPath: "polygon(0 0, 100% 0, 84% 100%, 0 100%)", background: "radial-gradient(70% 80% at 30% 30%, rgb(255 77 99 / .35), transparent 70%), linear-gradient(135deg, #7d0018, #14040a 70%)" }}>
                <span className="absolute inset-0 opacity-70 [&_img]:h-full [&_img]:w-full [&_img]:object-cover">{mine ? <IdolPhoto idolId={me.id} size={256} className="" /> : silhouette()}</span>
              </div>
              <div className="relative overflow-hidden" style={{ clipPath: "polygon(16% 0, 100% 0, 100% 100%, 0 100%)", background: "linear-gradient(225deg, #25435d, #010003 75%)" }}>
                <span className="absolute inset-0 opacity-70 [&_img]:h-full [&_img]:w-full [&_img]:object-cover"><IdolPhoto idolId={opponent!} size={256} className="" /></span>
              </div>
              <div className="sd-crowd" style={{ top: 0, height: 60, opacity: 0.6 }} />
              <div className="absolute top-[150px] left-1/2 flex -translate-x-1/2 flex-col items-center gap-2.5 max-md:top-16">
                <span className="sd-vs text-[clamp(64px,9vw,120px)]">VS</span>
                <span className="sd-chip whitespace-nowrap"><span>{match.comp} · {match.round} · Bo{match.bestOf}</span></span>
              </div>
              <div className="absolute bottom-10 left-4 flex flex-col gap-1.5 md:left-[70px]">
                <span className="sd-kick">Red corner · you</span>
                <h2 className={NAME}>{me.name}</h2>
                <span className="sd-cap">{mine ? `Rating ${mine.rating}` : "Custom idol"}{me.league ? ` · ${me.league}` : ""}</span>
              </div>
              <div className="absolute right-4 bottom-10 flex flex-col items-end gap-1.5 text-right md:right-[70px]">
                <span className="sd-kick" style={{ color: "var(--cool)" }}>Blue corner · AI</span>
                <h2 className={NAME}>{series.aiName}</h2>
                <span className="sd-cap">{rival ? `${rival.groupName ?? "Solo"} · rating ${rival.rating}` : ""}</span>
              </div>
            </div>
            <div className="sd-panel grid gap-11 px-4 py-[30px] shadow-[0_-1px_0_rgb(255_77_99/.3)] md:grid-cols-[1.3fr_1fr_1fr] md:px-[70px]">
              <section aria-label="Your deck" className="flex flex-col gap-3.5">
                <h3 className="sd-h-sec text-[22px]">Your deck</h3>
                <div className="flex items-start gap-4">
                  <span className="sd-card leader shrink-0" style={{ "--w": "110px" } as CSSProperties} aria-hidden="true">
                    <span className="herotag">LEADER</span><span className="art">{deck.leader.idolId && <IdolPhoto idolId={deck.leader.idolId} size={256} className="" />}</span>
                    <span className="plate"><span className="nm">{deck.leader.name}</span></span>
                  </span>
                  <div className="flex min-w-0 flex-col gap-2">
                    <span className="text-xl font-black uppercase">{FACTION_NAMES[faction]}</span>
                    <span className="sd-cap">Faction ability · {FACTION_TEXT[faction]}. Leader {deck.leader.name}: {LEADER_TEXT[deck.leader.ability]}.</span>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="sd-chip"><span>{units.length} idols</span></span>
                      <span className="sd-chip"><span>{deck.hand.length + deck.deck.length - units.length} specials</span></span>
                      <span className="sd-chip gold"><span>{units.filter((c) => c.kind === "unit" && c.hero).length} heroes</span></span>
                    </div>
                    <span className="sd-cap">{state!.decks[faction] ? "Your saved deck (if legal)" : "Auto deck: the strongest cards of the faction + neutral"} · <Link to="/career/deck" className="font-bold text-[var(--hot)] hover:text-[var(--gold)]">Change deck</Link></span>
                  </div>
                </div>
                <Choice label="Your faction" value={faction} options={SIDES} onChange={setFaction} />
              </section>
              <section aria-label="AI opponent" className="flex flex-col gap-3.5">
                <h3 className="sd-h-sec text-[22px]">AI opponent</h3>
                <div className="flex items-end gap-1.5" aria-hidden="true">
                  {LEVELS.map((l, i) => <span key={l} className="w-[22px]" style={{ height: 14 + i * 8, background: i <= lvl ? "var(--cool)" : "var(--surface)", boxShadow: i === lvl ? "0 0 16px var(--cool)" : undefined }} />)}
                  <span className="ml-3 text-[22px] font-black uppercase">{series.level}</span>
                </div>
                <span className="sd-cap">Set by {series.aiName}'s rating{rival ? ` (${rival.rating})` : ""}. Higher rating = stronger deck and smarter passing.</span>
                <span className="sd-cap">Their faction · <b className="text-[var(--text)]">{FACTION_NAMES[series.aiFaction]}</b> ({FACTION_TEXT[series.aiFaction].toLowerCase()}). Leader {ai.leader.name}.</span>
              </section>
              <section aria-label="This series" className="flex flex-col gap-3.5">
                <h3 className="sd-h-sec text-[22px]">This series</h3>
                <dl className="m-0 flex flex-col gap-1.5 text-sm">
                  <Row k="Cards in hand" v={`${HAND_SIZE[match.bestOf]} to start`} />
                  <Row k="New cards between games" v="1 each" />
                  <Row k="Win the series" v={`First to ${seriesTarget(match.bestOf)}${match.bestOf === 4 ? " · 2–2 = draw" : ""}`} />
                  <Row k="Tied game" v="SM wins its ties, else 50:50" />
                </dl>
                {live && <p className="m-0 text-sm text-[var(--gold)]">A series of this match is in progress: Resume carries on where you left it.</p>}
                <div className="mt-auto flex gap-2.5">
                  <button type="button" className="sd-btn flex-1" onClick={() => { saved.current = false; setRun((n) => n + 1); }}><span>{live ? "Resume" : "Play"}</span></button>
                  <button type="button" className="sd-btn ghost flex-1" onClick={simulate}><span>Simulate</span></button>
                </div>
                <Dialog.Close className="sd-cap cursor-pointer self-end border-0 bg-transparent underline">Back</Dialog.Close>
              </section>
            </div>
          </>)}
          <GwentDialog open={run > 0} onOpenChange={(o) => { if (!o) { setRun(0); void refresh(); } }} label={`Sabung Deck · ${match.comp} ${match.round}`} run={run}
            stage={me && series ? { start: live ?? series.start, you: "A", level: series.level, names: { you: me.name, ai: series.aiName }, faces: { you: me.id, ai: opponent }, onAction,
              endActions: () => <button type="button" className="sd-btn gold" onClick={() => { setRun(0); onClose(); }}><span>Back to the season</span></button> } : null} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
