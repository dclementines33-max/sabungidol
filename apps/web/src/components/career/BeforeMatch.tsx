// Before the match (spec §5.1), built like the approved mockup design/mockups/sabung-deck/PreMatch2.html (a fight poster): your idol in the red
// corner vs the opponent in the blue, then your deck (any faction; your saved deck or an auto deck), the AI's level and
// faction, the series rules, Play (Sabung Deck) or Simulate (the normal engine). Every action of a game in progress is saved
// (Resume after a reload); the finished series is saved as the match result.
import * as Dialog from "@radix-ui/react-dialog";
import { type AiLevel, FACTION_NAMES, FACTIONS, type Faction, factionOf, type GameState, HAND_SIZE } from "@sabung/gwent";
import { seriesTarget } from "@sabung/engine";
import { IdolPhoto } from "@sabung/ui";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useMemo, useRef, useState } from "react";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { playRestOfRound } from "../../data/playRestOfRound";
import { simulateMatch } from "../../data/simulateMatch";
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
import "./careerPreMatch.css";

const SIDES = FACTIONS.map((id) => ({ id, label: FACTION_NAMES[id] }));
const LEVELS: AiLevel[] = ["easy", "normal", "hard", "expert"];
type Match = { id: string; comp: string; round: string; idolA: string; idolB: string; bestOf: 3 | 4 | 5 | 7 };

// A name that always fits its side of the poster: the font shrinks with the longest word (careerPreMatch.css .pm-name).
const fit = (name: string) => ({ "--len": Math.max(4, ...name.split(" ").map((w) => w.length)) }) as CSSProperties;

export function BeforeMatch({ match, onClose }: { match: Match; onClose: () => void }) {
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) });
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() });
  const season = useCurrentSeason();
  const rosters = useLeagueRosters(season?.id);
  const me = state?.player;
  const own = factionOf({ name: me?.name ?? "", group: idols?.find((i) => i.id === me?.id)?.groupName ?? null, league: me?.league ?? null }); // the card table (part B)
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
      .then((r) => { notify({ level: "success", message: `Result saved: ${r.scoreA}–${r.scoreB}` }); return playRestOfRound(match.id); })
      .catch((e: unknown) => notify({ level: "error", code: "E-PLAY-002", message: "The match result wasn't saved.", context: e instanceof Error ? e.message : String(e) }))
      .finally(refresh);
  };
  const simulate = () => simulateMatch(match.id).then(onClose);
  const rival = idols?.find((i) => i.id === opponent);
  const mine = idols?.find((i) => i.id === me?.id);
  const deck = series?.start.sides.A;
  const ai = series?.start.sides.B;
  const units = deck ? [...deck.hand, ...deck.deck].filter((c) => c.kind === "unit") : [];
  const lvl = series ? LEVELS.indexOf(series.level) : -1;

  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Content aria-describedby={undefined} className="sd sd-grain fixed inset-0 z-40 overflow-auto bg-black">
          <Dialog.Title className="sr-only">Before the match</Dialog.Title>
          {!me || !series || !deck || !ai ? <p className="sd-cap m-0 grid h-full place-items-center">Setting up…</p> : (
            <div className="pm">
              <div className="pm-top">
                <div className="pm-side red">{mine ? <IdolPhoto idolId={me.id} size={1024} className="" /> : silhouette()}</div>
                <div className="pm-side blue"><IdolPhoto idolId={opponent!} size={1024} className="" /></div>
                <div className="pm-fade" />
                <div className="pm-slash" />
                <div className="pm-dots" />
                <span className="sd-chip hot pm-tag"><span>{match.comp} · {match.round} · Best of {match.bestOf}</span></span>
                <span className="pm-vs" aria-hidden="true">VS</span>
                <div className="pm-name l" style={fit(me.name)}><span className="pm-corner" style={{ color: "var(--hot)" }}>Red corner · you</span><h2>{me.name}</h2></div>
                <div className="pm-name r" style={fit(series.aiName)}><span className="pm-corner" style={{ color: "var(--cool)" }}>Blue corner · AI</span><h2>{series.aiName}</h2></div>
              </div>
              <dl className="pm-tape">
                <div><dd className="a num">{mine?.rating ?? "–"}</dd><dt>Rating</dt><dd className="b num">{rival?.rating ?? "–"}</dd></div>
                <div aria-hidden="true"><dd className="a"><span className="pm-bar" style={{ width: `${(mine?.rating ?? 0) * 2}px`, maxWidth: "100%", background: "linear-gradient(270deg, var(--hot), transparent)" }} /></dd><dt>Tier</dt><dd className="b"><span className="pm-bar" style={{ width: `${(rival?.rating ?? 0) * 2}px`, maxWidth: "100%", background: "linear-gradient(90deg, var(--cool), transparent)" }} /></dd></div>
                <div><dd className="a">{FACTION_NAMES[faction]}</dd><dt>Faction</dt><dd className="b">{FACTION_NAMES[series.aiFaction]}</dd></div>
                <div><dd className="a">{deck.leader.name}</dd><dt>Leader</dt><dd className="b">{ai.leader.name}</dd></div>
                <div><dd className="a">You</dd><dt>Player</dt><dd className="b"><span className="pm-meter" aria-hidden="true">{LEVELS.map((l, i) => <i key={l} className={i <= lvl ? "on" : ""} style={{ height: 10 + i * 6 }} />)}</span>AI {series.level}</dd></div>
              </dl>
              <div className="pm-floor">
                <section aria-label="Your deck">
                  <span className="sd-kick">Your deck</span>
                  <div className="mt-3.5"><Choice label="Your faction" value={faction} options={SIDES} onChange={setFaction} /></div>
                  <div className="pm-deck">
                    <span className="sd-card leader shrink-0 -rotate-6" style={{ "--w": "96px" } as CSSProperties} aria-hidden="true">
                      <span className="herotag">LEADER</span><span className="art">{deck.leader.idolId && <IdolPhoto idolId={deck.leader.idolId} size={256} className="" />}</span>
                    </span>
                    <p><b>{units.length} idols, {deck.hand.length + deck.deck.length - units.length} specials, {units.filter((c) => c.kind === "unit" && c.hero).length} heroes.</b> {state!.decks[faction] ? "Your saved deck (if legal)." : "Auto deck: the strongest cards of the faction and neutral."} {FACTION_NAMES[faction]}: {FACTION_TEXT[faction].toLowerCase()}. {deck.leader.name}: {LEADER_TEXT[deck.leader.ability].toLowerCase()}. <Link to="/career/deck" className="font-bold text-[var(--hot)] hover:text-[var(--gold)]">Change deck</Link></p>
                  </div>
                </section>
                <div className="pm-go">
                  {live && <p className="m-0 text-center text-sm text-[var(--gold)]">A series of this match is in progress: Resume carries on where you left it.</p>}
                  <button type="button" className="sd-btn" onClick={() => { saved.current = false; setRun((n) => n + 1); }}><span>{live ? "Resume" : "Play"}</span></button>
                  <div className="pm-alt">
                    <button type="button" onClick={simulate}>Simulate</button>
                    <Dialog.Close className="back">Back</Dialog.Close>
                  </div>
                </div>
                <p className="pm-rules"><b>{HAND_SIZE[match.bestOf]} cards</b> to start, <b>1 new card</b> each game.<br />First to <b>{seriesTarget(match.bestOf)}</b> wins the series{match.bestOf === 4 ? "; 2–2 is a draw" : ""}.<br />A tied game goes to SM, else 50:50.
                  <small>The AI is set by {series.aiName}'s rating{rival ? ` (${rival.rating})` : ""}: a higher rating means a stronger deck and sharper passing. {FACTION_NAMES[series.aiFaction]}: {FACTION_TEXT[series.aiFaction].toLowerCase()}.</small></p>
              </div>
            </div>
          )}
          <GwentDialog open={run > 0} onOpenChange={(o) => { if (!o) { setRun(0); void refresh(); } }} label={`Sabung Deck · ${match.comp} ${match.round}`} run={run}
            stage={me && series ? { start: live ?? series.start, you: "A", level: series.level, names: { you: me.name, ai: series.aiName }, faces: { you: me.id, ai: opponent }, onAction,
              endActions: () => <button type="button" className="sd-btn gold" onClick={() => { setRun(0); onClose(); }}><span>Back to the season</span></button> } : null} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
