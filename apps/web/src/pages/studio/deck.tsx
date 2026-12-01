// Sabung Deck (spec §7.1): the Practice match — play the game against the AI with any factions, leaders, level and length,
// without a season. The Career world's own screens come later (Phase 3 Tasks 7–9).
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "../../components/PageHeader";
import { PracticeSetup } from "../../components/gwent/PracticeSetup";

export const Route = createFileRoute("/studio/deck")({ component: SabungDeckPanel });

function SabungDeckPanel() {
  return (
    <div className="space-y-8">
      <PageHeader tag="Sabung Deck" title="The Gelanggang is open" note="Witcher-style card battles with your idols. Practice here first: any factions, any AI level, no season needed." />
      <section className="studio-section space-y-4" aria-labelledby="practice">
        <h2 id="practice" className="m-0 font-display">Practice match</h2>
        <PracticeSetup />
      </section>
    </div>
  );
}
