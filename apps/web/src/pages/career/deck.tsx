// Career › decks (spec §7, mockup Deck): build and save one deck per faction; Before the match plays it when it is legal.
import { buildCardPool } from "@sabung/gwent";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { PageHeader } from "../../components/PageHeader";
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
    <div className="space-y-8">
      <PageHeader tag="Decks" title="Build your deck" note="One deck per faction: your faction's idols plus neutral ones. Before the match uses it when it is legal." />
      <DeckBuilder pool={pool} saved={state.decks} onSave={(faction, deck) => {
        career({ kind: "saveDeck", faction, deck })
          .then(() => { notify({ level: "success", message: "Deck saved" }); return queryClient.invalidateQueries({ queryKey: CAREER_STATE }); })
          .catch((e: unknown) => notify({ level: "error", code: "E-DECK-001", message: "The deck wasn't saved.", context: e instanceof Error ? e.message : String(e) }));
      }} />
    </div>
  );
}
