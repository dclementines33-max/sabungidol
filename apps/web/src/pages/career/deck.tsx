// Career › decks (spec §7, mockup Deck): build and save one deck per faction; Before the match plays it when it is legal.
import { buildCardPool } from "@sabung/gwent";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { DeckBuilder } from "../../components/career/DeckBuilder";
import { CAREER_STATE, career } from "../../data/careerClient";
import { engine } from "../../data/engineClient";
import { idolsForCards } from "../../data/gwentPool";
import { IDOLS_QUERY } from "../../data/IdolDataProvider";
import { notify } from "../../data/notices";
import { queryClient } from "../../data/queryClient";
import { useCurrentSeason, useLeagueRosters } from "../../data/seasonQuery";
import { currentWorld } from "../../data/world";

export const Route = createFileRoute("/career/deck")({ component: CareerDecks });

function CareerDecks() {
  const inCareer = currentWorld() === "career";
  const { data: state } = useQuery({ queryKey: CAREER_STATE, queryFn: () => career({ kind: "state" }), enabled: inCareer });
  const { data: idols } = useQuery({ queryKey: IDOLS_QUERY, queryFn: () => engine().listIdols() });
  const season = useCurrentSeason();
  const rosters = useLeagueRosters(season?.id);
  const pool = useMemo(() => (idols && rosters && state?.player
    ? buildCardPool(idolsForCards(idols, rosters, state.player.custom ? [state.player.id] : [])) : null), [idols, rosters, state]);
  if (!inCareer) return <p className="text-text-secondary">Decks belong to a career: switch to the Career world first.</p>;
  if (state && !state.started) return <p className="text-text-secondary">Start a career first.</p>;
  if (!pool || !state) return <p className="text-text-secondary">Loading the cards…</p>;
  return (
    <div>
      {/* one save for every faction you changed (part D): the saves run one after another on the same career row */}
      <DeckBuilder pool={pool} saved={state.decks} onSave={(decks) =>
        Object.entries(decks).reduce((p, [faction, deck]) => p.then(() => career({ kind: "saveDeck", faction, deck })), Promise.resolve())
          .then(() => { notify({ level: "success", message: Object.keys(decks).length > 1 ? "Decks saved" : "Deck saved" }); void queryClient.invalidateQueries({ queryKey: CAREER_STATE }); return true; })
          .catch((e: unknown) => { notify({ level: "error", code: "E-DECK-001", message: "The deck wasn't saved.", context: e instanceof Error ? e.message : String(e) }); return false; })} />
    </div>
  );
}
