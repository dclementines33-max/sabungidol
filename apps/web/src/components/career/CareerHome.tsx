// Career Home (spec §5), built like the approved mockup design/mockups/sabung-deck/Hub2.html (editorial / Swiss punk, no
// boxed frames): `/` in the Career world — her next match as the centre piece (Play opens Before the match, Simulate uses
// the normal engine), her card and form, her season as a sentence, what is coming up, her league table and top story.
import { topNews } from "@sabung/engine";
import { HAND_SIZE, levelForRating, rowsOf } from "@sabung/gwent";
import { classifyMatch, readSeasonConfig, seasonBestOf } from "@sabung/shared";
import { IdolPhoto, useIdolSource } from "@sabung/ui";
import { useQuery } from "@tanstack/react-query";
import { type CSSProperties, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useBranding } from "../../data/branding";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { queryClient } from "../../data/queryClient";
import { SEASON_QUERY, useCurrentSeason } from "../../data/seasonQuery";
import { simulateMatch } from "../../data/simulateMatch";
import { rowIcon, silhouette } from "../gwent/deckIcons";
import { KICKER, headline } from "../story/storyText";
import { PlayMatchDialog } from "../play/PlayMatchDialog";
import "../gwent/sabungDeck.css";
import "./careerHub.css";

const AI = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const nth = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
const count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
// A huge word that always fits its column: the font shrinks with the longest word (careerHub.css .ch-word).
const fit = (text: string, max: number) => ({ "--len": Math.max(3, ...text.split(" ").map((w) => w.length)), "--max": `${max}px` }) as CSSProperties;

export function CareerHome() {
  const source = useIdolSource();
  const { label } = useBranding();
  const [open, setOpen] = useState<string | null>(null);
  const season = useCurrentSeason();
  const live = season?.status === "live";
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }) }, queryClient);
  const { data: pending = [] } = useQuery({ queryKey: ["career-pending"], queryFn: async () => (await engine().seasonOverview()).pending, enabled: live, staleTime: 0 }, queryClient);
  const league = state?.player?.league ?? null;
  const { data: view } = useQuery({ queryKey: [...SEASON_QUERY, "league", league, season?.status], queryFn: () => engine().leagueView(league!), enabled: live && !!league }, queryClient);
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() }, queryClient);
  const { data: stories = [] } = useQuery({ queryKey: ["season-story", season?.id], queryFn: () => engine().seasonStory(season!.id), staleTime: 0, enabled: live }, queryClient);
  if (!state) return <p className="text-text-secondary">Loading your career…</p>;
  if (!state.started || !state.player) {
    return (
      <section aria-labelledby="no-career" className="sd sd-stage flex flex-col items-start gap-3 p-8">
        <span className="sd-kick">Career</span>
        <h2 id="no-career" className="m-0 text-[clamp(32px,5vw,56px)] leading-[.95] font-black uppercase [font-stretch:120%]">Your own idol, your own season</h2>
        <p className="sd-cap m-0 text-[15px]">Play as one idol through a whole Sabung season. Her matches are yours to win at Sabung Deck.</p>
        <Link to="/career/start" className="sd-btn mt-2"><span>Start your career</span></Link>
      </section>
    );
  }
  const me = state.player;
  const config = readSeasonConfig(season?.config);
  const mine = pending.filter((m) => m.idolA === me.id || m.idolB === me.id).slice(0, 5);
  const rivalId = (m: (typeof mine)[number]) => (m.idolA === me.id ? m.idolB : m.idolA);
  const rival = (m: (typeof mine)[number]) => source.idol(rivalId(m));
  const ai = (m: (typeof mine)[number]) => AI[levelForRating(rival(m)?.rating ?? 0)];
  const bo = (m: (typeof mine)[number]) => seasonBestOf(config, m.comp, m.stage, m.round);
  const next = mine[0];
  const idol = source.idol(me.id);
  const role = idols?.find((i) => i.id === me.id)?.role ?? null;
  const row = view?.standings.find((r) => r.idolId === me.id);
  const games = row ? row.gamesWon + row.gamesLost : 0;
  const table = view?.standings ?? [];
  const from = Math.max(0, Math.min((row?.rank ?? 1) - 4, table.length - 7));
  const story = topNews(stories.filter((s) => Object.values(s).includes(me.id)), 1)[0] ?? topNews(stories, 1)[0];
  const name = (id: string) => source.idol(id)?.name ?? id;
  const form = [...(view?.form[me.id] ?? [])].reverse(); // newest on top
  const rivalName = next ? (rival(next)?.name ?? "?") : "";
  return (
    <div className="sd sd-stage ch">
      <div className="ch-grit" aria-hidden="true" />
      <span className="ch-ghost" aria-hidden="true">{season?.name ?? "Career"}</span>
      <span className="ch-dots right-[30%] top-10 h-[220px] w-[130px]" aria-hidden="true" />

      <div className="ch-hero">
        <div className="ch-left">
          <div className="ch-me">
            {form.length > 0 && (
              <ul className="ch-form" aria-label={`Form: ${view!.form[me.id]!.join(" ")}`}>
                <li className="lbl" aria-hidden="true">Form</li>
                {form.map((f, i) => <li key={i} className={f} aria-hidden="true">{f}</li>)}
              </ul>
            )}
            <span className="sd-card t-a ch-card" style={{ "--w": "250px" } as CSSProperties}>
              <span className="art">{idol ? <IdolPhoto idolId={me.id} size={1024} className="" /> : silhouette()}</span>
              {idol && <span className="pw">{idol.rating}</span>}
              <span className="ric">{rowIcon(rowsOf(role)[0]!)}</span>
              <span className="plate"><span className="grp">{me.custom ? "Custom · " : ""}{idol?.groupName ?? "Soloist"}</span><h2 id="you" className="nm m-0">{me.name}</h2><span className="abl">{role?.split(", ")[0] ?? "All-rounder"}</span></span>
            </span>
          </div>
          {next && (
            <div className="ch-you">
              <span className="ch-ticks ml-auto" aria-hidden="true" />
              <div className="ch-word" style={fit("You", 120)}><span>You</span></div>
              <p className="ch-sub">{rival(next)?.groupName ?? "Solo"} · rating {rival(next)?.rating ?? "?"}. The AI plays her at <b>{ai(next)}</b>: a stronger deck and sharper passing as the rating climbs. Best of {bo(next)}, {HAND_SIZE[bo(next)]} cards to start, in the Gelanggang.</p>
            </div>
          )}
        </div>

        <section aria-label="Next match" className="ch-match">
          {state.live && (
            <Link to="/play/$comp" params={{ comp: classifyMatch(state.live.matchId).comp }} className="sd-btn gold">
              <span>Resume your series · {classifyMatch(state.live.matchId).comp}</span>
            </Link>
          )}
          <span className="sd-kick">{next ? `Next match · ${next.round} · ${label(next.comp)}` : "Next match"}</span>
          {next ? (<>
            <div className="ch-square">
              <span className="ch-circle">{rival(next) ? <IdolPhoto idolId={rivalId(next)} size={1024} className="" /> : silhouette()}</span>
            </div>
            <div className="ch-go">
              <button type="button" className="sd-btn" onClick={() => setOpen(next.id)}><span>Play next match</span></button>
              <button type="button" className="sd-btn line" onClick={() => void simulateMatch(next.id)}><span>Simulate</span></button>
            </div>
          </>) : (
            <p className="ch-say">{live ? "No match of hers is waiting right now." : `${season?.name ?? "The season"} has not started: start it on the Play page.`}</p>
          )}
        </section>

        <div className="ch-right">
          {story && (
            <Link to="/story" className="ch-news" lang="id">
              <span className="sd-kick">{KICKER[story.kind]}</span>
              <q>{headline(story, name, label)}</q>
              <span className="sd-cap">More in Season Story</span>
            </Link>
          )}
          {next && (
            <div className="ch-rival">
              <span className="ch-ticks" aria-hidden="true" />
              <div className="ch-word" style={fit(rivalName, 104)}><span>{rivalName}</span></div>
            </div>
          )}
        </div>
      </div>

      <div className="ch-low">
        <div>
          <span className="sd-kick">My career</span>
          <p className="ch-say">
            {row
              ? <><b>{nth(row.rank)}</b> in {label(league!)}.<br />{count(row.wins, "win", "wins")}, {count(row.draws, "draw", "draws")}, {count(row.losses, "loss", "losses")}{games ? <>; <b>{Math.round((row.gamesWon / games) * 100)}%</b> of games won.</> : "."}</>
              : league ? `Her season in ${label(league)} starts with her first match.` : "She plays in no league."}
          </p>
          <div className="ch-links">
            <Link to="/career/deck">Your decks</Link>
            <span className="ch-stamp"><b>Next update</b> Card gacha · credits from wins</span>
          </div>
        </div>

        <section aria-labelledby="next" className="ch-tix">
          <h2 id="next" className="sr-only">Coming up</h2>
          <ul>
            {mine.slice(1).map((m) => (
              <li key={m.id}>
                <span className="rd">{m.round}</span>
                <span className="nm">{rival(m)?.name ?? "?"}<small>{rival(m)?.groupName ?? "Solo"}{m.comp === next?.comp ? "" : ` · ${label(m.comp)}`}</small></span>
                <span className="meta">Bo{bo(m)} · AI {ai(m)}<button type="button" onClick={() => setOpen(m.id)}>Play</button></span>
              </li>
            ))}
          </ul>
          {mine.length < 2 && <p className="sd-cap m-0">No other match of hers is waiting.</p>}
        </section>

        {table.length > 0 && (
          <section aria-labelledby="league" className="ch-bill">
            <h2 id="league">{label(league!)}</h2>
            <table>
              <thead className="sr-only"><tr><th scope="col">Place</th><th scope="col">Idol</th><th scope="col">Points</th></tr></thead>
              <tbody>
                {table.slice(from, from + 7).map((r) => (
                  <tr key={r.idolId} className={r.idolId === me.id ? "me" : ""}>
                    <td className="r">{r.rank}</td><td>{name(r.idolId)}</td><td className="p">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>
      <PlayMatchDialog matchId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
